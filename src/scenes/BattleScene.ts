import Phaser from 'phaser';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { getFormationOffsets, rotateOffset } from '@/battle/formations';
import { stepBattleSimulation } from '@/battle/battleEngine';
import { useGameStore } from '@/store/gameStore';
import {
  BATTLE_ATLAS_KEY,
  getSoldierFrameName,
  getUnitFrameSize,
} from './art/battleSpriteFactory';
import type { BattleState, BattleUnit } from '@/core/types';

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

interface VfxParticle {
  kind: 'dust' | 'spark' | 'leaf';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  alpha: number;
}

interface TreeSpriteRef {
  sprite: Phaser.GameObjects.Image;
  phase: number;
}

export class BattleScene extends Phaser.Scene {
  private terrainGraphics!: Phaser.GameObjects.Graphics;
  private riverAnimGraphics!: Phaser.GameObjects.Graphics;
  private decalRT!: Phaser.GameObjects.RenderTexture;
  private decalStampImg!: Phaser.GameObjects.Image;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private unitBlitter!: Phaser.GameObjects.Blitter;
  private fxBlitter!: Phaser.GameObjects.Blitter;
  private weatherGraphics!: Phaser.GameObjects.Graphics;
  private lightingOverlay!: Phaser.GameObjects.Graphics;

  private routingLabels = new Map<string, Phaser.GameObjects.Text>();
  private flashLabels = new Map<string, Phaser.GameObjects.Text>();
  private treeRefs: TreeSpriteRef[] = [];
  private clouds: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];
  private mistBanks: Array<{ img: Phaser.GameObjects.Image; speed: number; baseAlpha: number }> = [];
  private rainDrops: Array<{ x: number; y: number; len: number; speed: number }> = [];
  private vfxPool: VfxParticle[] = [];
  private lastVisualCount = new Map<string, number>();
  private seenProjectileIds = new Set<string>();

  private animTime = 0;
  private snapshotTimer = 0;
  private dustSpawnTimer = 0;
  private leafSpawnTimer = 0;
  private lightningTimer = 7;
  private lightningFlash = 0;
  private shakeTimer = 0;

  private isMarquee = false;
  private marqueeStart = { x: 0, y: 0 };
  private marqueeEnd = { x: 0, y: 0 };
  private draggingDeployUnitId: string | null = null;
  private resizeHandler = () => {
    this.updateCameraFraming();
  };

  constructor() {
    super('BattleScene');
  }

  create(): void {
    this.clouds = [];
    this.mistBanks = [];
    this.rainDrops = [];
    this.treeRefs = [];
    this.vfxPool = [];
    this.lastVisualCount.clear();
    this.seenProjectileIds.clear();
    this.routingLabels.clear();
    this.flashLabels.clear();
    this.isMarquee = false;
    this.draggingDeployUnitId = null;
    this.lightningFlash = 0;
    this.shakeTimer = 0;

    const battle = useGameStore.getState().battle;
    const fw = battle?.fieldWidth ?? 1600;
    const fh = battle?.fieldHeight ?? 960;

    this.cameras.main.setBackgroundColor('#2B261E');

    // 1. Terreno panorâmico pintado à mão estendido além das bordas (zero faixas vazias em Ultrawide 3440x1440!)
    const terrainKey =
      battle?.terrain === 'floresta'
        ? 'battle_terrain_forest'
        : battle?.terrain === 'colina'
          ? 'battle_terrain_hills'
          : 'battle_terrain_plains';

    if (this.textures.exists(terrainKey)) {
      const bg = this.add.image(fw / 2, fh / 2, terrainKey);
      bg.setDisplaySize(fw + 1800, fh + 980);
      bg.setDepth(0);
    } else {
      const fb = this.add.graphics().setDepth(0);
      fb.fillStyle(0x6e6e3f, 1);
      fb.fillRect(-900, -490, fw + 1800, fh + 980);
    }

    // 2. Feições topográficas estáticas (colinas suaves, vau, rochedos e moldura da arena)
    this.terrainGraphics = this.add.graphics().setDepth(1);
    this.riverAnimGraphics = this.add.graphics().setDepth(2);

    // 3. RenderTexture persistente no solo para baixas, crateras e flechas cravadas
    this.decalRT = this.add.renderTexture(0, 0, fw, fh).setOrigin(0, 0).setDepth(3);
    this.decalStampImg = this.make.image({ x: 0, y: 0, key: BATTLE_ATLAS_KEY, add: false });

    // 4. Seleção, linhas de ordem, zona de posicionamento e barras de vida/moral
    this.overlayGraphics = this.add.graphics().setDepth(4);

    // 5. Árvores detalhadas balançando ao vento (sprite do atlas)
    if (battle) {
      this.drawBattlefieldBase(battle);
      this.spawnBattleTrees(battle);
    }

    // 6. Blitter em lote único para centenas de soldados e estandartes (1 draw call WebGL!)
    this.unitBlitter = this.add.blitter(0, 0, BATTLE_ATLAS_KEY).setDepth(6);

    // 7. Blitter de projéteis e VFX (poeira, faíscas, folhas ao vento)
    this.fxBlitter = this.add.blitter(0, 0, BATTLE_ATLAS_KEY).setDepth(8);

    // 8. Nuvens com sombra e bancos de neblina dinâmicos
    for (let i = 0; i < 4; i++) {
      const img = this.add.image((i * 460) % fw, 140 + i * 200, 'cloud_shadow_soft');
      img.setScale(2.2);
      img.setAlpha(0.32);
      img.setDepth(9);
      this.clouds.push({ img, speed: 20 + i * 6 });
    }

    for (let i = 0; i < 5; i++) {
      const mist = this.add.image((i * 420) - 100, 120 + (i * 195) % (fh - 140), 'cloud_volumetric');
      mist.setScale(3.1, 2.2);
      mist.setAlpha(0);
      mist.setDepth(10);
      this.mistBanks.push({
        img: mist,
        speed: 14 + (i % 3) * 8,
        baseAlpha: 0.30 + (i % 2) * 0.14,
      });
    }

    this.weatherGraphics = this.add.graphics().setDepth(11);
    this.lightingOverlay = this.add.graphics().setScrollFactor(0).setDepth(12);

    for (let i = 0; i < 120; i++) {
      this.rainDrops.push({
        x: Math.random() * fw,
        y: Math.random() * fh,
        len: 16 + Math.random() * 14,
        speed: 520 + Math.random() * 200,
      });
    }

    this.updateCameraFraming();
    this.setupInputs();

    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resizeHandler);
    });
  }

  private updateCameraFraming(): void {
    const battle = useGameStore.getState().battle;
    const fw = battle?.fieldWidth ?? 1600;
    const fh = battle?.fieldHeight ?? 960;
    const cam = this.cameras.main;

    cam.setBounds(-900, -450, fw + 1800, fh + 900);
    const usableH = Math.max(360, this.scale.height - 64 - 156);
    const usableW = Math.max(640, this.scale.width - 36);
    const fitZoom = Math.min(usableW / fw, usableH / fh) * 0.98;
    const zoom = Phaser.Math.Clamp(fitZoom, 0.56, 1.38);
    cam.setZoom(zoom);
    // Centro exato horizontal + leve compensação para rodapé mais alto que cabeçalho
    cam.centerOn(fw / 2, fh / 2 + 44 / zoom);
  }

  private drawBattlefieldBase(battle: BattleState): void {
    const fw = battle.fieldWidth;
    const fh = battle.fieldHeight;
    const tg = this.terrainGraphics;
    tg.clear();

    // Moldura topográfica discreta da zona de combate (sem tampar o panorama estendido)
    tg.lineStyle(3, 0xc9a227, 0.34);
    tg.strokeRect(0, 0, fw, fh);
    tg.lineStyle(1, 0x3b2814, 0.48);
    tg.strokeRect(-4, -4, fw + 8, fh + 8);

    // Feições de terreno naturais (estritamente dentro da arena)
    for (const f of battle.features) {
      if (f.type === 'colina') {
        tg.fillStyle(0x3a2e1a, 0.12);
        tg.fillEllipse(f.x + 16, f.y + 18, f.radiusX * 1.95, f.radiusY * 1.85);
        tg.fillStyle(0xcab47c, 0.16);
        tg.fillEllipse(f.x - 4, f.y - 4, f.radiusX * 1.75, f.radiusY * 1.62);
        tg.fillStyle(0xe6d4a0, 0.14);
        tg.fillEllipse(f.x - 10, f.y - 8, f.radiusX * 1.18, f.radiusY * 1.05);
        tg.lineStyle(1.4, 0xead8a4, 0.18);
        tg.strokeEllipse(f.x - 8, f.y - 6, f.radiusX * 1.38, f.radiusY * 1.24);
      } else if (f.type === 'rio') {
        tg.fillStyle(0x3a4d2c, 0.55);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.6, f.radiusY * 2.1);
        tg.fillStyle(0x1e4e6e, 0.9);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.0, f.radiusY * 1.98);
        tg.fillStyle(0x3b7da6, 0.65);
        tg.fillEllipse(f.x - 3, f.y, f.radiusX * 1.35, f.radiusY * 1.9);
      } else if (f.type === 'vau') {
        tg.fillStyle(0x9a8960, 0.88);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.1, f.radiusY * 1.55);
        tg.lineStyle(2, 0xdfd0a6, 0.55);
        tg.strokeEllipse(f.x, f.y, f.radiusX * 1.85, f.radiusY * 1.3);
        // Pedras de travessia
        tg.fillStyle(0xbdb095, 0.85);
        for (let i = -2; i <= 2; i++) {
          tg.fillEllipse(f.x + i * 16, f.y + (i % 2) * 10, 12, 7);
        }
      } else if (f.type === 'rochedo') {
        tg.fillStyle(0x1d1812, 0.44);
        tg.fillEllipse(f.x + 8, f.y + 9, f.radiusX * 2.1, f.radiusY * 1.7);
        tg.fillStyle(0x6e675d, 1);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.75, f.radiusY * 1.45);
        tg.fillStyle(0x9c9282, 0.85);
        tg.fillEllipse(f.x - 8, f.y - 6, f.radiusX * 1.05, f.radiusY * 0.78);
      }
    }
  }

  private spawnBattleTrees(battle: BattleState): void {
    const offsets = [
      [-0.55, -0.35, 'pine'],
      [0.48, -0.38, 'oak'],
      [-0.45, 0.32, 'oak'],
      [0.52, 0.28, 'cypress'],
      [0.02, -0.45, 'cypress'],
      [-0.18, 0.08, 'pine'],
      [0.24, 0.05, 'oak'],
      [0.0, 0.42, 'pine'],
      [-0.72, 0.02, 'cypress'],
      [0.74, -0.04, 'cypress'],
    ] as const;

    for (const f of battle.features) {
      if (f.type !== 'floresta') continue;
      offsets.forEach(([ox, oy, kind], idx) => {
        const tx = f.x + ox * f.radiusX * 0.92;
        const ty = f.y + oy * f.radiusY * 0.92;
        const frame =
          battle.terrain === 'floresta' && kind === 'cypress'
            ? 'battle_tree_pine'
            : `battle_tree_${kind}`;
        const img = this.add.image(tx, ty, BATTLE_ATLAS_KEY, frame);
        img.setOrigin(0.5, 0.82);
        img.setScale(0.68 + (idx % 3) * 0.14);
        img.setDepth(5);
        this.treeRefs.push({ sprite: img, phase: tx * 0.03 + ty * 0.02 });
      });
    }
  }

  private setupInputs(): void {
    this.input.mouse?.disableContextMenu();

    this.input.keyboard?.on('keydown-SPACE', () => {
      const store = useGameStore.getState();
      if (store.screen === 'battle') store.toggleBattlePause();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      const battle = store.battle;
      if (!battle || store.activeModal !== 'none') return;

      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      if (pointer.rightButtonDown() && battle.phase === 'active') {
        const hitEnemy = this.findUnitAt(battle, world.x, world.y, 'enemy');
        if (hitEnemy) {
          store.commandAttackUnit(hitEnemy.id, true);
        } else {
          store.commandMoveUnits(world.x, world.y);
        }
        return;
      }

      if (battle.phase === 'deployment') {
        const hitPlayer = this.findUnitAt(battle, world.x, world.y, 'player');
        if (hitPlayer) {
          store.setSelectedBattleUnits([hitPlayer.id]);
          this.draggingDeployUnitId = hitPlayer.id;
        }
        return;
      }

      this.isMarquee = true;
      this.marqueeStart = { x: world.x, y: world.y };
      this.marqueeEnd = { x: world.x, y: world.y };
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      const battle = store.battle;
      if (!battle || store.activeModal !== 'none') return;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      if (this.draggingDeployUnitId && battle.phase === 'deployment') {
        store.repositionDeploymentUnit(this.draggingDeployUnitId, world.x, world.y);
        return;
      }

      if (this.isMarquee) {
        this.marqueeEnd = { x: world.x, y: world.y };
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.draggingDeployUnitId = null;
      if (!this.isMarquee) return;
      this.isMarquee = false;

      const store = useGameStore.getState();
      const battle = store.battle;
      if (!battle || store.activeModal !== 'none') return;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      const dx = Math.abs(this.marqueeEnd.x - this.marqueeStart.x);
      const dy = Math.abs(this.marqueeEnd.y - this.marqueeStart.y);

      if (dx > 18 || dy > 18) {
        const minX = Math.min(this.marqueeStart.x, this.marqueeEnd.x);
        const maxX = Math.max(this.marqueeStart.x, this.marqueeEnd.x);
        const minY = Math.min(this.marqueeStart.y, this.marqueeEnd.y);
        const maxY = Math.max(this.marqueeStart.y, this.marqueeEnd.y);
        const selected = battle.units
          .filter(
            (u) =>
              u.side === 'player' &&
              !u.isDestroyed &&
              !u.isRetreated &&
              u.x >= minX &&
              u.x <= maxX &&
              u.y >= minY &&
              u.y <= maxY,
          )
          .map((u) => u.id);
        if (selected.length > 0) store.setSelectedBattleUnits(selected);
      } else {
        const hitPlayer = this.findUnitAt(battle, world.x, world.y, 'player');
        if (hitPlayer) {
          store.setSelectedBattleUnits([hitPlayer.id]);
        } else {
          const hitEnemy = this.findUnitAt(battle, world.x, world.y, 'enemy');
          if (hitEnemy && store.selectedBattleUnitIds.length > 0) {
            store.commandAttackUnit(hitEnemy.id, true);
          }
        }
      }
    });

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _gos: unknown[], _dx: number, dy: number) => {
        const cam = this.cameras.main;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.92 : 1.08), 0.52, 2.0));
      },
    );
  }

  private findUnitAt(
    battle: BattleState,
    x: number,
    y: number,
    side: 'player' | 'enemy',
  ): BattleUnit | null {
    for (const u of battle.units) {
      if (u.side !== side || u.isDestroyed || u.isRetreated) continue;
      if (Math.hypot(u.x - x, u.y - y) <= 46) return u;
    }
    return null;
  }

  private pushVfx(p: VfxParticle): void {
    if (this.vfxPool.length >= 160) return;
    this.vfxPool.push(p);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.12);
    this.animTime += dt;

    const store = useGameStore.getState();
    const battle = store.battle;
    if (!battle) return;

    if (battle.phase === 'active' && !battle.paused) {
      let remaining = dt;
      while (remaining > 0.001 && battle.phase === 'active') {
        const step = Math.min(0.045, remaining);
        stepBattleSimulation(battle, step);
        remaining -= step;
      }
      this.snapshotTimer += dt;
      if (this.snapshotTimer >= 0.1 || battle.phase !== 'active') {
        this.snapshotTimer = 0;
        store.bumpBattleSnapshot();
      }
    }

    this.renderBattleFrame(battle, store.selectedBattleUnitIds, store.settings.atmosphereEnabled, dt);
  }

  private renderBattleFrame(
    battle: BattleState,
    selectedIds: string[],
    atmosphere: boolean,
    dt: number,
  ): void {
    const og = this.overlayGraphics;
    const rg = this.riverAnimGraphics;
    const wg = this.weatherGraphics;
    const lo = this.lightingOverlay;
    og.clear();
    rg.clear();
    wg.clear();
    lo.clear();
    this.unitBlitter.clear();
    this.fxBlitter.clear();

    for (const lbl of this.routingLabels.values()) lbl.setVisible(false);
    for (const lbl of this.flashLabels.values()) lbl.setVisible(false);

    // Corrente animada nos rios
    rg.lineStyle(2, 0xbfe4f7, 0.36);
    for (const f of battle.features) {
      if (f.type !== 'rio') continue;
      for (let i = 0; i < 6; i++) {
        const oy = -f.radiusY + ((i * 68 + this.animTime * 42) % (f.radiusY * 2));
        rg.beginPath();
        rg.moveTo(f.x - 10, f.y + oy);
        rg.lineTo(f.x + 8, f.y + oy + 18);
        rg.strokePath();
      }
    }

    // Zona de posicionamento pré-batalha (acima do rodapé tático)
    if (battle.phase === 'deployment') {
      og.fillStyle(0xc9a227, 0.11);
      og.lineStyle(2.5, 0xe7c96e, 0.72);
      og.fillRect(60, 95, 520, battle.fieldHeight - 285);
      og.strokeRect(60, 95, 520, battle.fieldHeight - 285);
    }

    // Balanço sutil das árvores ao vento
    for (const tr of this.treeRefs) {
      tr.sprite.rotation = Math.sin(this.animTime * 1.7 + tr.phase) * 0.032;
    }

    // Gerar partículas periódicas de poeira de marcha/choque e folhas ao vento
    this.dustSpawnTimer += dt;
    const spawnDust = atmosphere && battle.phase === 'active' && !battle.paused && this.dustSpawnTimer > 0.14;
    if (spawnDust) this.dustSpawnTimer = 0;

    this.leafSpawnTimer += dt;
    if (atmosphere && this.leafSpawnTimer > 0.38) {
      this.leafSpawnTimer = 0;
      this.pushVfx({
        kind: 'leaf',
        x: Math.random() * battle.fieldWidth,
        y: Math.random() * battle.fieldHeight,
        vx: 42 + Math.random() * 28,
        vy: 14 + Math.random() * 14,
        life: 0,
        maxLife: 2.2,
        alpha: 0.72,
      });
    }

    // Ordenar e preparar todos os soldados em lote único para Blitter (meta 60 FPS)
    const visibleUnits = battle.units
      .filter((u) => !u.isDestroyed && !u.isRetreated)
      .sort((a, b) => a.y - b.y);

    interface DrawItem {
      y: number;
      x: number;
      frame: string;
      ox: number;
      oy: number;
    }
    const drawQueue: DrawItem[] = [];

    for (const unit of visibleUnits) {
      const faction = FACTION_BY_ID[unit.factionId];
      const facColor = hexToNum(faction.color);
      const isSelected = selectedIds.includes(unit.id);
      const ratio = unit.initialSoldiers > 0 ? unit.soldiers / unit.initialSoldiers : 0;
      const aliveVisualCount = Math.max(1, Math.round(unit.visualSoldiers * ratio));

      // Carimbar soldados caídos no RenderTexture persistente quando houver baixas
      const prevCount = this.lastVisualCount.get(unit.id);
      if (prevCount !== undefined && aliveVisualCount < prevCount) {
        const diff = Math.min(4, prevCount - aliveVisualCount);
        const facingRight = Math.cos(unit.facing) >= 0;
        const fallenFrame = getSoldierFrameName(unit.factionId, unit.typeId, 'fallen', facingRight);
        this.decalStampImg.setFrame(fallenFrame);
        this.decalStampImg.setOrigin(0.5, 0.75);
        this.decalStampImg.setAlpha(0.88);
        for (let k = 0; k < diff; k++) {
          const sx = unit.x + (Math.random() - 0.5) * 44;
          const sy = unit.y + (Math.random() - 0.5) * 28;
          this.decalRT.draw(this.decalStampImg, sx, sy);
        }
      }
      this.lastVisualCount.set(unit.id, aliveVisualCount);

      // Linha de destino tático
      if (isSelected && unit.waypoints.length > 0 && battle.phase === 'active') {
        og.lineStyle(2, 0xf2d06b, 0.62);
        og.beginPath();
        og.moveTo(unit.x, unit.y);
        for (const wp of unit.waypoints) og.lineTo(wp.x, wp.y);
        og.strokePath();
      }

      // Anel de seleção dourado sob a unidade
      if (isSelected) {
        og.lineStyle(3, 0xf2d06b, 0.95);
        og.strokeEllipse(unit.x, unit.y + 4, 86, 46);
      }

      // Poeira e faíscas no choque corpo a corpo ou em carga
      if (spawnDust) {
        if (unit.isCharging || unit.waypoints.length > 0) {
          this.pushVfx({
            kind: 'dust',
            x: unit.x + (Math.random() - 0.5) * 42,
            y: unit.y + (Math.random() - 0.5) * 22,
            vx: -Math.cos(unit.facing) * 18 + (Math.random() - 0.5) * 14,
            vy: -14 - Math.random() * 10,
            life: 0,
            maxLife: unit.isCharging ? 0.95 : 0.72,
            alpha: unit.isCharging ? 0.68 : 0.42,
          });
        }
        if (unit.isEngaged) {
          this.pushVfx({
            kind: 'spark',
            x: unit.x + Math.cos(unit.facing) * 16 + (Math.random() - 0.5) * 26,
            y: unit.y + (Math.random() - 0.5) * 22 - 8,
            vx: (Math.random() - 0.5) * 60,
            vy: -32 - Math.random() * 35,
            life: 0,
            maxLife: 0.35,
            alpha: 0.95,
          });
          this.pushVfx({
            kind: 'dust',
            x: unit.x + (Math.random() - 0.5) * 34,
            y: unit.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 24,
            vy: -18 - Math.random() * 12,
            life: 0,
            maxLife: 0.85,
            alpha: 0.55,
          });
        }
      }

      // Soldados individuais na formação
      const offsets = getFormationOffsets(unit.formation, aliveVisualCount);
      const facingRight = Math.cos(unit.facing) >= 0;
      const fSize = getUnitFrameSize(unit.typeId);
      const isMoving = unit.waypoints.length > 0 && !unit.isEngaged;
      const canTestudo =
        unit.formation === 'testudo' &&
        unit.typeId !== 'cavalaria' &&
        unit.typeId !== 'elefantes_guerra' &&
        unit.typeId !== 'maquinas_cerco' &&
        unit.typeId !== 'arqueiros';

      for (let i = 0; i < offsets.length; i++) {
        const rot = rotateOffset(offsets[i], unit.facing);
        // Micro-jitter determinístico por soldado para aspecto orgânico realista
        const jx = Math.sin(i * 12.9898 + unit.id.length) * 1.6;
        const jy = Math.cos(i * 78.233 + unit.id.length) * 1.1;
        const bob = Math.sin(unit.animPhase + i * 0.85) * (unit.isEngaged ? 1.8 : isMoving ? 1.4 : 0.4);
        const sx = unit.x + rot.x + jx;
        const sy = unit.y + rot.y * 0.65 + jy + bob;

        const pose = canTestudo
          ? 'testudo'
          : unit.isEngaged
            ? (Math.floor(this.animTime * 4.5 + i) % 2 === 0 ? 'fight' : 'march0')
            : isMoving
              ? (Math.floor(this.animTime * 4.2 + i * 0.7) % 2 === 0 ? 'march0' : 'march1')
              : 'march0';

        const frame = getSoldierFrameName(unit.factionId, unit.typeId, pose, facingRight);
        drawQueue.push({
          x: sx,
          y: sy,
          frame,
          ox: fSize.w / 2,
          oy: fSize.h - 7,
        });
      }

      // Estandarte animado no centro da coorte
      const bannerFrame = `banner_${unit.factionId}_${Math.floor(this.animTime * 3.5 + unit.x * 0.02) % 2}`;
      drawQueue.push({
        x: unit.x,
        y: unit.y - 2,
        frame: bannerFrame,
        ox: 10,
        oy: 54,
      });

      // Barras compactas de efetivo/moral com a COR REAL DA FACÇÃO
      const barW = 50;
      const barX = unit.x - barW / 2;
      const barY = unit.y + 28;
      og.fillStyle(0x140e0a, 0.88);
      og.fillRect(barX - 1, barY - 1, barW + 2, 10);
      og.fillStyle(facColor, 1);
      og.fillRect(barX, barY, barW * Math.max(0, ratio), 4);
      const moraleRatio = unit.maxMorale > 0 ? unit.morale / unit.maxMorale : 0;
      og.fillStyle(unit.isRouting ? 0xa3a3a3 : 0xe7c96e, 1);
      og.fillRect(barX, barY + 5, barW * Math.max(0, moraleRatio), 3);

      if (unit.isRouting || unit.order === 'retreat') {
        const labelText = unit.isRouting ? 'EM FUGA' : 'RECUANDO';
        const labelBg = unit.isRouting ? '#5A1111' : '#5C431B';
        let rt = this.routingLabels.get(unit.id);
        if (!rt) {
          rt = this.add
            .text(unit.x, unit.y - 54, labelText, {
              fontFamily: 'Cinzel, Georgia, serif',
              fontSize: '11px',
              color: '#F5E6C4',
              backgroundColor: labelBg,
              padding: { x: 4, y: 1 },
            })
            .setOrigin(0.5)
            .setDepth(13);
          this.routingLabels.set(unit.id, rt);
        } else {
          rt.setText(labelText);
          rt.setBackgroundColor(labelBg);
        }
        rt.setPosition(unit.x, unit.y - 54).setVisible(true);
      }
    }

    // Ordenar globalmente por Y para profundidade 2.5D perfeita entre coortes engajadas
    drawQueue.sort((a, b) => a.y - b.y);
    for (const item of drawQueue) {
      this.unitBlitter.create(item.x - item.ox, item.y - item.oy, item.frame);
    }

    // Projéteis em salva múltipla (3 flechas por salva) + crateras de pedra persistentes
    for (const p of battle.projectiles) {
      const arcOffset = Math.sin(p.progress * Math.PI) * p.arcHeight;
      const goingRight = p.targetX >= p.startX;

      // Sombra no solo
      og.fillStyle(0x000000, 0.24);
      og.fillEllipse(p.x, p.y, p.kind === 'stone' ? 9 : 14, 4);

      if (p.kind === 'stone') {
        this.fxBlitter.create(p.x - 7, p.y - arcOffset - 7, 'stone');
        if (p.progress > 0.88 && !this.seenProjectileIds.has(p.id)) {
          this.seenProjectileIds.add(p.id);
          this.decalStampImg.setFrame('crater').setOrigin(0.5, 0.5).setAlpha(0.7);
          this.decalRT.draw(this.decalStampImg, p.targetX, p.targetY);
          if (this.shakeTimer <= 0) this.shakeTimer = 0.14;
        }
      } else {
        const frame = goingRight ? 'arrow_R' : 'arrow_L';
        for (const [ox, oy] of [
          [0, 0],
          [-10, -7],
          [8, 6],
        ] as const) {
          this.fxBlitter.create(p.x + ox - 11, p.y + oy - arcOffset - 4, frame);
        }
        if (p.progress > 0.9 && !this.seenProjectileIds.has(p.id)) {
          this.seenProjectileIds.add(p.id);
          this.decalStampImg.setFrame(frame).setOrigin(0.5, 0.5).setAlpha(0.55);
          this.decalRT.draw(
            this.decalStampImg,
            p.targetX + (Math.random() - 0.5) * 20,
            p.targetY + (Math.random() - 0.5) * 14,
          );
        }
      }
    }
    if (this.seenProjectileIds.size > 120) {
      this.seenProjectileIds.clear();
    }

    // Atualizar e desenhar pool de VFX
    for (let i = this.vfxPool.length - 1; i >= 0; i--) {
      const vp = this.vfxPool[i];
      vp.life += dt;
      if (vp.life >= vp.maxLife) {
        this.vfxPool.splice(i, 1);
        continue;
      }
      vp.x += vp.vx * dt;
      vp.y += vp.vy * dt;
      const t = 1 - vp.life / vp.maxLife;
      const bob = this.fxBlitter.create(
        vp.x - (vp.kind === 'dust' ? 12 : 7),
        vp.y - (vp.kind === 'dust' ? 12 : 7),
        vp.kind,
      );
      bob.setAlpha(vp.alpha * t);
    }

    // Flashes e avisos de combate (pooled)
    const shownLabels = new Set<string>();
    for (const fl of battle.flashes) {
      if (fl.label === 'CARGA!' && this.shakeTimer <= 0 && fl.timer > 0.55) {
        this.shakeTimer = 0.18;
      }
      og.fillStyle(hexToNum(fl.color), Math.min(0.85, fl.timer * 1.8));
      og.fillCircle(fl.x, fl.y, 11 * (1 - Math.min(0.65, fl.timer * 0.4)));
      if (fl.label && !shownLabels.has(fl.label)) {
        shownLabels.add(fl.label);
        const floatY = fl.y - 54 - shownLabels.size * 14 - (0.6 - Math.min(0.6, fl.timer)) * 18;
        let t = this.flashLabels.get(fl.label);
        if (!t) {
          t = this.add
            .text(fl.x, floatY, fl.label, {
              fontFamily: 'Cinzel, Georgia, serif',
              fontSize: '12px',
              fontStyle: 'bold',
              color: fl.color,
              stroke: '#140E09',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(13);
          this.flashLabels.set(fl.label, t);
        }
        t.setPosition(fl.x, floatY).setColor(fl.color).setVisible(true);
      }
    }

    // Retângulo de seleção múltipla
    if (this.isMarquee) {
      const x = Math.min(this.marqueeStart.x, this.marqueeEnd.x);
      const y = Math.min(this.marqueeStart.y, this.marqueeEnd.y);
      const w = Math.abs(this.marqueeEnd.x - this.marqueeStart.x);
      const h = Math.abs(this.marqueeEnd.y - this.marqueeStart.y);
      og.fillStyle(0xd8b44b, 0.14);
      og.lineStyle(2, 0xe7c96e, 0.9);
      og.fillRect(x, y, w, h);
      og.strokeRect(x, y, w, h);
    }

    // Micro-shake sutil de impacto (usando shake nativo em vez de followOffset)
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer > 0.1 && this.shakeTimer < 0.18) {
        this.cameras.main.shake(90, 0.0022);
      }
    }

    // Nuvens em movimento
    for (const c of this.clouds) {
      c.img.setVisible(atmosphere);
      if (!atmosphere) continue;
      c.img.x += c.speed * dt;
      if (c.img.x > battle.fieldWidth + 320) c.img.x = -320;
    }

    // Bancos visíveis de neblina móvel quando clima === 'neblina'
    const isFog = atmosphere && battle.weather === 'neblina';
    for (const m of this.mistBanks) {
      m.img.setVisible(isFog);
      if (!isFog) continue;
      m.img.setAlpha(m.baseAlpha);
      m.img.x += m.speed * dt;
      if (m.img.x > battle.fieldWidth + 460) m.img.x = -460;
    }

    // Clima e iluminação dinâmica
    if (atmosphere && battle.weather === 'chuva') {
      wg.lineStyle(1.3, 0xc8e2f6, 0.48);
      for (const r of this.rainDrops) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.24 * dt;
        if (r.y > battle.fieldHeight) {
          r.y = -24;
          r.x = Math.random() * battle.fieldWidth;
        }
        wg.beginPath();
        wg.moveTo(r.x, r.y);
        wg.lineTo(r.x - 5, r.y + r.len);
        wg.strokePath();
      }
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 8 + Math.random() * 6;
        this.lightningFlash = 0.28;
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash -= dt * 1.4;
        lo.fillStyle(0xe8f2ff, Math.max(0, this.lightningFlash));
        lo.fillRect(0, 0, this.scale.width, this.scale.height);
      }
    } else if (isFog) {
      lo.fillStyle(0xe6dfd0, 0.14);
      lo.fillRect(0, 0, this.scale.width, this.scale.height);
    } else if (atmosphere) {
      // Leve oscilação solar dourada em dias ensolarados
      const pulse = 0.035 + Math.sin(this.animTime * 0.5) * 0.015;
      lo.fillStyle(0xffdfb0, pulse);
      lo.fillCircle(this.scale.width * 0.16, this.scale.height * 0.12, Math.max(this.scale.width, this.scale.height) * 0.55);
    }
  }
}

import Phaser from 'phaser';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { getFormationOffsets, rotateOffset } from '@/battle/formations';
import { computeLineFormationSlots, isMountedOrBeastType } from '@/battle/armyDeployment';
import { hasActiveAbility } from '@/battle/battleAbilities';
import { stepBattleSimulation } from '@/battle/battleEngine';
import { useGameStore } from '@/store/gameStore';
import {
  BATTLE_ATLAS_KEY,
  HD_UNITS_ATLAS_KEY,
  getBannerFrameName,
  getHdBannerFrameName,
  getHdOfficerFrameName,
  getHdShadowMetrics,
  getHdSoldierFrameName,
  getHdUnitRenderScale,
  getOfficerFrameName,
  getSoldierFrameName,
  getUnitAnchorX,
  getUnitFrameSize,
  type PoseId,
} from './art/battleSpriteFactory';
import type { BattleState, BattleUnit, Vec2 } from '@/core/types';

export const battleCameraViewRef = {
  x: 0,
  y: 0,
  width: 1600,
  height: 960,
  ready: false,
};

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

interface VfxParticle {
  kind: 'dust' | 'dust_sand' | 'spark' | 'leaf' | 'slash_R' | 'slash_L';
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
  private fallenStampImg?: Phaser.GameObjects.Image;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private shadowGraphics!: Phaser.GameObjects.Graphics;
  private unitBlitter!: Phaser.GameObjects.Blitter;
  private unitSpritePool: Phaser.GameObjects.Image[] = [];
  private barGraphics!: Phaser.GameObjects.Graphics;
  private fxBlitter!: Phaser.GameObjects.Blitter;
  private weatherGraphics!: Phaser.GameObjects.Graphics;
  private lightingOverlay!: Phaser.GameObjects.Graphics;

  private routingLabels = new Map<string, Phaser.GameObjects.Text>();
  private flashLabels = new Map<string, Phaser.GameObjects.Text>();
  private terrainLabels: Phaser.GameObjects.Text[] = [];
  private unitSoldierOffsets = new Map<string, Vec2[]>();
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
  private lastCameraFocusSeq = 0;

  private isMarquee = false;
  private marqueeStart = { x: 0, y: 0 };
  private marqueeEnd = { x: 0, y: 0 };
  private isLineDrag = false;
  private lineDragStart = { x: 0, y: 0 };
  private lineDragEnd = { x: 0, y: 0 };
  private draggingDeployUnitId: string | null = null;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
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
    this.terrainLabels = [];
    this.unitSoldierOffsets.clear();
    this.vfxPool = [];
    this.lastVisualCount.clear();
    this.seenProjectileIds.clear();
    this.routingLabels.clear();
    this.flashLabels.clear();
    this.unitSpritePool = [];
    this.fallenStampImg = undefined;
    this.isMarquee = false;
    this.isLineDrag = false;
    this.draggingDeployUnitId = null;
    this.lightningFlash = 0;
    this.shakeTimer = 0;
    this.lastCameraFocusSeq = useGameStore.getState().battleCameraFocus?.seq ?? 0;
    battleCameraViewRef.ready = false;

    const battle = useGameStore.getState().battle;
    const fw = battle?.fieldWidth ?? 1600;
    const fh = battle?.fieldHeight ?? 960;
    const biome = battle?.biome ?? 'mediterranean';

    this.cameras.main.setBackgroundColor(
      biome === 'arid' ? '#5A4426' : biome === 'forest' ? '#22281B' : '#2B261E',
    );

    // 1. Terreno panorâmico pintado à mão condizente com o bioma da província
    const terrainKey =
      biome === 'arid' && this.textures.exists('battle_terrain_desert')
        ? 'battle_terrain_desert'
        : biome === 'forest' || battle?.terrain === 'floresta'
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
      fb.fillStyle(biome === 'arid' ? 0xb5945a : biome === 'forest' ? 0x4c5936 : 0x6e6e3f, 1);
      fb.fillRect(-900, -490, fw + 1800, fh + 980);
    }

    // 2. Feições topográficas estáticas (estrada, colinas, rios, vau, rochedos e moldura)
    this.terrainGraphics = this.add.graphics().setDepth(1);
    this.riverAnimGraphics = this.add.graphics().setDepth(2);

    // 3. RenderTexture persistente no solo para baixas, crateras, lanças e flechas cravadas
    this.decalRT = this.add.renderTexture(0, 0, fw, fh).setOrigin(0, 0).setDepth(3);
    this.decalStampImg = this.make.image({ x: 0, y: 0, key: BATTLE_ATLAS_KEY, add: false });
    if (this.textures.exists(HD_UNITS_ATLAS_KEY)) {
      this.fallenStampImg = this.make.image({ x: 0, y: 0, key: HD_UNITS_ATLAS_KEY, add: false });
    }

    // 4. Seleção, alcance de disparo, linhas de ordem, destino e barras de efetivo/moral
    this.overlayGraphics = this.add.graphics().setDepth(4);

    // 5. Árvores específicas do bioma (palmeiras, oliveiras, ciprestes, pinheiros, carvalhos)
    if (battle) {
      this.drawBattlefieldBase(battle);
      this.spawnBattleTrees(battle);
    }

    // 5.5. Sombras de contato suaves direcionais sob cada soldado HD
    this.shadowGraphics = this.add.graphics().setDepth(5.5);

    // 6. Blitter fallback (usado apenas se hd_units_atlas não estiver carregado)
    this.unitBlitter = this.add.blitter(0, 0, BATTLE_ATLAS_KEY).setDepth(6);
    // 6.5. Barras de efetivo/moral sempre visíveis sobre coortes próximas
    this.barGraphics = this.add.graphics().setDepth(7);

    // 7. Blitter de projéteis e VFX (poeira, areia, faíscas, golpes de aço, folhas ao vento)
    this.fxBlitter = this.add.blitter(0, 0, BATTLE_ATLAS_KEY).setDepth(8);

    // 8. Nuvens com sombra e bancos de neblina dinâmicos
    for (let i = 0; i < 4; i++) {
      const img = this.add.image((i * 460) % fw, 140 + i * 200, 'cloud_shadow_soft');
      img.setScale(2.2);
      img.setAlpha(biome === 'arid' ? 0.18 : 0.30);
      img.setDepth(9);
      this.clouds.push({ img, speed: 20 + i * 6 });
    }

    for (let i = 0; i < 5; i++) {
      const mist = this.add.image(i * 420 - 100, 120 + ((i * 195) % (fh - 140)), 'cloud_volumetric');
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
      for (const lbl of this.terrainLabels) lbl.destroy();
      this.terrainLabels = [];
      for (const spr of this.unitSpritePool) spr.destroy();
      this.unitSpritePool = [];
      this.unitSoldierOffsets.clear();
      this.decalStampImg?.destroy();
      this.fallenStampImg?.destroy();
      this.fallenStampImg = undefined;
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
    cam.centerOn(fw / 2, fh / 2 + 44 / zoom);
  }

  private drawBattlefieldBase(battle: BattleState): void {
    const fw = battle.fieldWidth;
    const fh = battle.fieldHeight;
    const biome = battle.biome ?? 'mediterranean';
    const tg = this.terrainGraphics;
    tg.clear();

    // Moldura topográfica discreta da zona de combate
    tg.lineStyle(3, biome === 'arid' ? 0xe0ba62 : 0xc9a227, 0.34);
    tg.strokeRect(0, 0, fw, fh);
    tg.lineStyle(1, 0x3b2814, 0.48);
    tg.strokeRect(-4, -4, fw + 8, fh + 8);

    // Estrada / trilha de terra sutil cruzando a arena
    tg.lineStyle(22, biome === 'arid' ? 0xd9b87a : biome === 'forest' ? 0x6b5b42 : 0xb39c6d, 0.14);
    tg.beginPath();
    tg.moveTo(-80, fh * 0.52);
    tg.lineTo(fw * 0.32, fh * 0.48);
    tg.lineTo(fw * 0.50, fh * 0.505);
    tg.lineTo(fw * 0.72, fh * 0.46);
    tg.lineTo(fw + 80, fh * 0.51);
    tg.strokePath();

    // Pequenas manchas orgânicas e pedriscos de superfície
    const speckColor = biome === 'arid' ? 0x8f6b3a : biome === 'forest' ? 0x2f3b21 : 0x5c5339;
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 337 + 91) % (fw - 80)) + 40;
      const sy = ((i * 211 + 63) % (fh - 160)) + 60;
      tg.fillStyle(speckColor, 0.11 + (i % 3) * 0.04);
      tg.fillEllipse(sx, sy, 14 + (i % 5) * 5, 7 + (i % 3) * 3);
    }

    // Feições de terreno naturais estilizadas pelo bioma
    for (const f of battle.features) {
      if (f.type === 'colina') {
        const hi = biome === 'arid' ? 0xecd19a : biome === 'forest' ? 0xa3ad76 : 0xe6d4a0;
        const mid = biome === 'arid' ? 0xd1ad6d : biome === 'forest' ? 0x88945e : 0xcab47c;
        tg.fillStyle(0x3a2e1a, 0.14);
        tg.fillEllipse(f.x + 16, f.y + 18, f.radiusX * 1.95, f.radiusY * 1.85);
        tg.fillStyle(mid, 0.18);
        tg.fillEllipse(f.x - 4, f.y - 4, f.radiusX * 1.75, f.radiusY * 1.62);
        tg.fillStyle(hi, 0.16);
        tg.fillEllipse(f.x - 10, f.y - 8, f.radiusX * 1.18, f.radiusY * 1.05);
        tg.lineStyle(1.4, hi, 0.24);
        tg.strokeEllipse(f.x - 8, f.y - 6, f.radiusX * 1.38, f.radiusY * 1.24);

        this.addTerrainLabel(f.x, f.y - f.radiusY * 0.58, 'COLINA +20%');
      } else if (f.type === 'floresta') {
        const labelY = f.y < 240 ? f.y + f.radiusY + 12 : f.y - f.radiusY - 34;
        this.addTerrainLabel(f.x, labelY, 'FLORESTA');
      } else if (f.type === 'rio') {
        const bank = biome === 'arid' ? 0x6f8446 : 0x3a4d2c;
        const sandEdge = biome === 'arid' ? 0xb59560 : 0x5c5338;
        const deepWater = biome === 'arid' ? 0x1b6d7c : 0x1e4e6e;
        const shallowWater = biome === 'arid' ? 0x3da2b0 : 0x3b7da6;
        tg.fillStyle(sandEdge, 0.34);
        tg.fillEllipse(f.x, f.y, f.radiusX * 3.1, f.radiusY * 2.22);
        tg.fillStyle(bank, 0.50);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.55, f.radiusY * 2.12);
        tg.fillStyle(deepWater, 0.88);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.95, f.radiusY * 2.02);
        tg.fillStyle(shallowWater, 0.58);
        tg.fillEllipse(f.x - 3, f.y, f.radiusX * 1.28, f.radiusY * 1.9);
      } else if (f.type === 'vau') {
        tg.fillStyle(biome === 'arid' ? 0xc2a16b : 0x9a8960, 0.9);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.1, f.radiusY * 1.55);
        tg.lineStyle(2, 0xe8d9ae, 0.62);
        tg.strokeEllipse(f.x, f.y, f.radiusX * 1.85, f.radiusY * 1.3);
        tg.fillStyle(biome === 'arid' ? 0xd9c79e : 0xbdb095, 0.88);
        for (let i = -2; i <= 2; i++) {
          tg.fillEllipse(f.x + i * 16, f.y + (i % 2) * 10, 12, 7);
        }
        this.addTerrainLabel(f.x, f.y - f.radiusY * 0.65, 'VAU');
      } else if (f.type === 'rochedo') {
        const rockBase = biome === 'arid' ? 0x9c7b52 : biome === 'forest' ? 0x5c605a : 0x7a7266;
        const rockHi = biome === 'arid' ? 0xc9ab7e : biome === 'forest' ? 0x878c82 : 0xa89f90;
        tg.fillStyle(0x1d1812, 0.44);
        tg.fillEllipse(f.x + 8, f.y + 9, f.radiusX * 2.1, f.radiusY * 1.7);
        tg.fillStyle(rockBase, 1);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.75, f.radiusY * 1.45);
        tg.fillStyle(rockHi, 0.88);
        tg.fillEllipse(f.x - 8, f.y - 6, f.radiusX * 1.05, f.radiusY * 0.78);
      }
    }
  }

  private addTerrainLabel(x: number, y: number, text: string): void {
    const lbl = this.add
      .text(x, y, text, {
        fontFamily: 'Cinzel, Georgia, serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#F6E8C4',
        stroke: '#1B130B',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(4);
    this.terrainLabels.push(lbl);
  }

  private spawnBattleTrees(battle: BattleState): void {
    const biome = battle.biome ?? 'mediterranean';
    const offsets = [
      [-0.55, -0.35],
      [0.48, -0.38],
      [-0.45, 0.32],
      [0.52, 0.28],
      [0.02, -0.45],
      [-0.18, 0.08],
      [0.24, 0.05],
      [0.0, 0.42],
      [-0.72, 0.02],
      [0.74, -0.04],
    ] as const;

    const palette: Array<'cypress' | 'pine' | 'oak' | 'olive' | 'palm'> =
      biome === 'arid'
        ? ['palm', 'palm', 'olive', 'palm']
        : biome === 'mediterranean'
          ? ['cypress', 'olive', 'cypress', 'olive']
          : ['pine', 'oak', 'pine', 'oak'];

    for (const f of battle.features) {
      if (f.type !== 'floresta') continue;
      offsets.forEach(([ox, oy], idx) => {
        const tx = f.x + ox * f.radiusX * 0.92;
        const ty = f.y + oy * f.radiusY * 0.92;
        const kind = palette[idx % palette.length];
        const img = this.add.image(tx, ty, BATTLE_ATLAS_KEY, `battle_tree_${kind}`);
        img.setOrigin(0.5, 0.84);
        img.setScale(0.68 + (idx % 3) * 0.14);
        img.setDepth(5);
        this.treeRefs.push({ sprite: img, phase: tx * 0.03 + ty * 0.02 });
      });
    }

    // No bioma árido, palmeiras discretas ao lado do vau/rio criam um oásis vivo
    if (biome === 'arid') {
      for (const f of battle.features) {
        if (f.type === 'vau') {
          for (const [ox, oy] of [
            [-64, -52],
            [68, -46],
            [-60, 56],
          ] as const) {
            const img = this.add.image(f.x + ox, f.y + oy, BATTLE_ATLAS_KEY, 'battle_tree_palm');
            img.setOrigin(0.5, 0.86);
            img.setScale(0.76);
            img.setDepth(5);
            this.treeRefs.push({ sprite: img, phase: ox * 0.05 });
          }
        }
      }
    }
  }

  private setupInputs(): void {
    this.input.mouse?.disableContextMenu();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
      this.input.keyboard.on('keydown-R', () => {
        const store = useGameStore.getState();
        if (store.screen === 'battle' && store.activeModal === 'none') {
          this.updateCameraFraming();
        }
      });
      this.input.keyboard.on('keydown-G', () => {
        const store = useGameStore.getState();
        if (store.screen === 'battle' && store.activeModal === 'none') {
          store.toggleFormationLock();
        }
      });
      this.input.keyboard.on('keydown-T', () => {
        const store = useGameStore.getState();
        if (store.screen === 'battle' && store.activeModal === 'none' && store.battle?.phase === 'active') {
          store.triggerCommanderHorn();
        }
      });
      const abilityHotkeys = [
        ['ONE', 'salva_pilos'],
        ['TWO', 'grito_guerra'],
        ['THREE', 'muralha_ferro'],
        ['FOUR', 'flechas_incendiarias'],
        ['FIVE', 'investida_trovao'],
      ] as const;
      for (const [keyName, abId] of abilityHotkeys) {
        this.input.keyboard.on(`keydown-${keyName}`, () => {
          const store = useGameStore.getState();
          if (store.screen === 'battle' && store.activeModal === 'none' && store.battle?.phase === 'active') {
            store.triggerUnitAbility(abId);
          }
        });
      }
    }

    this.input.keyboard?.on('keydown-SPACE', () => {
      const store = useGameStore.getState();
      if (store.screen === 'battle') store.toggleBattlePause();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const rawTarget = pointer.event?.target as HTMLElement | null;
      if (rawTarget && rawTarget.tagName !== 'CANVAS') return;

      const store = useGameStore.getState();
      const battle = store.battle;
      if (!battle || store.activeModal !== 'none') return;

      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      if (pointer.rightButtonDown() && (battle.phase === 'active' || battle.phase === 'deployment')) {
        this.isLineDrag = true;
        this.lineDragStart = { x: world.x, y: world.y };
        this.lineDragEnd = { x: world.x, y: world.y };
        return;
      }

      if (battle.phase === 'deployment') {
        const hitPlayer = this.findUnitAt(battle, world.x, world.y, 'player');
        if (hitPlayer) {
          if (pointer.event?.shiftKey) {
            const cur = store.selectedBattleUnitIds;
            const next = cur.includes(hitPlayer.id)
              ? cur.filter((id) => id !== hitPlayer.id)
              : [...cur, hitPlayer.id];
            store.setSelectedBattleUnits(next);
          } else {
            if (!store.selectedBattleUnitIds.includes(hitPlayer.id)) {
              store.setSelectedBattleUnits([hitPlayer.id]);
            }
            this.draggingDeployUnitId = hitPlayer.id;
          }
          return;
        }
        // Espaço vazio no pré-batalha inicia seleção por retângulo (marquee)
        this.isMarquee = true;
        this.marqueeStart = { x: world.x, y: world.y };
        this.marqueeEnd = { x: world.x, y: world.y };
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

      if (this.isLineDrag) {
        this.lineDragEnd = { x: world.x, y: world.y };
        return;
      }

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
      const store = useGameStore.getState();
      const battle = store.battle;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      if (this.isLineDrag) {
        this.isLineDrag = false;
        if (!battle || store.activeModal !== 'none') return;
        const dragLen = Math.hypot(
          this.lineDragEnd.x - this.lineDragStart.x,
          this.lineDragEnd.y - this.lineDragStart.y,
        );
        if (dragLen >= 28) {
          if (store.selectedBattleUnitIds.length === 0) {
            const allPlayer = battle.units
              .filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting)
              .map((u) => u.id);
            store.setSelectedBattleUnits(allPlayer);
          }
          if (battle.phase === 'deployment' && this.lineDragStart.x > 580) {
            store.planLineFormationMove(
              this.lineDragStart.x,
              this.lineDragStart.y,
              this.lineDragEnd.x,
              this.lineDragEnd.y,
            );
          } else {
            store.commandLineFormationMove(
              this.lineDragStart.x,
              this.lineDragStart.y,
              this.lineDragEnd.x,
              this.lineDragEnd.y,
            );
          }
        } else if (battle.phase === 'deployment') {
          const append = Boolean(pointer.event?.shiftKey);
          const hitEnemy = this.findUnitAt(battle, world.x, world.y, 'enemy');
          if (hitEnemy) {
            store.planAttackUnit(hitEnemy.id, append);
          } else {
            store.planMoveWaypoint(world.x, world.y, append);
          }
        } else if (battle.phase === 'active') {
          const hitEnemy = this.findUnitAt(battle, world.x, world.y, 'enemy');
          if (hitEnemy) {
            store.commandAttackUnit(hitEnemy.id, true);
          } else {
            store.commandMoveUnits(world.x, world.y);
          }
        }
        return;
      }

      if (!this.isMarquee) return;
      this.isMarquee = false;

      if (!battle || store.activeModal !== 'none') return;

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
          if (pointer.event?.shiftKey) {
            const cur = store.selectedBattleUnitIds;
            const next = cur.includes(hitPlayer.id)
              ? cur.filter((id) => id !== hitPlayer.id)
              : [...cur, hitPlayer.id];
            store.setSelectedBattleUnits(next);
          } else {
            store.setSelectedBattleUnits([hitPlayer.id]);
          }
        } else if (battle.phase === 'active') {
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
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.92 : 1.08), 0.52, 2.2));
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

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dash = 12,
    gap = 7,
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const nx = dx / len;
    const ny = dy / len;
    let dist = 0;
    g.beginPath();
    while (dist < len) {
      const segEnd = Math.min(len, dist + dash);
      g.moveTo(x1 + nx * dist, y1 + ny * dist);
      g.lineTo(x1 + nx * segEnd, y1 + ny * segEnd);
      dist += dash + gap;
    }
    g.strokePath();
  }

  private drawArrowHead(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    angle: number,
    size: number,
    color: number,
    alpha: number,
  ): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const baseL = {
      x: x - cos * size - sin * (size * 0.58),
      y: y - sin * size + cos * (size * 0.58),
    };
    const baseR = {
      x: x - cos * size + sin * (size * 0.58),
      y: y - sin * size - cos * (size * 0.58),
    };
    g.fillStyle(color, alpha);
    g.fillTriangle(x, y, baseL.x, baseL.y, baseR.x, baseR.y);
  }

  private drawDefensiveArc(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    facing: number,
    radius: number,
    color: number,
    alpha: number,
  ): void {
    const segments = 10;
    const halfSpan = Math.PI * 0.48;
    g.lineStyle(2.6, color, alpha);
    g.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a = facing - halfSpan + (i / segments) * (halfSpan * 2);
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * (radius * 0.72);
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }

  private pushVfx(p: VfxParticle): void {
    if (this.vfxPool.length >= 190) return;
    this.vfxPool.push(p);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.12);
    this.animTime += dt;

    const store = useGameStore.getState();
    const battle = store.battle;
    if (!battle) return;

    const cam = this.cameras.main;
    if (store.battleCameraFocus && store.battleCameraFocus.seq !== this.lastCameraFocusSeq) {
      this.lastCameraFocusSeq = store.battleCameraFocus.seq;
      cam.centerOn(store.battleCameraFocus.x, store.battleCameraFocus.y);
    }

    // Câmera livre tática (WASD / Setas)
    if (store.activeModal === 'none') {
      const panSpeed = (540 / Math.max(0.4, cam.zoom)) * dt;
      if (this.cursors?.left.isDown || this.wasd?.A.isDown) cam.scrollX -= panSpeed;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown) cam.scrollX += panSpeed;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) cam.scrollY -= panSpeed;
      if (this.cursors?.down.isDown || this.wasd?.S.isDown) cam.scrollY += panSpeed;
    }

    const wv = cam.worldView;
    battleCameraViewRef.x = wv.x;
    battleCameraViewRef.y = wv.y;
    battleCameraViewRef.width = wv.width;
    battleCameraViewRef.height = wv.height;
    battleCameraViewRef.ready = true;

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
    const biome = battle.biome ?? 'mediterranean';
    const dustKind: 'dust' | 'dust_sand' = biome === 'arid' ? 'dust_sand' : 'dust';
    const og = this.overlayGraphics;
    const bg = this.barGraphics;
    const rg = this.riverAnimGraphics;
    const wg = this.weatherGraphics;
    const lo = this.lightingOverlay;
    og.clear();
    bg.clear();
    rg.clear();
    wg.clear();
    lo.clear();
    this.shadowGraphics.clear();
    this.unitBlitter.clear();
    this.fxBlitter.clear();

    for (const lbl of this.routingLabels.values()) lbl.setVisible(false);
    for (const lbl of this.flashLabels.values()) lbl.setVisible(false);
    const labelAlpha = battle.phase === 'deployment' ? 0.56 : 0.26;
    for (const tl of this.terrainLabels) tl.setAlpha(labelAlpha);

    // Corrente animada nos rios
    rg.lineStyle(2, biome === 'arid' ? 0xcff4f7 : 0xbfe4f7, 0.38);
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

    // Zona de posicionamento pré-batalha + Setas Táticas da Mesa de Guerra
    if (battle.phase === 'deployment') {
      og.fillStyle(0xc9a227, 0.09);
      og.lineStyle(2.5, 0xe7c96e, 0.68);
      og.fillRect(60, 95, 520, battle.fieldHeight - 285);
      og.strokeRect(60, 95, 520, battle.fieldHeight - 285);

      const pulsePlan = 0.65 + Math.sin(this.animTime * 4.5) * 0.35;
      for (const unit of battle.units) {
        if (unit.side !== 'player' || unit.isDestroyed || unit.isRetreated || unit.isRouting) continue;
        const plan = unit.battlePlan;
        if (!plan) continue;

        const isSel = selectedIds.includes(unit.id);
        const color =
          plan.kind === 'move'
            ? 0xf2d06b
            : plan.kind === 'attack' || plan.kind === 'charge'
              ? 0xe85a4a
              : plan.kind === 'flank'
                ? 0xf5a842
                : plan.kind === 'defend' || plan.kind === 'guard_flank'
                  ? 0x7ec2e8
                  : 0xefb35a;
        const alpha = isSel ? 0.94 : 0.52;
        const lw = isSel ? 2.8 : 1.9;

        // Reserva temporizada: anel duplo dourado sob a coorte
        if (plan.delaySeconds && plan.delaySeconds > 0) {
          og.lineStyle(3.4, 0x1b120c, alpha * 0.55);
          og.strokeEllipse(unit.x, unit.y + 4, 68, 36);
          og.lineStyle(1.8, 0xf2d06b, alpha * 0.92);
          og.strokeEllipse(unit.x, unit.y + 4, 68, 36);
          og.lineStyle(1.2, 0xfff0b0, alpha * 0.72);
          og.strokeEllipse(unit.x, unit.y + 4, 78, 44);
        }

        const pts: Array<{ x: number; y: number }> = [{ x: unit.x, y: unit.y }];
        for (const wp of plan.waypoints) pts.push(wp);

        const targetEnemy = plan.targetUnitId
          ? battle.units.find(
              (e) => e.id === plan.targetUnitId && e.side === 'enemy' && !e.isDestroyed && !e.isRetreated,
            )
          : undefined;
        if (targetEnemy) {
          pts.push({ x: targetEnemy.x, y: targetEnemy.y });
        }

        if (pts.length >= 2) {
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const isLast = i === pts.length - 2;
            let ex = p1.x;
            let ey = p1.y;
            const segDx = p1.x - p0.x;
            const segDy = p1.y - p0.y;
            const segLen = Math.hypot(segDx, segDy);
            if (isLast && targetEnemy && segLen > 36) {
              ex = p1.x - (segDx / segLen) * 28;
              ey = p1.y - (segDy / segLen) * 28;
            }
            // Sombra escura para alto contraste sobre areia/grama
            og.lineStyle(lw + 2.4, 0x1b120c, alpha * 0.52);
            this.drawDashedLine(og, p0.x, p0.y, ex, ey, isSel ? 13 : 10, isSel ? 6 : 7);
            og.lineStyle(lw, color, alpha);
            this.drawDashedLine(og, p0.x, p0.y, ex, ey, isSel ? 13 : 10, isSel ? 6 : 7);

            if (!isLast) {
              og.fillStyle(color, alpha);
              og.fillCircle(p1.x, p1.y, isSel ? 5.2 : 4.2);
              og.lineStyle(1.6, 0x1b120c, alpha * 0.85);
              og.strokeCircle(p1.x, p1.y, isSel ? 5.2 : 4.2);
            } else if (segLen > 12) {
              const angle = Math.atan2(segDy, segDx);
              this.drawArrowHead(og, ex, ey, angle, isSel ? 16 : 13, 0x1b120c, alpha * 0.58);
              this.drawArrowHead(og, ex, ey, angle, isSel ? 13 : 10, color, alpha);
            }
          }
        }

        if (targetEnemy) {
          og.lineStyle(isSel ? 4.4 : 3.4, 0x1b120c, (isSel ? 0.5 : 0.35));
          og.strokeEllipse(targetEnemy.x, targetEnemy.y + 4, 82, 42);
          og.lineStyle(isSel ? 2.6 : 1.8, color, (isSel ? 0.72 : 0.45) + pulsePlan * 0.28);
          og.strokeEllipse(targetEnemy.x, targetEnemy.y + 4, 82, 42);
        }

        if (plan.kind === 'defend' || plan.kind === 'guard_flank') {
          const anchor = plan.waypoints.length > 0 ? plan.waypoints[plan.waypoints.length - 1] : unit;
          this.drawDefensiveArc(og, anchor.x, anchor.y, plan.desiredFacing ?? 0, 32, 0x1b120c, alpha * 0.55);
          this.drawDefensiveArc(og, anchor.x, anchor.y, plan.desiredFacing ?? 0, 32, 0x7ec2e8, alpha);
        }
      }
    }

    // Balanço suave das árvores ao vento
    for (const tr of this.treeRefs) {
      tr.sprite.rotation = Math.sin(this.animTime * 1.7 + tr.phase) * 0.032;
    }

    // Gerar partículas periódicas de poeira/areia, faíscas, golpes de aço e folhas
    this.dustSpawnTimer += dt;
    const spawnDust = atmosphere && battle.phase === 'active' && !battle.paused && this.dustSpawnTimer > 0.13;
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
        alpha: biome === 'arid' ? 0.45 : 0.72,
      });
    }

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
    interface HdDrawItem {
      x: number;
      y: number;
      sortY: number;
      frame: string;
      scale: number;
      flipX: boolean;
      rot: number;
      shadowRx: number;
      shadowRy: number;
    }
    const useHd = this.textures.exists(HD_UNITS_ATLAS_KEY);
    const hdAtlasTex = useHd ? this.textures.get(HD_UNITS_ATLAS_KEY) : null;
    const sg = this.shadowGraphics;
    const drawQueue: DrawItem[] = [];
    const hdDrawQueue: HdDrawItem[] = [];
    const lerpRate = Math.min(1, dt * 6.5);
    const pulse = 0.65 + Math.sin(this.animTime * 5) * 0.35;

    for (const unit of visibleUnits) {
      const faction = FACTION_BY_ID[unit.factionId];
      const facColor = hexToNum(faction.color);
      const isSelected = selectedIds.includes(unit.id);
      const ratio = unit.initialSoldiers > 0 ? unit.soldiers / unit.initialSoldiers : 0;
      const aliveVisualCount = Math.max(1, Math.round(unit.visualSoldiers * ratio));

      // Carimbar soldados caídos no RenderTexture persistente
      const prevCount = this.lastVisualCount.get(unit.id);
      if (prevCount !== undefined && aliveVisualCount < prevCount) {
        const diff = Math.min(4, prevCount - aliveVisualCount);
        const facingRight = Math.cos(unit.facing) >= 0;
        if (useHd && this.fallenStampImg && hdAtlasTex) {
          const hdFallenFrame = getHdSoldierFrameName(unit.factionId, unit.typeId, 'fight0');
          if (hdAtlasTex.has(hdFallenFrame)) {
            const fScale = getHdUnitRenderScale(unit.typeId, unit.factionId) * 0.88;
            this.fallenStampImg
              .setFrame(hdFallenFrame)
              .setOrigin(0.5, 0.62)
              .setScale(fScale)
              .setFlipX(!facingRight)
              .setRotation(facingRight ? -1.42 : 1.42)
              .setTint(0xa89d8e)
              .setAlpha(0.84);
            for (let k = 0; k < diff; k++) {
              const sx = unit.x + (Math.random() - 0.5) * 44;
              const sy = unit.y + (Math.random() - 0.5) * 26;
              this.decalRT.draw(this.fallenStampImg, sx, sy);
            }
          }
        } else {
          const fallenFrame = getSoldierFrameName(unit.factionId, unit.typeId, 'fallen', facingRight);
          this.decalStampImg.setFrame(fallenFrame);
          this.decalStampImg.setOrigin(0.5, 0.78);
          this.decalStampImg.setAlpha(0.88);
          for (let k = 0; k < diff; k++) {
            const sx = unit.x + (Math.random() - 0.5) * 44;
            const sy = unit.y + (Math.random() - 0.5) * 28;
            this.decalRT.draw(this.decalStampImg, sx, sy);
          }
        }
      }
      this.lastVisualCount.set(unit.id, aliveVisualCount);

      // Círculo de alcance para unidades à distância selecionadas
      if (isSelected && unit.range > 0) {
        og.fillStyle(0xe7c96e, 0.045);
        og.fillCircle(unit.x, unit.y, unit.range);
        og.lineStyle(1.6, 0xe7c96e, 0.38);
        og.strokeCircle(unit.x, unit.y, unit.range);
      }

      // Linha de destino tático + chevron dourado
      if (isSelected && unit.waypoints.length > 0 && battle.phase === 'active') {
        og.lineStyle(2, 0xf2d06b, 0.65);
        og.beginPath();
        og.moveTo(unit.x, unit.y);
        for (const wp of unit.waypoints) og.lineTo(wp.x, wp.y);
        og.strokePath();
        const lastWp = unit.waypoints[unit.waypoints.length - 1];
        og.fillStyle(0xf2d06b, 0.85);
        og.fillTriangle(lastWp.x, lastWp.y - 7, lastWp.x + 6, lastWp.y, lastWp.x - 6, lastWp.y);
        og.fillTriangle(lastWp.x, lastWp.y + 7, lastWp.x + 6, lastWp.y, lastWp.x - 6, lastWp.y);
      }

      // Linha de engajamento e anel pulsante no alvo inimigo selecionado
      if (isSelected && unit.targetUnitId && battle.phase === 'active') {
        const tgt = visibleUnits.find((u) => u.id === unit.targetUnitId);
        if (tgt) {
          og.lineStyle(2, 0xd9483b, 0.62);
          og.beginPath();
          og.moveTo(unit.x, unit.y);
          og.lineTo(tgt.x, tgt.y);
          og.strokePath();
          og.lineStyle(2.4, 0xff7058, 0.55 + pulse * 0.35);
          og.strokeEllipse(tgt.x, tgt.y + 4, 82, 42);
        }
      }

      // Poeira/areia, faíscas e golpes de aço no choque
      if (spawnDust) {
        if (unit.isCharging || unit.waypoints.length > 0) {
          this.pushVfx({
            kind: dustKind,
            x: unit.x + (Math.random() - 0.5) * 42,
            y: unit.y + (Math.random() - 0.5) * 22,
            vx: -Math.cos(unit.facing) * 18 + (Math.random() - 0.5) * 14,
            vy: -14 - Math.random() * 10,
            life: 0,
            maxLife: unit.isCharging ? 0.95 : 0.72,
            alpha: unit.isCharging ? 0.72 : 0.44,
          });
        }
        if (unit.isEngaged) {
          const facingRight = Math.cos(unit.facing) >= 0;
          this.pushVfx({
            kind: 'spark',
            x: unit.x + Math.cos(unit.facing) * 18 + (Math.random() - 0.5) * 28,
            y: unit.y + (Math.random() - 0.5) * 22 - 10,
            vx: (Math.random() - 0.5) * 68,
            vy: -34 - Math.random() * 38,
            life: 0,
            maxLife: 0.35,
            alpha: 0.98,
          });
          if (Math.random() < 0.48) {
            this.pushVfx({
              kind: facingRight ? 'slash_R' : 'slash_L',
              x: unit.x + Math.cos(unit.facing) * 16 + (Math.random() - 0.5) * 24,
              y: unit.y + (Math.random() - 0.5) * 18 - 16,
              vx: Math.cos(unit.facing) * 14,
              vy: -6,
              life: 0,
              maxLife: 0.22,
              alpha: 0.92,
            });
          }
          this.pushVfx({
            kind: dustKind,
            x: unit.x + (Math.random() - 0.5) * 34,
            y: unit.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 24,
            vy: -18 - Math.random() * 12,
            life: 0,
            maxLife: 0.85,
            alpha: 0.56,
          });
        }
      }

      // Interpolação suave por soldado nas transições de formação
      const targetOffsetsRaw = getFormationOffsets(unit.formation, aliveVisualCount);
      const facingRight = Math.cos(unit.facing) >= 0;
      const fSize = getUnitFrameSize(unit.typeId);
      const hdScale = getHdUnitRenderScale(unit.typeId, unit.factionId);
      const hdShadow = getHdShadowMetrics(unit.typeId);
      const isUnitMoving = unit.waypoints.length > 0 && !unit.isEngaged;
      const isRangedFiring = unit.range > 0 && unit.attackCooldown > 1.1;
      const canTestudo =
        unit.formation === 'testudo' &&
        !isMountedOrBeastType(unit.typeId) &&
        unit.typeId !== 'maquinas_cerco' &&
        unit.typeId !== 'arqueiros';

      let curOffsets = this.unitSoldierOffsets.get(unit.id);
      if (!curOffsets || curOffsets.length !== targetOffsetsRaw.length) {
        curOffsets = targetOffsetsRaw.map((off, i) => {
          const rot = rotateOffset(off, unit.facing);
          const jx = Math.sin(i * 12.9898 + unit.id.length) * 1.4;
          const jy = Math.cos(i * 78.233 + unit.id.length) * 0.9;
          return { x: rot.x + jx, y: rot.y * 0.65 + jy };
        });
        this.unitSoldierOffsets.set(unit.id, curOffsets);
      }

      const marchIdx = Math.floor(this.animTime * 6.5) % 4;
      let minOX = 0;
      let maxOX = 0;
      let minOY = 0;
      let maxOY = 0;

      for (let i = 0; i < targetOffsetsRaw.length; i++) {
        const rot = rotateOffset(targetOffsetsRaw[i], unit.facing);
        const jx = Math.sin(i * 12.9898 + unit.id.length) * 1.4;
        const jy = Math.cos(i * 78.233 + unit.id.length) * 0.9;
        const tx = rot.x + jx;
        const ty = rot.y * 0.65 + jy;
        const cur = curOffsets[i];
        const moveDist = Math.hypot(tx - cur.x, ty - cur.y);
        if (moveDist > 0.2) {
          cur.x += (tx - cur.x) * lerpRate;
          cur.y += (ty - cur.y) * lerpRate;
        } else {
          cur.x = tx;
          cur.y = ty;
        }

        if (i === 0) {
          minOX = maxOX = cur.x;
          minOY = maxOY = cur.y;
        } else {
          if (cur.x < minOX) minOX = cur.x;
          if (cur.x > maxOX) maxOX = cur.x;
          if (cur.y < minOY) minOY = cur.y;
          if (cur.y > maxOY) maxOY = cur.y;
        }

        const isTransitioning = moveDist > 2.2;
        const isMoving = isUnitMoving || isTransitioning;
        const soldierFacingRight = unit.formation === 'orbis' ? cur.x >= 0 : facingRight;
        const dir = soldierFacingRight ? 1 : -1;

        if (useHd && hdAtlasTex) {
          const kinPhase = unit.animPhase + i * 0.95;
          let pose: PoseId = 'march0';
          let kx = 0;
          let ky = 0;
          let kRot = 0;

          if (canTestudo) {
            pose = 'testudo';
            ky = isMoving ? -Math.abs(Math.sin(kinPhase)) * 1.2 : 0;
            kRot = isMoving ? Math.sin(kinPhase) * 0.018 : 0;
          } else if (unit.isEngaged) {
            const strikeWave = Math.sin(this.animTime * 7.2 + i * 1.15);
            pose = strikeWave > -0.15 ? 'fight0' : 'march0';
            const lunge = Math.max(0, strikeWave);
            kx = dir * lunge * 3.5;
            ky = -Math.abs(strikeWave) * 1.1;
            kRot = dir * 0.075 * lunge;
          } else if (isRangedFiring) {
            pose = 'fight0';
            kRot = dir * 0.025;
          } else if (isMoving) {
            pose = 'march0';
            ky = -Math.abs(Math.sin(kinPhase)) * 2.5;
            kRot = Math.sin(kinPhase) * 0.042;
          } else {
            pose = 'march0';
            kRot = Math.sin(this.animTime * 1.4 + i * 0.7) * 0.012;
          }

          const frame = getHdSoldierFrameName(unit.factionId, unit.typeId, pose);
          hdDrawQueue.push({
            x: unit.x + cur.x + kx,
            y: unit.y + cur.y + ky,
            sortY: unit.y + cur.y,
            frame,
            scale: hdScale,
            flipX: !soldierFacingRight,
            rot: kRot,
            shadowRx: hdShadow.rx,
            shadowRy: hdShadow.ry,
          });
        } else {
          const bob = Math.sin(unit.animPhase + i * 0.85) * (unit.isEngaged ? 1.5 : isMoving ? 1.1 : 0.35);
          const sx = unit.x + cur.x;
          const sy = unit.y + cur.y + bob;

          let pose: PoseId;
          if (canTestudo) {
            pose = 'testudo';
          } else if (unit.isEngaged || isRangedFiring) {
            pose = Math.floor(this.animTime * 4.5 + i * 0.6) % 2 === 0 ? 'fight0' : 'fight1';
          } else if (isMoving) {
            const m = (marchIdx + (i % 4)) % 4;
            pose = (`march${m}` as PoseId);
          } else {
            pose = i % 2 === 0 ? 'march0' : 'march2';
          }

          const anchorX = getUnitAnchorX(unit.typeId, soldierFacingRight);
          const frame = getSoldierFrameName(unit.factionId, unit.typeId, pose, soldierFacingRight);
          drawQueue.push({
            x: sx,
            y: sy,
            frame,
            ox: anchorX,
            oy: fSize.h - 8,
          });
        }
      }

      // Auras visuais sutis de habilidades táticas ativas
      const auraCx = unit.x + (minOX + maxOX) / 2;
      const auraCy = unit.y + (minOY + maxOY) / 2 + 2;
      const auraW = Math.max(46, maxOX - minOX + 28);
      const auraH = Math.max(28, maxOY - minOY + 18);
      if (hasActiveAbility(unit, 'grito_guerra')) {
        og.fillStyle(0xd9483b, 0.14 + pulse * 0.08);
        og.fillEllipse(auraCx, auraCy, auraW + 8, auraH + 6);
        og.lineStyle(1.8, 0xff7058, 0.65);
        og.strokeEllipse(auraCx, auraCy, auraW + 8, auraH + 6);
      }
      if (hasActiveAbility(unit, 'muralha_ferro')) {
        og.fillStyle(0x6ab1dc, 0.14 + pulse * 0.06);
        og.fillEllipse(auraCx, auraCy, auraW + 8, auraH + 6);
        og.lineStyle(2.0, 0x8cc7eb, 0.72);
        og.strokeEllipse(auraCx, auraCy, auraW + 8, auraH + 6);
      }
      if (hasActiveAbility(unit, 'investida_trovao')) {
        og.lineStyle(2.2, 0xf4d470, 0.55 + pulse * 0.35);
        og.strokeEllipse(auraCx, auraCy, auraW + 10, auraH + 8);
      }
      if (hasActiveAbility(unit, 'flechas_incendiarias')) {
        og.fillStyle(0xff8c2b, 0.12 + pulse * 0.08);
        og.fillEllipse(auraCx, auraCy, auraW + 6, auraH + 4);
      }
      if (hasActiveAbility(unit, 'tocar_cornu')) {
        og.lineStyle(1.8, 0xf7e08b, 0.4 + pulse * 0.35);
        og.strokeEllipse(auraCx, auraCy, auraW + 14, auraH + 10);
      }

      // Marcador de seleção ajustado ao contorno real da coorte (sem invadir vizinhos)
      if (isSelected) {
        og.lineStyle(2.4, 0xf2d06b, 0.92);
        og.strokeEllipse(auraCx, auraCy, auraW - 2, auraH - 2);
      }

      // Oficial da Coorte (Centurião / Estrategista / Chefe) apenas em unidades de infantaria
      if (
        !unit.isRouting &&
        aliveVisualCount >= 4 &&
        !isMountedOrBeastType(unit.typeId) &&
        unit.typeId !== 'maquinas_cerco'
      ) {
        const offRot = rotateOffset({ x: 18, y: 14 }, unit.facing);
        if (useHd && hdAtlasTex) {
          hdDrawQueue.push({
            x: unit.x + offRot.x,
            y: unit.y + offRot.y * 0.65,
            sortY: unit.y + offRot.y * 0.65 + 1,
            frame: getHdOfficerFrameName(unit.factionId),
            scale: 0.35,
            flipX: !facingRight,
            rot: Math.sin(this.animTime * 2.4 + unit.y * 0.03) * 0.03,
            shadowRx: 14,
            shadowRy: 6,
          });
        } else {
          const offFrame = getOfficerFrameName(
            unit.factionId,
            (Math.floor(this.animTime * 2.8 + unit.x * 0.01) % 2) as 0 | 1,
            facingRight,
          );
          drawQueue.push({
            x: unit.x + offRot.x,
            y: unit.y + offRot.y * 0.65,
            frame: offFrame,
            ox: 26,
            oy: 50,
          });
        }
      }

      // Porta-Estandarte (Aquilifer / Signifer) + bandeira SPQR
      if (useHd && hdAtlasTex) {
        hdDrawQueue.push({
          x: unit.x,
          y: unit.y - 2,
          sortY: unit.y - 1,
          frame: getHdBannerFrameName(unit.factionId),
          scale: 0.37,
          flipX: !facingRight,
          rot: Math.sin(this.animTime * 3.6 + unit.x * 0.03) * 0.045,
          shadowRx: 13,
          shadowRy: 5.5,
        });
      } else {
        const bannerFrame = getBannerFrameName(
          unit.factionId,
          (Math.floor(this.animTime * 5.2 + unit.x * 0.02) % 4) as 0 | 1 | 2 | 3,
        );
        drawQueue.push({
          x: unit.x,
          y: unit.y - 2,
          frame: bannerFrame,
          ox: 12,
          oy: 61,
        });
      }

      // Barras compactas de efetivo/moral posicionadas abaixo da última fileira real (depth 7)
      const barW = 48;
      const barX = unit.x - barW / 2;
      const barY = unit.y + Math.max(18, maxOY + 10);
      bg.fillStyle(0x140e0a, 0.88);
      bg.fillRect(barX - 1, barY - 1, barW + 2, 9);
      bg.fillStyle(facColor, 1);
      bg.fillRect(barX, barY, barW * Math.max(0, ratio), 4);
      const moraleRatio = unit.maxMorale > 0 ? unit.morale / unit.maxMorale : 0;
      bg.fillStyle(unit.isRouting ? 0xa3a3a3 : 0xe7c96e, 1);
      bg.fillRect(barX, barY + 5, barW * Math.max(0, moraleRatio), 2.5);

      if (unit.isRouting || unit.order === 'retreat') {
        const labelText = unit.isRouting ? 'EM FUGA' : 'RECUANDO';
        const labelBg = unit.isRouting ? '#5A1111' : '#5C431B';
        let rt = this.routingLabels.get(unit.id);
        if (!rt) {
          rt = this.add
            .text(unit.x, unit.y - 62, labelText, {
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
        rt.setPosition(unit.x, unit.y - 62).setVisible(true);
      }
    }

    // Ordenar globalmente por Y para profundidade 2.5D exata (1 único batch WebGL!)
    if (useHd && hdAtlasTex) {
      hdDrawQueue.sort((a, b) => a.sortY - b.sortY);
      sg.fillStyle(0x140d07, 0.30);
      let used = 0;
      for (const item of hdDrawQueue) {
        if (!hdAtlasTex.has(item.frame)) continue;
        sg.fillEllipse(item.x + 3, item.sortY + 1, item.shadowRx * 2, item.shadowRy * 2);
        let spr = this.unitSpritePool[used];
        if (!spr) {
          spr = this.add.image(item.x, item.y, HD_UNITS_ATLAS_KEY, item.frame);
          spr.setOrigin(0.5, 0.96).setDepth(6);
          this.unitSpritePool.push(spr);
        } else {
          spr.setFrame(item.frame);
        }
        spr
          .setPosition(item.x, item.y)
          .setScale(item.scale)
          .setFlipX(item.flipX)
          .setRotation(item.rot)
          .setVisible(true);
        used++;
      }
      for (let i = used; i < this.unitSpritePool.length; i++) {
        this.unitSpritePool[i].setVisible(false);
      }
    } else {
      const atlasTex = this.textures.get(BATTLE_ATLAS_KEY);
      drawQueue.sort((a, b) => a.y - b.y);
      for (const item of drawQueue) {
        if (atlasTex.has(item.frame)) {
          this.unitBlitter.create(item.x - item.ox, item.y - item.oy, item.frame);
        }
      }
    }

    // Projéteis: pedras (normais/fogo), flechas (normais/fogo) e dardos/javelins
    for (const p of battle.projectiles) {
      const arcOffset = Math.sin(p.progress * Math.PI) * p.arcHeight;
      const goingRight = p.targetX >= p.startX;
      const isStone = p.kind === 'stone' || p.kind === 'fire_stone';
      const isFire = p.kind === 'fire_arrow' || p.kind === 'fire_stone';

      og.fillStyle(0x000000, 0.24);
      og.fillEllipse(p.x, p.y, isStone ? 10 : 14, 4);

      if (isFire && Math.random() < 0.45) {
        this.pushVfx({
          kind: 'spark',
          x: p.x + (Math.random() - 0.5) * 6,
          y: p.y - arcOffset + (Math.random() - 0.5) * 6,
          vx: (goingRight ? -1 : 1) * 18,
          vy: -14 - Math.random() * 16,
          life: 0,
          maxLife: 0.28,
          alpha: 0.92,
        });
      }

      if (isStone) {
        if (isFire) {
          og.fillStyle(0xff7b1c, 0.45);
          og.fillCircle(p.x, p.y - arcOffset, 12);
        }
        this.fxBlitter.create(p.x - 8, p.y - arcOffset - 8, 'stone');
        if (p.progress > 0.88 && !this.seenProjectileIds.has(p.id)) {
          this.seenProjectileIds.add(p.id);
          this.decalStampImg.setFrame('crater').setOrigin(0.5, 0.5).setAlpha(0.7);
          this.decalRT.draw(this.decalStampImg, p.targetX, p.targetY);
          if (this.shakeTimer <= 0) this.shakeTimer = isFire ? 0.2 : 0.14;
        }
      } else if (p.kind === 'javelin') {
        const frame = goingRight ? 'javelin_R' : 'javelin_L';
        for (const [ox, oy] of [
          [0, 0],
          [-12, -8],
        ] as const) {
          this.fxBlitter.create(p.x + ox - 13, p.y + oy - arcOffset - 4, frame);
        }
        if (p.progress > 0.9 && !this.seenProjectileIds.has(p.id)) {
          this.seenProjectileIds.add(p.id);
          this.decalStampImg.setFrame(frame).setOrigin(0.5, 0.5).setAlpha(0.58);
          this.decalRT.draw(
            this.decalStampImg,
            p.targetX + (Math.random() - 0.5) * 20,
            p.targetY + (Math.random() - 0.5) * 14,
          );
        }
      } else {
        const frame = goingRight ? 'arrow_R' : 'arrow_L';
        for (const [ox, oy] of [
          [0, 0],
          [-10, -7],
          [8, 6],
        ] as const) {
          if (isFire) {
            og.fillStyle(0xff8c26, 0.55);
            og.fillCircle(p.x + ox + (goingRight ? 7 : -7), p.y + oy - arcOffset, 4.5);
          }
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
    if (this.seenProjectileIds.size > 140) {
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
      const isDust = vp.kind === 'dust' || vp.kind === 'dust_sand';
      const isSlash = vp.kind === 'slash_R' || vp.kind === 'slash_L';
      const bob = this.fxBlitter.create(
        vp.x - (isDust ? 12 : isSlash ? 12 : 7),
        vp.y - (isDust ? 12 : isSlash ? 11 : 7),
        vp.kind,
      );
      bob.setAlpha(vp.alpha * t);
    }

    // Flashes e avisos de combate (pooled + anti-colisão real entre rótulos próximos)
    const shownLabels = new Set<string>();
    const placedLabels: Array<{ x: number; y: number }> = [];
    for (const fl of battle.flashes) {
      if (fl.label === 'CARGA!' && this.shakeTimer <= 0 && fl.timer > 0.55) {
        this.shakeTimer = 0.18;
      }
      og.fillStyle(hexToNum(fl.color), Math.min(0.85, fl.timer * 1.8));
      og.fillCircle(fl.x, fl.y, 11 * (1 - Math.min(0.65, fl.timer * 0.4)));
      if (fl.label && !shownLabels.has(fl.label)) {
        shownLabels.add(fl.label);
        let floatY = fl.y - 64 - (0.6 - Math.min(0.6, fl.timer)) * 18;
        let guard = 0;
        while (
          guard < 8 &&
          placedLabels.some((p) => Math.abs(p.x - fl.x) < 92 && Math.abs(p.y - floatY) < 18)
        ) {
          floatY -= 20;
          guard += 1;
        }
        placedLabels.push({ x: fl.x, y: floatY });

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

    // Prévia visual do arraste de linha (botão direito estilo Total War)
    if (this.isLineDrag) {
      const dragLen = Math.hypot(
        this.lineDragEnd.x - this.lineDragStart.x,
        this.lineDragEnd.y - this.lineDragStart.y,
      );
      if (dragLen >= 28) {
        const activePool = battle.units.filter(
          (u) =>
            u.side === 'player' &&
            !u.isDestroyed &&
            !u.isRetreated &&
            !u.isRouting &&
            (selectedIds.length === 0 || selectedIds.includes(u.id)),
        );
        const isPlannedOutside = battle.phase === 'deployment' && this.lineDragStart.x > 580;
        const bounds =
          battle.phase === 'deployment' && !isPlannedOutside
            ? { minX: 85, maxX: 550, minY: 145, maxY: battle.fieldHeight - 215 }
            : { minX: 60, maxX: battle.fieldWidth - 60, minY: 75, maxY: battle.fieldHeight - 75 };
        const slots = computeLineFormationSlots(activePool, this.lineDragStart, this.lineDragEnd, bounds);
        const guideColor = isPlannedOutside ? 0xf5c85b : 0xe7c96e;
        const fillColor = isPlannedOutside ? 0xf5a842 : 0xe7c96e;
        const strokeColor = isPlannedOutside ? 0xffe08a : 0xf6de85;

        // Linha guia dourada/âmbar entre start e end
        og.lineStyle(2, guideColor, 0.78);
        og.beginPath();
        og.moveTo(this.lineDragStart.x, this.lineDragStart.y);
        og.lineTo(this.lineDragEnd.x, this.lineDragEnd.y);
        og.strokePath();

        // Blocos rotacionados semitransparentes + seta frontal de facing em cada slot previsto
        for (const slot of slots) {
          const cos = Math.cos(slot.facing);
          const sin = Math.sin(slot.facing);
          const hw = 16; // meia profundidade
          const hh = 22; // meia largura lateral
          const corners = [
            { lx: hw, ly: -hh },
            { lx: hw, ly: hh },
            { lx: -hw, ly: hh },
            { lx: -hw, ly: -hh },
          ].map(({ lx, ly }) => ({
            x: slot.x + lx * cos - ly * sin,
            y: slot.y + lx * sin + ly * cos,
          }));

          og.fillStyle(fillColor, 0.24);
          og.lineStyle(1.8, strokeColor, 0.94);
          og.beginPath();
          og.moveTo(corners[0].x, corners[0].y);
          og.lineTo(corners[1].x, corners[1].y);
          og.lineTo(corners[2].x, corners[2].y);
          og.lineTo(corners[3].x, corners[3].y);
          og.closePath();
          og.fillPath();
          og.strokePath();

          // Seta / chevron frontal indicando o facing previsto
          const tipX = slot.x + cos * (hw + 12);
          const tipY = slot.y + sin * (hw + 12);
          const baseL = { x: slot.x + cos * (hw + 2) - sin * 6, y: slot.y + sin * (hw + 2) + cos * 6 };
          const baseR = { x: slot.x + cos * (hw + 2) + sin * 6, y: slot.y + sin * (hw + 2) - cos * 6 };
          og.fillStyle(strokeColor, 0.95);
          og.fillTriangle(tipX, tipY, baseL.x, baseL.y, baseR.x, baseR.y);
        }
      }
    }

    // Micro-shake sutil de impacto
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

    // Bancos móveis de neblina quando clima === 'neblina'
    const isFog = atmosphere && battle.weather === 'neblina';
    for (const m of this.mistBanks) {
      m.img.setVisible(isFog);
      if (!isFog) continue;
      m.img.setAlpha(m.baseAlpha);
      m.img.x += m.speed * dt;
      if (m.img.x > battle.fieldWidth + 460) m.img.x = -460;
    }

    // Clima e iluminação dinâmica ajustada ao bioma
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
      const sunTint = biome === 'arid' ? 0xffd996 : biome === 'forest' ? 0xdce8f2 : 0xffe5ae;
      const baseAlpha = biome === 'arid' ? 0.055 : biome === 'forest' ? 0.025 : 0.035;
      const sunPulse = baseAlpha + Math.sin(this.animTime * 0.5) * 0.012;
      lo.fillStyle(sunTint, sunPulse);
      lo.fillRect(0, 0, this.scale.width, this.scale.height);
    }
  }
}

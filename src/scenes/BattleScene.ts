import Phaser from 'phaser';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { getFormationOffsets, rotateOffset } from '@/battle/formations';
import { stepBattleSimulation } from '@/battle/battleEngine';
import { useGameStore } from '@/store/gameStore';
import type { BattleState, BattleUnit } from '@/core/types';

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

export class BattleScene extends Phaser.Scene {
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private terrainGraphics!: Phaser.GameObjects.Graphics;
  private dynamicGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private weatherGraphics!: Phaser.GameObjects.Graphics;
  private routingLabels = new Map<string, Phaser.GameObjects.Text>();
  private flashLabels = new Map<string, Phaser.GameObjects.Text>();
  private clouds: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];
  private animTime = 0;
  private snapshotTimer = 0;

  private isMarquee = false;
  private marqueeStart = { x: 0, y: 0 };
  private marqueeEnd = { x: 0, y: 0 };
  private draggingDeployUnitId: string | null = null;
  private rainDrops: Array<{ x: number; y: number; len: number; speed: number }> = [];

  constructor() {
    super('BattleScene');
  }

  create(): void {
    this.clouds = [];
    this.rainDrops = [];
    this.routingLabels.clear();
    this.flashLabels.clear();
    this.isMarquee = false;
    this.draggingDeployUnitId = null;

    const battle = useGameStore.getState().battle;
    const fw = battle?.fieldWidth ?? 1600;
    const fh = battle?.fieldHeight ?? 960;

    this.cameras.main.setBackgroundColor('#2B261E');
    this.cameras.main.setBounds(-120, -140, fw + 240, fh + 320);
    const usableH = Math.max(360, this.scale.height - 64 - 148);
    const fitZoom = Math.min(this.scale.width / fw, usableH / fh) * 0.96;
    this.cameras.main.setZoom(Phaser.Math.Clamp(fitZoom, 0.5, 1.35));
    // Deslocar o centro verticalmente para compensar o rodapé mais alto que o cabeçalho
    this.cameras.main.centerOn(fw / 2, fh / 2 + 44 / this.cameras.main.zoom);

    this.bgGraphics = this.add.graphics();
    this.terrainGraphics = this.add.graphics();
    this.dynamicGraphics = this.add.graphics();
    this.fxGraphics = this.add.graphics();
    this.weatherGraphics = this.add.graphics();

    if (battle) {
      this.drawBattlefieldBase(battle);
    }

    for (let i = 0; i < 4; i++) {
      const img = this.add.image((i * 420) % fw, 140 + i * 190, 'cloud_shadow');
      img.setScale(2.1);
      img.setAlpha(0.28);
      this.clouds.push({ img, speed: 18 + i * 6 });
    }

    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random() * fw,
        y: Math.random() * fh,
        len: 14 + Math.random() * 14,
        speed: 480 + Math.random() * 200,
      });
    }

    this.setupInputs();
  }

  private drawBattlefieldBase(battle: BattleState): void {
    const fw = battle.fieldWidth;
    const fh = battle.fieldHeight;
    const g = this.bgGraphics;
    g.clear();

    // Base campestre mediterrânea quente
    const baseTop = battle.terrain === 'floresta' ? 0x4f6134 : battle.terrain === 'colina' ? 0x8d814b : 0x7c8647;
    const baseBot = battle.terrain === 'floresta' ? 0x3b4926 : battle.terrain === 'colina' ? 0x6f6336 : 0x5d6a33;
    g.fillGradientStyle(baseTop, baseTop, baseBot, baseBot, 1);
    g.fillRect(0, 0, fw, fh);

    // Moldura de campo em perspectiva 2.5D
    g.lineStyle(4, 0x8c6239, 0.75);
    g.strokeRect(2, 2, fw - 4, fh - 4);

    // Manchas orgânicas de solo/grama dourada
    for (let i = 0; i < 36; i++) {
      const px = ((i * 257) % (fw - 120)) + 60;
      const py = ((i * 193) % (fh - 120)) + 60;
      g.fillStyle(i % 2 === 0 ? 0x9b8e57 : 0x46582a, 0.16);
      g.fillEllipse(px, py, 140 + (i % 4) * 35, 65 + (i % 3) * 20);
    }

    // Feições estáticas: colinas e rios
    const tg = this.terrainGraphics;
    tg.clear();
    for (const f of battle.features) {
      if (f.type === 'colina') {
        tg.fillStyle(0x4b4125, 0.28);
        tg.fillEllipse(f.x + 8, f.y + 10, f.radiusX * 2, f.radiusY * 2);
        tg.fillStyle(0x9a8f58, 0.78);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.9, f.radiusY * 1.9);
        tg.lineStyle(2, 0xcab87e, 0.42);
        tg.strokeEllipse(f.x, f.y, f.radiusX * 1.45, f.radiusY * 1.45);
        tg.fillStyle(0xb6a96e, 0.65);
        tg.fillEllipse(f.x - 8, f.y - 6, f.radiusX * 1.0, f.radiusY * 0.9);
      } else if (f.type === 'rio') {
        tg.fillStyle(0x3a6445, 0.5);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.4, f.radiusY * 2.1);
        tg.fillStyle(0x286187, 0.92);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.9, f.radiusY * 1.95);
      } else if (f.type === 'vau') {
        tg.fillStyle(0x9c8e64, 0.85);
        tg.fillEllipse(f.x, f.y, f.radiusX * 2.1, f.radiusY * 1.5);
        tg.lineStyle(1.5, 0xd8c89e, 0.55);
        tg.strokeEllipse(f.x, f.y, f.radiusX * 1.85, f.radiusY * 1.3);
      } else if (f.type === 'rochedo') {
        tg.fillStyle(0x2b251e, 0.45);
        tg.fillEllipse(f.x + 5, f.y + 8, f.radiusX * 2.1, f.radiusY * 1.8);
        tg.fillStyle(0x787166, 1);
        tg.fillEllipse(f.x, f.y, f.radiusX * 1.8, f.radiusY * 1.5);
        tg.fillStyle(0x9e9588, 0.8);
        tg.fillEllipse(f.x - 6, f.y - 5, f.radiusX * 1.1, f.radiusY * 0.8);
      }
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

      // Botão direito em combate emite ordem de movimento ou ataque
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

      // Em combate: iniciar seleção múltipla (marquee) ou selecionar unidade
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
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.92 : 1.08), 0.55, 1.8));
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
      if (u.side !== side || u.isDestroyed) continue;
      if (Math.hypot(u.x - x, u.y - y) <= 44) return u;
    }
    return null;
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

    this.renderBattleFrame(battle, store.selectedBattleUnitIds, store.settings.atmosphereEnabled);
  }

  private renderBattleFrame(
    battle: BattleState,
    selectedIds: string[],
    atmosphere: boolean,
  ): void {
    const g = this.dynamicGraphics;
    const fx = this.fxGraphics;
    const wg = this.weatherGraphics;
    g.clear();
    fx.clear();
    wg.clear();

    for (const lbl of this.routingLabels.values()) lbl.setVisible(false);
    for (const lbl of this.flashLabels.values()) lbl.setVisible(false);

    // Zona de posicionamento pré-batalha (acima do rodapé tático)
    if (battle.phase === 'deployment') {
      g.fillStyle(0xc9a227, 0.12);
      g.lineStyle(2.5, 0xd8b44b, 0.65);
      g.fillRect(60, 95, 520, battle.fieldHeight - 285);
      g.strokeRect(60, 95, 520, battle.fieldHeight - 285);
    }

    // Bosques orgânicos animados com sombra densa e copas sobrepostas
    const sway = Math.sin(this.animTime * 2.1) * 2.0;
    const forestOffsets = [
      [0, 0, 22],
      [-0.45, -0.35, 18],
      [0.42, -0.3, 19],
      [-0.5, 0.25, 17],
      [0.38, 0.35, 20],
      [-0.12, -0.52, 16],
      [0.14, 0.48, 17],
      [0.62, 0.02, 15],
      [-0.68, -0.05, 16],
      [0.05, -0.18, 21],
      [-0.26, 0.12, 19],
    ];
    for (const f of battle.features) {
      if (f.type !== 'floresta') continue;
      // Sombra de bosque no solo
      g.fillStyle(0x1f2814, 0.32);
      g.fillEllipse(f.x + 8, f.y + 10, f.radiusX * 1.8, f.radiusY * 1.5);
      for (let i = 0; i < forestOffsets.length; i++) {
        const [ox, oy, r] = forestOffsets[i];
        const tx = f.x + ox * f.radiusX * 0.9;
        const ty = f.y + oy * f.radiusY * 0.9;
        g.fillStyle(0x213217, 0.48);
        g.fillEllipse(tx + 4, ty + 7, r * 2, r * 1.1);
        g.fillStyle(i % 2 === 0 ? 0x2c441e : 0x365225, 0.96);
        g.fillCircle(tx + sway * (0.6 + (i % 3) * 0.2), ty - 3, r);
        g.fillStyle(0x4c6e34, 0.78);
        g.fillCircle(tx - r * 0.22 + sway, ty - r * 0.28, r * 0.62);
      }
    }

    // Ordenar unidades por Y (perspectiva 2.5D)
    const visibleUnits = battle.units
      .filter((u) => !u.isDestroyed)
      .sort((a, b) => a.y - b.y);

    for (const unit of visibleUnits) {
      const faction = FACTION_BY_ID[unit.factionId];
      const primary = hexToNum(faction.color);
      const secondary = hexToNum(faction.secondaryColor);
      const isSelected = selectedIds.includes(unit.id);

      // Linha de destino tático
      if (isSelected && unit.waypoints.length > 0 && battle.phase === 'active') {
        g.lineStyle(1.8, 0xe7c96e, 0.55);
        g.beginPath();
        g.moveTo(unit.x, unit.y);
        for (const wp of unit.waypoints) g.lineTo(wp.x, wp.y);
        g.strokePath();
      }

      // Anel de seleção dourado sob a unidade
      if (isSelected) {
        g.lineStyle(3, 0xf2d06b, 0.95);
        g.strokeEllipse(unit.x, unit.y + 4, 78, 42);
      }

      // Soldados individuais organizados conforme formação
      const ratio = unit.initialSoldiers > 0 ? unit.soldiers / unit.initialSoldiers : 0;
      const aliveVisualCount = Math.max(1, Math.round(unit.visualSoldiers * ratio));
      const offsets = getFormationOffsets(unit.formation, aliveVisualCount);

      for (let i = 0; i < offsets.length; i++) {
        const rot = rotateOffset(offsets[i], unit.facing);
        const bob = Math.sin(unit.animPhase + i * 0.9) * (unit.isEngaged ? 2.5 : 1.1);
        const sx = unit.x + rot.x;
        const sy = unit.y + rot.y * 0.65 + bob;

        // Sombra do soldado
        g.fillStyle(0x000000, 0.35);
        g.fillEllipse(sx, sy + 6, unit.typeId === 'elefantes_guerra' ? 22 : 10, 5);

        if (unit.typeId === 'elefantes_guerra') {
          g.fillStyle(0x6e6a63, 1);
          g.fillEllipse(sx, sy - 4, 22, 14);
          g.fillStyle(primary, 1);
          g.fillRect(sx - 6, sy - 12, 12, 9);
          g.fillStyle(0xf5eedb, 1);
          g.fillRect(sx + (unit.facing > 1 ? -11 : 8), sy - 2, 5, 2);
        } else if (unit.typeId === 'cavalaria') {
          g.fillStyle(0x6d4a2d, 1);
          g.fillEllipse(sx, sy, 14, 7);
          g.fillStyle(primary, 1);
          g.fillCircle(sx, sy - 6, 4);
          g.fillStyle(secondary, 1);
          g.fillCircle(sx, sy - 10, 2.5);
        } else if (unit.typeId === 'maquinas_cerco') {
          g.fillStyle(0x6f4a24, 1);
          g.fillRect(sx - 9, sy - 6, 18, 9);
          g.lineStyle(2, 0xd8c392, 1);
          g.beginPath();
          g.moveTo(sx - 10, sy - 2);
          g.lineTo(sx + 10, sy - 2);
          g.strokePath();
        } else {
          // Infantaria / Legionários / Lanceiros / Arqueiros
          g.fillStyle(primary, 1);
          g.fillCircle(sx, sy - 2, 4.2);
          // Escudo scutum (fechado por cima se em Testudo)
          if (unit.formation === 'testudo') {
            g.fillStyle(primary, 0.95);
            g.lineStyle(1, secondary, 0.95);
            g.fillRect(sx - 5, sy - 9, 10, 7);
            g.strokeRect(sx - 5, sy - 9, 10, 7);
          } else {
            g.fillStyle(primary, 1);
            g.lineStyle(0.8, secondary, 0.9);
            g.fillRect(sx + (unit.side === 'player' ? 2 : -6), sy - 5, 4.5, 8);
            g.strokeRect(sx + (unit.side === 'player' ? 2 : -6), sy - 5, 4.5, 8);
          }
          // Elmo / cabeça
          g.fillStyle(0xcbb283, 1);
          g.fillCircle(sx, sy - 6.5, 2.6);
        }
      }

      // Estandarte / bandeira animada da unidade
      const flagWave = Math.sin(this.animTime * 5 + unit.x * 0.05) * 3;
      g.lineStyle(2, 0xd8b44b, 1);
      g.beginPath();
      g.moveTo(unit.x, unit.y - 2);
      g.lineTo(unit.x, unit.y - 34);
      g.strokePath();
      g.fillStyle(unit.isRouting ? 0x6e665e : primary, 1);
      g.fillRect(unit.x, unit.y - 33, 15, 10 + flagWave * 0.25);

      // Barras compactas de efetivo e moral
      const barW = 46;
      const barX = unit.x - barW / 2;
      const barY = unit.y + 24;
      g.fillStyle(0x140e0a, 0.85);
      g.fillRect(barX - 1, barY - 1, barW + 2, 10);
      g.fillStyle(unit.side === 'player' ? 0xb83030 : 0x2c78a0, 1);
      g.fillRect(barX, barY, barW * Math.max(0, ratio), 4);
      const moraleRatio = unit.maxMorale > 0 ? unit.morale / unit.maxMorale : 0;
      g.fillStyle(unit.isRouting ? 0xa3a3a3 : 0xd8b44b, 1);
      g.fillRect(barX, barY + 5, barW * Math.max(0, moraleRatio), 3);

      if (unit.isRouting) {
        let rt = this.routingLabels.get(unit.id);
        if (!rt) {
          rt = this.add
            .text(unit.x, unit.y - 44, 'EM FUGA', {
              fontFamily: 'Cinzel, Georgia, serif',
              fontSize: '11px',
              color: '#F5E6C4',
              backgroundColor: '#5A1111',
              padding: { x: 4, y: 1 },
            })
            .setOrigin(0.5);
          this.routingLabels.set(unit.id, rt);
        }
        rt.setPosition(unit.x, unit.y - 44).setVisible(true);
      }
    }

    // Projéteis em arco parabólico
    for (const p of battle.projectiles) {
      const arcOffset = Math.sin(p.progress * Math.PI) * p.arcHeight;
      // Sombra no solo
      fx.fillStyle(0x000000, 0.25);
      fx.fillEllipse(p.x, p.y, p.kind === 'stone' ? 8 : 5, 3);
      // Projétil elevado
      if (p.kind === 'stone') {
        fx.fillStyle(0xd8c9a8, 1);
        fx.fillCircle(p.x, p.y - arcOffset, 4.5);
      } else {
        fx.lineStyle(2, 0xf2e3c2, 0.95);
        fx.beginPath();
        fx.moveTo(p.x - 6, p.y - arcOffset);
        fx.lineTo(p.x + 6, p.y - arcOffset);
        fx.strokePath();
      }
    }

    // Flashes e avisos de combate (CARGA!, FLANCO, RETAGUARDA) sem sobreposição
    const shownLabels = new Set<string>();
    for (const fl of battle.flashes) {
      fx.fillStyle(hexToNum(fl.color), Math.min(1, fl.timer * 2));
      fx.fillCircle(fl.x, fl.y, 9 * (1 - Math.min(0.6, fl.timer * 0.4)));
      if (fl.label && !shownLabels.has(fl.label)) {
        shownLabels.add(fl.label);
        const floatY = fl.y - 46 - shownLabels.size * 14 - (0.6 - Math.min(0.6, fl.timer)) * 18;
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
            .setOrigin(0.5);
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
      fx.fillStyle(0xd8b44b, 0.14);
      fx.lineStyle(2, 0xe7c96e, 0.9);
      fx.fillRect(x, y, w, h);
      fx.strokeRect(x, y, w, h);
    }

    // Nuvens e clima (Chuva / Neblina)
    for (const c of this.clouds) {
      c.img.setVisible(atmosphere);
      if (!atmosphere) continue;
      c.img.x += c.speed * 0.016;
      if (c.img.x > battle.fieldWidth + 200) c.img.x = -200;
    }

    if (atmosphere && battle.weather === 'chuva') {
      wg.lineStyle(1.2, 0xbcd8ee, 0.42);
      for (const r of this.rainDrops) {
        r.y += r.speed * 0.016;
        r.x -= r.speed * 0.004;
        if (r.y > battle.fieldHeight) {
          r.y = -20;
          r.x = Math.random() * battle.fieldWidth;
        }
        wg.beginPath();
        wg.moveTo(r.x, r.y);
        wg.lineTo(r.x - 4, r.y + r.len);
        wg.strokePath();
      }
    } else if (atmosphere && battle.weather === 'neblina') {
      wg.fillStyle(0xeae2d3, 0.14);
      wg.fillRect(0, 0, battle.fieldWidth, battle.fieldHeight);
    }
  }
}

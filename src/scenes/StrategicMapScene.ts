import Phaser from 'phaser';
import {
  DECORATIVE_ISLANDS,
  FACTION_BY_ID,
  RIVERS_DATA,
  TERRITORY_BY_ID,
  TERRITORY_DEFS,
  TRADE_ROUTES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/core/dataRegistry';
import { computeVisibilityMap } from '@/campaign/fogOfWar';
import { getReachableDestinations } from '@/campaign/strategicPathfinding';
import { getArmyTotalSoldiers } from '@/military/militarySystem';
import { useGameStore } from '@/store/gameStore';
import type { CampaignState } from '@/core/types';

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

interface CloudItem {
  sprite: Phaser.GameObjects.Image;
  speed: number;
}

interface ArmyToken {
  container: Phaser.GameObjects.Container;
  banner: Phaser.GameObjects.Graphics;
  baseX: number;
  baseY: number;
  armyId: string;
}

export class StrategicMapScene extends Phaser.Scene {
  private mapLayer!: Phaser.GameObjects.Container;
  private seaAnimGraphics!: Phaser.GameObjects.Graphics;
  private dynamicGraphics!: Phaser.GameObjects.Graphics;
  private routeAnimGraphics!: Phaser.GameObjects.Graphics;
  private cityLabels: Phaser.GameObjects.Container[] = [];
  private armyTokens: ArmyToken[] = [];
  private clouds: CloudItem[] = [];
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private treeGraphics!: Phaser.GameObjects.Graphics;
  private dustEmitterTimer = 0;

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private lastCamSeq = -1;
  private lastStateRef: CampaignState | null = null;
  private lastSelectedTerritory: string | null = null;
  private lastSelectedArmy: string | null = null;
  private lastHoveredTerritory: string | null = null;
  private lastMoveLogTimestamp = 0;
  private animTime = 0;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super('StrategicMapScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#163A54');
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.mapLayer = this.add.container(0, 0);

    this.drawOceanBase();
    this.seaAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.seaAnimGraphics);

    this.drawDecorativeIslands();

    this.dynamicGraphics = this.add.graphics();
    this.mapLayer.add(this.dynamicGraphics);

    this.drawStaticGeography();

    this.treeGraphics = this.add.graphics();
    this.mapLayer.add(this.treeGraphics);

    this.routeAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.routeAnimGraphics);

    this.fogGraphics = this.add.graphics();
    this.mapLayer.add(this.fogGraphics);

    // Nuvens suaves em camada atmosférica
    for (let i = 0; i < 6; i++) {
      const img = this.add.image(
        (i * 460) % WORLD_WIDTH,
        180 + (i * 210) % (WORLD_HEIGHT - 300),
        'cloud_shadow',
      );
      img.setScale(1.8 + (i % 3) * 0.65);
      img.setAlpha(0.5);
      this.mapLayer.add(img);
      this.clouds.push({ sprite: img, speed: 12 + (i % 4) * 5 });
    }

    this.centerOnRome(true);
    this.setupInputs();
    this.rebuildDynamicMap();
  }

  private drawOceanBase(): void {
    const g = this.add.graphics();
    // Mar Mediterrâneo com batimetria suave
    g.fillGradientStyle(0x163d5a, 0x1b4b6d, 0x0f2a3f, 0x14364f, 1);
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Brilho claro central no mar
    g.fillStyle(0x286187, 0.28);
    g.fillEllipse(1120, 860, 1280, 650);
    g.fillStyle(0x3a7ca5, 0.14);
    g.fillEllipse(1040, 840, 760, 380);

    // Linhas náuticas / rosa dos ventos cartográfica
    g.lineStyle(1, 0xd8b44b, 0.12);
    for (let x = 200; x < WORLD_WIDTH; x += 260) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, WORLD_HEIGHT);
      g.strokePath();
    }
    for (let y = 180; y < WORLD_HEIGHT; y += 220) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(WORLD_WIDTH, y);
      g.strokePath();
    }

    // Rosa dos ventos no canto sudoeste do mar
    const cx = 340;
    const cy = 1140;
    g.lineStyle(1.5, 0xd8b44b, 0.42);
    g.strokeCircle(cx, cy, 58);
    g.strokeCircle(cx, cy, 48);
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 74 : 44;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      g.strokePath();
    }
    const labelN = this.add
      .text(cx, cy - 88, 'N', {
        fontFamily: 'Cinzel, Georgia, serif',
        fontSize: '18px',
        color: '#E7C96E',
      })
      .setOrigin(0.5);
    this.mapLayer.add(g);
    this.mapLayer.add(labelN);
  }

  private drawDecorativeIslands(): void {
    const g = this.add.graphics();
    for (const poly of DECORATIVE_ISLANDS) {
      // Sombra costeira 2.5D
      g.fillStyle(0x0b1f2e, 0.45);
      g.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x + 8, p.y + 10) : g.lineTo(p.x + 8, p.y + 10)));
      g.closePath();
      g.fillPath();

      // Ilha em pergaminho oliva
      g.fillStyle(0x9b8e68, 0.9);
      g.lineStyle(2, 0x5c4c30, 0.8);
      g.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
    this.mapLayer.add(g);
  }

  private drawStaticGeography(): void {
    const g = this.add.graphics();

    // Rios principais
    for (const river of RIVERS_DATA) {
      g.lineStyle(9, 0x1b4664, 0.55);
      g.beginPath();
      river.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();

      g.lineStyle(4, 0x4b93bf, 0.9);
      g.beginPath();
      river.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();
    }

    // Estradas romanas terrestres e conexões marítimas base
    for (const route of TRADE_ROUTES) {
      const a = TERRITORY_BY_ID[route.from];
      const b = TERRITORY_BY_ID[route.to];
      if (!a || !b) continue;
      const p1 = route.type === 'sea' && a.portPos ? a.portPos : a.cityPos;
      const p2 = route.type === 'sea' && b.portPos ? b.portPos : b.cityPos;

      if (route.type === 'land') {
        g.lineStyle(6, 0x473520, 0.45);
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.strokePath();

        g.lineStyle(2.5, 0xd8c392, 0.85);
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.strokePath();
      } else {
        g.lineStyle(2, 0xd8b44b, 0.35);
        const segs = 14;
        for (let i = 0; i < segs; i += 2) {
          const t1 = i / segs;
          const t2 = (i + 1) / segs;
          g.beginPath();
          g.moveTo(Phaser.Math.Linear(p1.x, p2.x, t1), Phaser.Math.Linear(p1.y, p2.y, t1));
          g.lineTo(Phaser.Math.Linear(p1.x, p2.x, t2), Phaser.Math.Linear(p1.y, p2.y, t2));
          g.strokePath();
        }
      }
    }

    // Montanhas 2.5D sombreadas
    for (const def of TERRITORY_DEFS) {
      for (const m of def.mountains) {
        const s = 22 * m.scale;
        // Sombra direita
        g.fillStyle(0x4b3b2c, 0.85);
        g.fillTriangle(m.x, m.y - s, m.x + s * 0.95, m.y + s * 0.55, m.x, m.y + s * 0.55);
        // Face iluminada esquerda
        g.fillStyle(0x9a8974, 0.95);
        g.fillTriangle(m.x, m.y - s, m.x - s * 0.95, m.y + s * 0.55, m.x, m.y + s * 0.55);
        // Cume claro
        g.fillStyle(0xebe3d5, 0.72);
        g.fillTriangle(m.x, m.y - s, m.x - s * 0.32, m.y - s * 0.4, m.x + s * 0.2, m.y - s * 0.4);
      }
    }

    this.mapLayer.add(g);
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
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.pendingWarConfirmation !== null) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.pendingWarConfirmation !== null) {
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
        return;
      }

      if (this.isDragging) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 6) this.dragMoved = true;
        const cam = this.cameras.main;
        cam.scrollX -= dx / cam.zoom;
        cam.scrollY -= dy / cam.zoom;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        return;
      }

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const hitId = this.findTerritoryAt(worldPt.x, worldPt.y);
      if (hitId !== store.hoveredTerritoryId) {
        store.setHoveredTerritory(hitId, pointer.x, pointer.y);
      } else if (hitId) {
        store.setHoveredTerritory(hitId, pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      if (wasDrag) return;

      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.pendingWarConfirmation !== null || !store.campaign) return;

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const hitId = this.findTerritoryAt(worldPt.x, worldPt.y);
      if (!hitId) return;

      // Botão direito tenta mover o exército selecionado
      if (pointer.rightButtonDown() && store.selectedArmyId) {
        const army = store.campaign.armies[store.selectedArmyId];
        if (army && army.factionId === 'rome') {
          const dests = getReachableDestinations(store.campaign, army);
          const match = dests.find((d) => d.territoryId === hitId);
          if (match) {
            store.requestArmyMove(army.id, hitId);
            return;
          }
        }
      }

      store.selectTerritory(hitId);
    });

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _gos: unknown[], _dx: number, dy: number) => {
        const store = useGameStore.getState();
        if (store.activeModal !== 'none' || store.pendingWarConfirmation !== null) return;
        const cam = this.cameras.main;
        const factor = dy > 0 ? 0.9 : 1.1;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, 0.55, 1.95));
      },
    );
  }

  private findTerritoryAt(x: number, y: number): string | null {
    for (const def of TERRITORY_DEFS) {
      if (this.pointInPolygon(x, y, def.polygon)) return def.id;
    }
    return null;
  }

  private pointInPolygon(x: number, y: number, poly: Array<{ x: number; y: number }>): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private centerOnRome(instant = false): void {
    const cam = this.cameras.main;
    const fitZoom = Math.min(this.scale.width / 2350, this.scale.height / 1450) * 1.02;
    const targetZoom = Phaser.Math.Clamp(fitZoom, 0.72, 1.05);
    if (instant) {
      cam.setZoom(targetZoom);
      cam.centerOn(960, 745);
    } else {
      cam.pan(1180, 735, 450, 'Sine.easeInOut');
    }
  }

  private rebuildDynamicMap(): void {
    const { campaign, selectedTerritoryId, selectedArmyId, hoveredTerritoryId } = useGameStore.getState();
    if (!campaign) return;

    this.dynamicGraphics.clear();
    this.fogGraphics.clear();

    for (const lbl of this.cityLabels) lbl.destroy();
    this.cityLabels = [];
    for (const tok of this.armyTokens) tok.container.destroy();
    this.armyTokens = [];

    const visibility = computeVisibilityMap(campaign, 'rome');
    const selectedArmy = selectedArmyId ? campaign.armies[selectedArmyId] : null;
    const reachableIds = new Set(
      selectedArmy && selectedArmy.factionId === 'rome'
        ? getReachableDestinations(campaign, selectedArmy).map((d) => d.territoryId)
        : [],
    );

    // Territórios políticos e chanfro 2.5D
    for (const def of TERRITORY_DEFS) {
      const state = campaign.territories[def.id];
      const faction = FACTION_BY_ID[state.ownerId];
      const isSelected = selectedTerritoryId === def.id;
      const isHovered = hoveredTerritoryId === def.id;
      const isReachable = reachableIds.has(def.id);

      // Sombra costeira 2.5D abaixo do território
      this.dynamicGraphics.fillStyle(0x0b1c29, 0.52);
      this.dynamicGraphics.beginPath();
      def.polygon.forEach((p, idx) =>
        idx === 0
          ? this.dynamicGraphics.moveTo(p.x + 12, p.y + 15)
          : this.dynamicGraphics.lineTo(p.x + 12, p.y + 15),
      );
      this.dynamicGraphics.closePath();
      this.dynamicGraphics.fillPath();

      // Base de terreno em pergaminho oliva + tinta política
      const baseColor = def.terrain === 'floresta' ? 0x627345 : def.terrain === 'colina' ? 0x9b8e64 : 0xb3a172;
      this.dynamicGraphics.fillStyle(baseColor, 1);
      this.dynamicGraphics.beginPath();
      def.polygon.forEach((p, idx) =>
        idx === 0 ? this.dynamicGraphics.moveTo(p.x, p.y) : this.dynamicGraphics.lineTo(p.x, p.y),
      );
      this.dynamicGraphics.closePath();
      this.dynamicGraphics.fillPath();

      // Sobreposição política semitransparente
      const tint = hexToNum(faction.color);
      this.dynamicGraphics.fillStyle(tint, isSelected ? 0.5 : isHovered ? 0.42 : 0.34);
      this.dynamicGraphics.beginPath();
      def.polygon.forEach((p, idx) =>
        idx === 0 ? this.dynamicGraphics.moveTo(p.x, p.y) : this.dynamicGraphics.lineTo(p.x, p.y),
      );
      this.dynamicGraphics.closePath();
      this.dynamicGraphics.fillPath();

      // Borda política dinâmica
      this.dynamicGraphics.lineStyle(
        isSelected ? 5 : isReachable ? 3.5 : 2.6,
        isSelected ? 0xe7c96e : isReachable ? 0xffd56a : hexToNum(faction.secondaryColor),
        isSelected ? 1 : 0.85,
      );
      this.dynamicGraphics.beginPath();
      def.polygon.forEach((p, idx) =>
        idx === 0 ? this.dynamicGraphics.moveTo(p.x, p.y) : this.dynamicGraphics.lineTo(p.x, p.y),
      );
      this.dynamicGraphics.closePath();
      this.dynamicGraphics.strokePath();

      // Névoa de guerra suave sobre territórios não adjacentes
      if (visibility[def.id] === 'shrouded') {
        this.fogGraphics.fillStyle(0x28211a, 0.38);
        this.fogGraphics.beginPath();
        def.polygon.forEach((p, idx) =>
          idx === 0 ? this.fogGraphics.moveTo(p.x, p.y) : this.fogGraphics.lineTo(p.x, p.y),
        );
        this.fogGraphics.closePath();
        this.fogGraphics.fillPath();
      }

      // Cidade em 2.5D refletindo edifícios
      const city = this.add.container(def.cityPos.x, def.cityPos.y);
      const cityG = this.add.graphics();
      const hasWalls = state.buildings.includes('muralhas');
      cityG.fillStyle(0x1f1710, 0.45);
      cityG.fillEllipse(0, 6, hasWalls ? 42 : 30, 18);

      if (hasWalls) {
        cityG.fillStyle(0xc8b99a, 1);
        cityG.lineStyle(1.5, 0x4b3b2c, 1);
        cityG.fillCircle(0, 0, 17);
        cityG.strokeCircle(0, 0, 17);
      }

      // Edifícios centrais (fórum/templo/mármore)
      cityG.fillStyle(hexToNum(faction.color), 1);
      cityG.lineStyle(1.5, 0xe7c96e, 0.95);
      cityG.fillRect(-10, -8, 20, 13);
      cityG.strokeRect(-10, -8, 20, 13);
      cityG.fillStyle(0xf5eedb, 1);
      cityG.fillTriangle(-12, -8, 0, -18, 12, -8);

      if (state.buildings.includes('anfiteatros')) {
        cityG.lineStyle(1.5, 0xe7c96e, 0.9);
        cityG.strokeEllipse(16, -2, 12, 8);
      }

      const nameBg = this.add.graphics();
      const nameText = this.add
        .text(0, 24, def.name.toUpperCase(), {
          fontFamily: 'Cinzel, Georgia, serif',
          fontSize: def.isRome ? '15px' : '13px',
          fontStyle: 'bold',
          color: '#F7F2E7',
          stroke: '#16100B',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const tw = nameText.width + 14;
      nameBg.fillStyle(0x1b150f, 0.78);
      nameBg.lineStyle(1, hexToNum(faction.secondaryColor), 0.7);
      nameBg.fillRoundedRect(-tw / 2, 14, tw, 20, 3);
      nameBg.strokeRoundedRect(-tw / 2, 14, tw, 20, 3);

      city.add([cityG, nameBg, nameText]);
      this.mapLayer.add(city);
      this.cityLabels.push(city);

      // Marcador de porto se costeiro
      if (def.portPos) {
        const pg = this.add.graphics();
        pg.fillStyle(0x102b40, 0.85);
        pg.lineStyle(1.5, 0xd8b44b, 0.9);
        pg.fillCircle(def.portPos.x, def.portPos.y, 7);
        pg.strokeCircle(def.portPos.x, def.portPos.y, 7);
        this.mapLayer.add(pg);
        const pc = this.add.container(0, 0, [pg]);
        this.cityLabels.push(pc);
      }
    }

    // Marcadores de exércitos com bandeiras animadas
    const armyGrouped: Record<string, number> = {};
    for (const army of Object.values(campaign.armies)) {
      const def = TERRITORY_BY_ID[army.territoryId];
      if (!def) continue;
      if (army.factionId !== 'rome' && visibility[army.territoryId] === 'shrouded') continue;

      const idx = armyGrouped[army.territoryId] ?? 0;
      armyGrouped[army.territoryId] = idx + 1;
      const offsetX = -46 + idx * 54;
      const offsetY = -36;
      const ax = def.cityPos.x + offsetX;
      const ay = def.cityPos.y + offsetY;
      const faction = FACTION_BY_ID[army.factionId];
      const isSelectedArmy = selectedArmyId === army.id;

      const c = this.add.container(ax, ay);
      const tokenG = this.add.graphics();
      // Sombra no solo
      tokenG.fillStyle(0x000000, 0.4);
      tokenG.fillEllipse(0, 18, 30, 10);
      if (isSelectedArmy) {
        tokenG.lineStyle(2.5, 0xf2d06b, 1);
        tokenG.strokeEllipse(0, 14, 38, 16);
      }

      // Escudo da legião
      tokenG.fillStyle(hexToNum(faction.color), 1);
      tokenG.lineStyle(2, hexToNum(faction.secondaryColor), 1);
      tokenG.fillRoundedRect(-11, -10, 22, 26, 4);
      tokenG.strokeRoundedRect(-11, -10, 22, 26, 4);
      tokenG.fillStyle(0xe7c96e, 0.95);
      tokenG.fillCircle(0, 3, 4);

      // Mastro da águia / vexillum
      tokenG.lineStyle(2.2, 0xd8b44b, 1);
      tokenG.beginPath();
      tokenG.moveTo(-13, 18);
      tokenG.lineTo(-13, -32);
      tokenG.strokePath();

      const banner = this.add.graphics();
      const soldiers = getArmyTotalSoldiers(army);
      const countText = this.add
        .text(0, 26, `${soldiers}`, {
          fontFamily: 'EB Garamond, Georgia, serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#FFF6DE',
          stroke: '#140E09',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      c.add([tokenG, banner, countText]);
      this.mapLayer.add(c);
      this.armyTokens.push({ container: c, banner, baseX: ax, baseY: ay, armyId: army.id });
    }

    this.lastStateRef = campaign;
    this.lastSelectedTerritory = selectedTerritoryId;
    this.lastSelectedArmy = selectedArmyId;
    this.lastHoveredTerritory = hoveredTerritoryId;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;

    const store = useGameStore.getState();

    // Comandos de câmera da UI
    if (store.cameraCommand && store.cameraCommand.seq !== this.lastCamSeq) {
      this.lastCamSeq = store.cameraCommand.seq;
      const cam = this.cameras.main;
      if (store.cameraCommand.type === 'zoom_in') {
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * 1.18, 0.55, 1.95));
      } else if (store.cameraCommand.type === 'zoom_out') {
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * 0.85, 0.55, 1.95));
      } else if (store.cameraCommand.type === 'center_rome') {
        this.centerOnRome(false);
      } else if (store.cameraCommand.type === 'focus_territory' && store.cameraCommand.territoryId) {
        const def = TERRITORY_BY_ID[store.cameraCommand.territoryId];
        if (def) cam.pan(def.cityPos.x, def.cityPos.y, 400, 'Sine.easeInOut');
      }
    }

    // Movimento de câmera via teclado quando não há modal aberto
    if (store.activeModal === 'none' && store.pendingWarConfirmation === null) {
      const cam = this.cameras.main;
      const speed = 520 / cam.zoom;
      if (this.cursors?.left.isDown || this.wasd?.A.isDown) cam.scrollX -= speed * dt;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown) cam.scrollX += speed * dt;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) cam.scrollY -= speed * dt;
      if (this.cursors?.down.isDown || this.wasd?.S.isDown) cam.scrollY += speed * dt;
    }

    // Rastro animado de poeira para deslocamentos militares recentes
    if (store.campaign && store.campaign.armyMoveLog.length > 0 && store.settings.atmosphereEnabled) {
      const latest = store.campaign.armyMoveLog[store.campaign.armyMoveLog.length - 1];
      if (latest.timestamp > this.lastMoveLogTimestamp) {
        this.lastMoveLogTimestamp = latest.timestamp;
        const fromDef = TERRITORY_BY_ID[latest.from];
        const toDef = TERRITORY_BY_ID[latest.to];
        if (fromDef && toDef) {
          for (let i = 0; i <= 5; i++) {
            const t = i / 5;
            const px = Phaser.Math.Linear(fromDef.cityPos.x, toDef.cityPos.x, t);
            const py = Phaser.Math.Linear(fromDef.cityPos.y, toDef.cityPos.y, t);
            const dust = this.add.image(px, py, 'dust_particle');
            dust.setScale(0.75);
            dust.setAlpha(0);
            this.mapLayer.add(dust);
            this.tweens.add({
              targets: dust,
              alpha: 0.72,
              scale: 1.55,
              duration: 280,
              delay: i * 95,
              yoyo: true,
              hold: 120,
              onComplete: () => dust.destroy(),
            });
          }
        }
      }
    }

    // Reconstruir apenas quando o estado ou seleção mudar
    if (
      store.campaign !== this.lastStateRef ||
      store.selectedTerritoryId !== this.lastSelectedTerritory ||
      store.selectedArmyId !== this.lastSelectedArmy ||
      store.hoveredTerritoryId !== this.lastHoveredTerritory
    ) {
      this.rebuildDynamicMap();
    }

    // Ondas suaves no mar Mediterrâneo
    this.seaAnimGraphics.clear();
    this.seaAnimGraphics.lineStyle(1.6, 0x8cc6e6, 0.2);
    for (let i = 0; i < 18; i++) {
      const wx = 320 + ((i * 155 + this.animTime * 18) % 1720);
      const wy = 660 + ((i * 97) % 610);
      const sway = Math.sin(this.animTime * 1.4 + i) * 6;
      this.seaAnimGraphics.beginPath();
      this.seaAnimGraphics.moveTo(wx - 22, wy + sway);
      this.seaAnimGraphics.lineTo(wx + 22, wy + sway);
      this.seaAnimGraphics.strokePath();
    }

    // Vegetação animada com brisa mediterrânea
    this.treeGraphics.clear();
    const sway = Math.sin(this.animTime * 1.8) * 2.2;
    for (const def of TERRITORY_DEFS) {
      for (const f of def.forests) {
        this.treeGraphics.fillStyle(0x2d401e, 0.9);
        this.treeGraphics.fillCircle(f.x - 6, f.y + 4, 8);
        this.treeGraphics.fillStyle(0x3f5b28, 0.95);
        this.treeGraphics.fillCircle(f.x + sway, f.y, 9.5);
        this.treeGraphics.fillStyle(0x557536, 0.8);
        this.treeGraphics.fillCircle(f.x + 6 + sway * 0.8, f.y + 5, 7.5);
      }
    }

    // Rotas comerciais animadas (pontos dourados fluindo entre províncias)
    this.routeAnimGraphics.clear();
    for (const route of TRADE_ROUTES) {
      const a = TERRITORY_BY_ID[route.from];
      const b = TERRITORY_BY_ID[route.to];
      if (!a || !b) continue;
      const p1 = route.type === 'sea' && a.portPos ? a.portPos : a.cityPos;
      const p2 = route.type === 'sea' && b.portPos ? b.portPos : b.cityPos;
      const prog = (this.animTime * 0.16 + route.from.length * 0.2) % 1;
      const px = Phaser.Math.Linear(p1.x, p2.x, prog);
      const py = Phaser.Math.Linear(p1.y, p2.y, prog);
      this.routeAnimGraphics.fillStyle(0xf2d06b, 0.72);
      this.routeAnimGraphics.fillCircle(px, py, 3.2);
    }

    // Bandeiras animadas e poeira sutil dos exércitos
    this.dustEmitterTimer += dt;
    const spawnDust = store.settings.atmosphereEnabled && this.dustEmitterTimer > 0.45;
    if (spawnDust) this.dustEmitterTimer = 0;

    for (const tok of this.armyTokens) {
      const army = store.campaign?.armies[tok.armyId];
      const faction = army ? FACTION_BY_ID[army.factionId] : FACTION_BY_ID.rome;
      const wave = Math.sin(this.animTime * 4.5 + tok.baseX) * 3.5;

      tok.banner.clear();
      tok.banner.fillStyle(hexToNum(faction.color), 1);
      tok.banner.lineStyle(1, hexToNum(faction.secondaryColor), 0.9);
      tok.banner.beginPath();
      tok.banner.moveTo(-12, -31);
      tok.banner.lineTo(10, -29 + wave);
      tok.banner.lineTo(5, -22 + wave * 0.6);
      tok.banner.lineTo(10, -16 + wave);
      tok.banner.lineTo(-12, -16);
      tok.banner.closePath();
      tok.banner.fillPath();
      tok.banner.strokePath();

      if (spawnDust) {
        const dust = this.add.image(tok.baseX + (Math.random() - 0.5) * 14, tok.baseY + 14, 'dust_particle');
        dust.setScale(0.65);
        dust.setAlpha(0.35);
        this.mapLayer.add(dust);
        this.tweens.add({
          targets: dust,
          y: dust.y - 12,
          alpha: 0,
          scale: 1.4,
          duration: 750,
          onComplete: () => dust.destroy(),
        });
      }
    }

    // Nuvens em movimento suave
    for (const cloud of this.clouds) {
      cloud.sprite.setVisible(store.settings.atmosphereEnabled);
      if (!store.settings.atmosphereEnabled) continue;
      cloud.sprite.x += cloud.speed * dt;
      if (cloud.sprite.x > WORLD_WIDTH + 220) {
        cloud.sprite.x = -220;
      }
    }
  }
}

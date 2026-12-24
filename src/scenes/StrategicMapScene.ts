import Phaser from 'phaser';
import {
  FACTION_BY_ID,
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
import {
  ensureMapDioramaTexture,
  getOrganicTerritoryPolygons,
  MAP_DIORAMA_KEY,
} from './art/mapDioramaBuilder';
import type { CampaignState, Vec2 } from '@/core/types';

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

interface CloudPair {
  shadow: Phaser.GameObjects.Image;
  cloud: Phaser.GameObjects.Image;
  speed: number;
}

interface ShipAnim {
  sprite: Phaser.GameObjects.Image;
  p1: Vec2;
  cp: Vec2;
  p2: Vec2;
  speed: number;
  phase: number;
}

interface TreeItem {
  sprite: Phaser.GameObjects.Image;
  phase: number;
}

interface ArmyToken {
  container: Phaser.GameObjects.Container;
  banner: Phaser.GameObjects.Graphics;
  baseX: number;
  baseY: number;
  armyId: string;
}

function evalQuadBezier(p0: Vec2, cp: Vec2, p1: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y,
  };
}

export class StrategicMapScene extends Phaser.Scene {
  private mapLayer!: Phaser.GameObjects.Container;
  private seaAnimGraphics!: Phaser.GameObjects.Graphics;
  private dynamicGraphics!: Phaser.GameObjects.Graphics;
  private routeAnimGraphics!: Phaser.GameObjects.Graphics;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private sunOverlay!: Phaser.GameObjects.Graphics;

  private organicPolys: Record<string, Vec2[]> = {};
  private cityObjects: Phaser.GameObjects.Container[] = [];
  private armyTokens: ArmyToken[] = [];
  private trees: TreeItem[] = [];
  private ships: ShipAnim[] = [];
  private clouds: CloudPair[] = [];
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
  private resizeHandler = () => {
    this.updateSunOverlay();
    this.centerOnRome(true);
  };

  constructor() {
    super('StrategicMapScene');
  }

  create(): void {
    this.cityObjects = [];
    this.armyTokens = [];
    this.trees = [];
    this.ships = [];
    this.clouds = [];
    this.isDragging = false;

    this.organicPolys = getOrganicTerritoryPolygons();
    ensureMapDioramaTexture(this);

    this.cameras.main.setBackgroundColor('#0E283D');
    this.cameras.main.setBounds(-260, -160, WORLD_WIDTH + 520, WORLD_HEIGHT + 300);

    this.mapLayer = this.add.container(0, 0);

    // 1. Mar pintado estendido além das bordas (zero faixas lisas em Ultrawide 3440x1440)
    if (this.textures.exists('tex_ocean_mediterranean')) {
      const seaBg = this.add.image(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, 'tex_ocean_mediterranean');
      seaBg.setDisplaySize(WORLD_WIDTH + 1800, WORLD_HEIGHT + 900);
      this.mapLayer.add(seaBg);
    }

    // 2. Base completa da maquete do Mediterrâneo (1 único draw call)
    const diorama = this.add.image(0, 0, MAP_DIORAMA_KEY).setOrigin(0, 0);
    this.mapLayer.add(diorama);

    // 2. Reflexos suaves, ondas e esteiras náuticas
    this.seaAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.seaAnimGraphics);

    // 3. Esmalte político translúcido, fronteiras e alcance militar
    this.dynamicGraphics = this.add.graphics();
    this.mapLayer.add(this.dynamicGraphics);

    // 4. Bosques mediterrâneos animados (criados 1 vez)
    this.createForestSprites();

    // 5. Embarcações navegando nas rotas marítimas
    this.createShipSprites();

    // 6. Rotas comerciais douradas em movimento
    this.routeAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.routeAnimGraphics);

    // 7. Névoa de guerra suave em tom sépia
    this.fogGraphics = this.add.graphics();
    this.mapLayer.add(this.fogGraphics);

    // 8. Nuvens volumétricas em 2 camadas (sombra paralaxe + nuvem luminosa)
    for (let i = 0; i < 6; i++) {
      const startX = (i * 440) % WORLD_WIDTH;
      const startY = 170 + ((i * 225) % (WORLD_HEIGHT - 320));
      const scale = 1.45 + (i % 3) * 0.48;
      const shadow = this.add.image(startX + 42, startY + 34, 'cloud_shadow_soft');
      shadow.setScale(scale);
      shadow.setAlpha(0.55);
      const cloud = this.add.image(startX, startY, 'cloud_volumetric');
      cloud.setScale(scale);
      cloud.setAlpha(0.45);
      this.mapLayer.add([shadow, cloud]);
      this.clouds.push({ shadow, cloud, speed: 12 + (i % 4) * 4.5 });
    }

    // Iluminação solar quente mediterrânea fixa na câmera
    this.sunOverlay = this.add.graphics().setScrollFactor(0).setDepth(50);
    this.updateSunOverlay();

    this.centerOnRome(true);
    this.setupInputs();
    this.rebuildDynamicMap();

    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resizeHandler);
    });
  }

  private updateSunOverlay(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.sunOverlay.clear();
    // Sutil vinheta quente cinematográfica nas bordas
    this.sunOverlay.fillStyle(0xffe6b3, 0.04);
    this.sunOverlay.fillCircle(w * 0.14, h * 0.08, Math.max(w, h) * 0.52);
  }

  private createForestSprites(): void {
    for (const def of TERRITORY_DEFS) {
      const texKey =
        def.id === 'germania' || def.id === 'galia' || def.id === 'cisalpina'
          ? 'tree_pine_cluster'
          : def.id === 'roma' || def.id === 'campania'
            ? 'tree_cypress_cluster'
            : 'tree_olive_cluster';

      def.forests.forEach((f, idx) => {
        const sprite = this.add.image(f.x, f.y, texKey);
        sprite.setOrigin(0.5, 0.72);
        sprite.setScale(0.76 + (idx % 3) * 0.12);
        this.mapLayer.add(sprite);
        this.trees.push({ sprite, phase: f.x * 0.02 + f.y * 0.01 });
      });
    }
  }

  private createShipSprites(): void {
    const seaRoutes = TRADE_ROUTES.filter((r) => r.type === 'sea');
    seaRoutes.forEach((route, idx) => {
      const a = TERRITORY_BY_ID[route.from];
      const b = TERRITORY_BY_ID[route.to];
      if (!a?.portPos || !b?.portPos) return;
      const p1 = a.portPos;
      const p2 = b.portPos;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const cp = {
        x: mx - (p2.y - p1.y) * 0.14,
        y: my + (p2.x - p1.x) * 0.14,
      };
      const key = idx % 2 === 0 ? 'ship_carthage' : 'ship_roman';
      const sprite = this.add.image(p1.x, p1.y, key);
      sprite.setScale(0.56);
      this.mapLayer.add(sprite);
      this.ships.push({
        sprite,
        p1,
        cp,
        p2,
        speed: 0.08 + (idx % 3) * 0.015,
        phase: idx * 0.27,
      });
    });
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
      if (hitId !== store.hoveredTerritoryId || hitId) {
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
      const poly = this.organicPolys[def.id] ?? def.polygon;
      if (this.pointInPolygon(x, y, poly)) return def.id;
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
    const vw = this.scale.width;
    const vh = this.scale.height;
    const usableH = Math.max(420, vh - 64);
    const fitZoom = Math.min(vw / 2150, usableH / 1420) * 0.94;
    const targetZoom = Phaser.Math.Clamp(fitZoom, 0.58, 1.02);
    // Deslocar levemente para cima (-Y) para que Germânia nunca fique oculta sob a TopCommandBar
    const focusX = vw >= 2800 ? 1050 : vw <= 1366 ? 980 : 960;
    const focusY = 720 - 44 / targetZoom;
    if (instant) {
      cam.setZoom(targetZoom);
      cam.centerOn(focusX, focusY);
    } else {
      cam.setZoom(targetZoom);
      cam.pan(1080, 720 - 38 / targetZoom, 450, 'Sine.easeInOut');
    }
  }

  private strokePoly(g: Phaser.GameObjects.Graphics, poly: Vec2[]): void {
    if (poly.length === 0) return;
    g.beginPath();
    poly.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
  }

  private rebuildDynamicMap(): void {
    const { campaign, selectedTerritoryId, selectedArmyId, hoveredTerritoryId } = useGameStore.getState();
    if (!campaign) return;

    this.dynamicGraphics.clear();
    this.fogGraphics.clear();

    for (const obj of this.cityObjects) obj.destroy();
    this.cityObjects = [];
    for (const tok of this.armyTokens) tok.container.destroy();
    this.armyTokens = [];

    const visibility = computeVisibilityMap(campaign, 'rome');
    const selectedArmy = selectedArmyId ? campaign.armies[selectedArmyId] : null;
    const reachableIds = new Set(
      selectedArmy && selectedArmy.factionId === 'rome'
        ? getReachableDestinations(campaign, selectedArmy).map((d) => d.territoryId)
        : [],
    );

    // Camada política translúcida (esmalte cartográfico deixando o relevo pintado respirar)
    for (const def of TERRITORY_DEFS) {
      const poly = this.organicPolys[def.id] ?? def.polygon;
      const state = campaign.territories[def.id];
      const faction = FACTION_BY_ID[state.ownerId];
      const isSelected = selectedTerritoryId === def.id;
      const isHovered = hoveredTerritoryId === def.id;
      const isReachable = reachableIds.has(def.id);

      const tint = hexToNum(faction.color);
      this.dynamicGraphics.fillStyle(tint, isSelected ? 0.24 : isHovered ? 0.20 : 0.14);
      this.strokePoly(this.dynamicGraphics, poly);
      this.dynamicGraphics.fillPath();

      // Faixa interior suave de identidade política
      this.dynamicGraphics.lineStyle(
        isSelected ? 10 : 6,
        tint,
        isSelected ? 0.36 : 0.22,
      );
      this.strokePoly(this.dynamicGraphics, poly);
      this.dynamicGraphics.strokePath();

      // Contorno nítido de fronteira
      this.dynamicGraphics.lineStyle(
        isSelected ? 3.8 : isReachable ? 3.2 : 2.1,
        isSelected ? 0xf2d06b : isReachable ? 0xffd66b : hexToNum(faction.secondaryColor),
        isSelected ? 0.98 : isReachable ? 0.92 : 0.72,
      );
      this.strokePoly(this.dynamicGraphics, poly);
      this.dynamicGraphics.strokePath();

      // Névoa de guerra suave em tom sépia
      if (visibility[def.id] === 'shrouded') {
        this.fogGraphics.fillStyle(0x261d14, 0.34);
        this.strokePoly(this.fogGraphics, poly);
        this.fogGraphics.fillPath();
      }

      // Cidade em miniatura arquitetônica 2.5D refletindo facção e obras
      const city = this.add.container(def.cityPos.x, def.cityPos.y);
      const cityTex = def.isRome
        ? 'city_rome'
        : state.ownerId === 'carthage'
          ? 'city_carthage'
          : state.ownerId === 'gaul'
            ? 'city_gaul'
            : 'city_roman';
      const citySprite = this.add.image(0, -4, cityTex);
      citySprite.setScale(def.isRome ? 0.86 : def.isCapital ? 0.72 : 0.62);
      city.add(citySprite);

      // Acréscimos dinâmicos visíveis conforme construções concluídas
      const addonG = this.add.graphics();
      if (state.buildings.includes('muralhas') && !def.isRome) {
        addonG.lineStyle(2.2, 0xd8c8a8, 0.9);
        addonG.strokeEllipse(0, 2, 54, 26);
      }
      if (state.buildings.includes('anfiteatros') && !def.isRome) {
        addonG.fillStyle(0xdfd1b4, 0.95);
        addonG.lineStyle(1, 0x5c462e, 0.9);
        addonG.fillEllipse(26, -8, 16, 10);
        addonG.strokeEllipse(26, -8, 16, 10);
      }
      if (state.buildings.includes('aquedutos')) {
        addonG.fillStyle(0xe5d8bd, 0.95);
        addonG.fillRect(-34, -12, 16, 5);
      }
      city.add(addonG);

      // Placa de nome refinada em madeira escura e ouro
      const nameText = this.add
        .text(0, def.isRome ? 31 : 25, def.name.toUpperCase(), {
          fontFamily: 'Cinzel, Georgia, serif',
          fontSize: def.isRome ? '14px' : '12px',
          fontStyle: 'bold',
          color: '#FAF3E3',
          stroke: '#140E09',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const tw = nameText.width + 16;
      const ty = nameText.y - 10;
      const nameBg = this.add.graphics();
      nameBg.fillStyle(0x18120c, 0.84);
      nameBg.lineStyle(1.2, isSelected ? 0xe7c96e : hexToNum(faction.secondaryColor), 0.85);
      nameBg.fillRoundedRect(-tw / 2, ty, tw, 20, 3);
      nameBg.strokeRoundedRect(-tw / 2, ty, tw, 20, 3);

      city.add([nameBg, nameText]);
      this.mapLayer.add(city);
      this.cityObjects.push(city);

      // Porto com molhe e farol aceso
      if (def.portPos) {
        const portSprite = this.add.image(def.portPos.x, def.portPos.y - 4, 'map_port');
        portSprite.setScale(0.62);
        const pc = this.add.container(0, 0, [portSprite]);
        this.mapLayer.add(pc);
        this.cityObjects.push(pc);
      }
    }

    // Marcadores de exércitos como miniaturas de legião em pedestal de bronze
    const armyGrouped: Record<string, number> = {};
    for (const army of Object.values(campaign.armies)) {
      const def = TERRITORY_BY_ID[army.territoryId];
      if (!def) continue;
      if (army.factionId !== 'rome' && visibility[army.territoryId] === 'shrouded') continue;

      const idx = armyGrouped[army.territoryId] ?? 0;
      armyGrouped[army.territoryId] = idx + 1;
      const offsetX = -52 + idx * 58;
      const offsetY = -28;
      const ax = def.cityPos.x + offsetX;
      const ay = def.cityPos.y + offsetY;
      const faction = FACTION_BY_ID[army.factionId];
      const isSelectedArmy = selectedArmyId === army.id;

      const c = this.add.container(ax, ay);
      const tokenG = this.add.graphics();

      // Sombra e pedestal de bronze
      tokenG.fillStyle(0x000000, 0.44);
      tokenG.fillEllipse(0, 19, 36, 12);
      if (isSelectedArmy) {
        tokenG.lineStyle(2.8, 0xf2d06b, 1);
        tokenG.strokeEllipse(0, 16, 44, 18);
      }
      tokenG.fillStyle(0x4b311b, 1);
      tokenG.lineStyle(1.5, 0xd8b44b, 0.95);
      tokenG.fillEllipse(0, 15, 32, 11);
      tokenG.strokeEllipse(0, 15, 32, 11);

      // Duas figuras estilizadas de legionários/guerreiros no pedestal
      for (const sx of [-6, 6]) {
        tokenG.fillStyle(hexToNum(faction.color), 1);
        tokenG.fillRect(sx - 3, -2, 6, 14);
        tokenG.fillStyle(0xc8b282, 1);
        tokenG.fillCircle(sx, -5, 3.2);
      }

      // Escudo frontal com emblema dourado
      tokenG.fillStyle(hexToNum(faction.color), 1);
      tokenG.lineStyle(1.8, hexToNum(faction.secondaryColor), 1);
      tokenG.fillRoundedRect(-9, -8, 18, 22, 3);
      tokenG.strokeRoundedRect(-9, -8, 18, 22, 3);
      tokenG.fillStyle(0xe7c96e, 0.95);
      tokenG.fillCircle(0, 3, 3.2);

      // Mastro da águia / vexillum
      tokenG.lineStyle(2.2, 0xe2c05e, 1);
      tokenG.beginPath();
      tokenG.moveTo(-12, 16);
      tokenG.lineTo(-12, -34);
      tokenG.strokePath();
      tokenG.fillStyle(0xe7c96e, 1);
      tokenG.fillTriangle(-16, -34, -12, -39, -8, -34);

      const banner = this.add.graphics();
      const soldiers = getArmyTotalSoldiers(army);
      const pill = this.add.graphics();
      pill.fillStyle(0x16100a, 0.88);
      pill.lineStyle(1, hexToNum(faction.secondaryColor), 0.85);
      pill.fillRoundedRect(-20, 20, 40, 15, 3);
      pill.strokeRoundedRect(-20, 20, 40, 15, 3);

      const countText = this.add
        .text(0, 27.5, `${soldiers}`, {
          fontFamily: 'EB Garamond, Georgia, serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#FFF6DE',
        })
        .setOrigin(0.5);

      c.add([tokenG, banner, pill, countText]);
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

    // Movimento via teclado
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
            dust.setScale(0.65);
            dust.setAlpha(0);
            this.mapLayer.add(dust);
            this.tweens.add({
              targets: dust,
              alpha: 0.72,
              scale: 1.4,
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

    // Reconstruir camada dinâmica apenas quando estado ou seleção mudar
    if (
      store.campaign !== this.lastStateRef ||
      store.selectedTerritoryId !== this.lastSelectedTerritory ||
      store.selectedArmyId !== this.lastSelectedArmy ||
      store.hoveredTerritoryId !== this.lastHoveredTerritory
    ) {
      this.rebuildDynamicMap();
    }

    // Ondas solares sutis e esteira branca em V atrás das embarcações
    this.seaAnimGraphics.clear();
    this.seaAnimGraphics.lineStyle(1.4, 0xd8eef7, 0.16);
    for (let i = 0; i < 16; i++) {
      const wx = 300 + ((i * 165 + this.animTime * 15) % 1760);
      const wy = 650 + ((i * 103) % 610);
      const wave = Math.sin(this.animTime * 1.4 + i) * 4;
      this.seaAnimGraphics.beginPath();
      this.seaAnimGraphics.moveTo(wx - 18, wy + wave);
      this.seaAnimGraphics.lineTo(wx + 18, wy + wave);
      this.seaAnimGraphics.strokePath();
    }

    for (const ship of this.ships) {
      const cycle = (this.animTime * ship.speed + ship.phase) % 2;
      const forward = cycle < 1;
      const t = forward ? cycle : 2 - cycle;
      const pos = evalQuadBezier(ship.p1, ship.cp, ship.p2, t);
      const posPrev = evalQuadBezier(ship.p1, ship.cp, ship.p2, Math.max(0, Math.min(1, t + (forward ? -0.04 : 0.04))));
      ship.sprite.setPosition(pos.x, pos.y + Math.sin(this.animTime * 2.5 + ship.phase) * 1.8);
      ship.sprite.setFlipX(pos.x < posPrev.x);

      // Esteira em V na água
      const dx = pos.x - posPrev.x;
      const dy = pos.y - posPrev.y;
      const len = Math.max(0.01, Math.hypot(dx, dy));
      const nx = dx / len;
      const ny = dy / len;
      this.seaAnimGraphics.lineStyle(1.3, 0xf2f8fc, 0.34);
      this.seaAnimGraphics.beginPath();
      this.seaAnimGraphics.moveTo(pos.x - nx * 6, pos.y - ny * 6 + 6);
      this.seaAnimGraphics.lineTo(pos.x - nx * 24 - ny * 7, pos.y - ny * 24 + nx * 7 + 6);
      this.seaAnimGraphics.moveTo(pos.x - nx * 6, pos.y - ny * 6 + 6);
      this.seaAnimGraphics.lineTo(pos.x - nx * 24 + ny * 7, pos.y - ny * 24 - nx * 7 + 6);
      this.seaAnimGraphics.strokePath();
    }

    // Vegetação balançando suavemente ao vento mediterrâneo
    for (const tree of this.trees) {
      tree.sprite.rotation = Math.sin(this.animTime * 1.5 + tree.phase) * 0.03;
    }

    // Caravanas douradas nas rotas terrestres
    this.routeAnimGraphics.clear();
    for (const route of TRADE_ROUTES) {
      if (route.type !== 'land') continue;
      const a = TERRITORY_BY_ID[route.from];
      const b = TERRITORY_BY_ID[route.to];
      if (!a || !b) continue;
      const p1 = a.cityPos;
      const p2 = b.cityPos;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const cp = { x: mx - (p2.y - p1.y) * 0.08, y: my + (p2.x - p1.x) * 0.08 };
      const prog = (this.animTime * 0.14 + route.from.length * 0.18) % 1;
      const pt = evalQuadBezier(p1, cp, p2, prog);
      this.routeAnimGraphics.fillStyle(0xf5d678, 0.85);
      this.routeAnimGraphics.fillCircle(pt.x, pt.y, 3.0);
    }

    // Bandeiras animadas e poeira sutil dos exércitos
    this.dustEmitterTimer += dt;
    const spawnDust = store.settings.atmosphereEnabled && this.dustEmitterTimer > 0.5;
    if (spawnDust) this.dustEmitterTimer = 0;

    for (const tok of this.armyTokens) {
      const army = store.campaign?.armies[tok.armyId];
      const faction = army ? FACTION_BY_ID[army.factionId] : FACTION_BY_ID.rome;
      const wave = Math.sin(this.animTime * 4.5 + tok.baseX) * 3.4;

      tok.banner.clear();
      tok.banner.fillStyle(hexToNum(faction.color), 1);
      tok.banner.lineStyle(1, hexToNum(faction.secondaryColor), 0.92);
      tok.banner.beginPath();
      tok.banner.moveTo(-11, -33);
      tok.banner.lineTo(12, -31 + wave);
      tok.banner.lineTo(6, -24 + wave * 0.6);
      tok.banner.lineTo(12, -17 + wave);
      tok.banner.lineTo(-11, -17);
      tok.banner.closePath();
      tok.banner.fillPath();
      tok.banner.strokePath();

      if (spawnDust) {
        const dust = this.add.image(tok.baseX + (Math.random() - 0.5) * 14, tok.baseY + 14, 'dust_particle');
        dust.setScale(0.5);
        dust.setAlpha(0.32);
        this.mapLayer.add(dust);
        this.tweens.add({
          targets: dust,
          y: dust.y - 12,
          alpha: 0,
          scale: 1.15,
          duration: 750,
          onComplete: () => dust.destroy(),
        });
      }
    }

    // Nuvens volumétricas em movimento com sombra paralaxe
    const atmos = store.settings.atmosphereEnabled;
    for (const c of this.clouds) {
      c.cloud.setVisible(atmos);
      c.shadow.setVisible(atmos);
      if (!atmos) continue;
      c.cloud.x += c.speed * dt;
      c.shadow.x = c.cloud.x + 42;
      if (c.cloud.x > WORLD_WIDTH + 320) {
        c.cloud.x = -320;
        c.shadow.x = c.cloud.x + 42;
      }
    }
  }
}

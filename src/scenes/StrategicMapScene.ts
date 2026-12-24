import Phaser from 'phaser';
import {
  FACTION_BY_ID,
  SEA_WAVE_POINTS,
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
  getTerritoryPolygons,
  MAP_DIORAMA_KEY,
} from './art/mapDioramaBuilder';
import type { CampaignState, FactionId, Vec2 } from '@/core/types';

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
  points: Vec2[];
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

function evalPolyline(pts: Vec2[], tRaw: number): Vec2 {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  const t = Math.max(0, Math.min(1, tRaw));
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(l);
    total += l;
  }
  if (total <= 0.001) return pts[0];
  let target = t * total;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (target <= l || i === segLens.length - 1) {
      const f = l > 0.001 ? target / l : 0;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
      };
    }
    target -= l;
  }
  return pts[pts.length - 1];
}

const CITY_SPRITE_BY_OWNER: Record<FactionId, string> = {
  rome: 'city_roman',
  carthage: 'city_carthage',
  gaul: 'city_gaul',
  macedon: 'city_macedon',
  egypt: 'city_egypt',
  seleucid: 'city_seleucid',
};

const SHIP_SPRITE_BY_OWNER: Record<FactionId, string> = {
  rome: 'ship_roman',
  carthage: 'ship_carthage',
  gaul: 'ship_gaul',
  macedon: 'ship_macedon',
  egypt: 'ship_egypt',
  seleucid: 'ship_seleucid',
};

export class StrategicMapScene extends Phaser.Scene {
  private mapLayer!: Phaser.GameObjects.Container;
  private seaAnimGraphics!: Phaser.GameObjects.Graphics;
  private dynamicGraphics!: Phaser.GameObjects.Graphics;
  private routeAnimGraphics!: Phaser.GameObjects.Graphics;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private sunOverlay!: Phaser.GameObjects.Graphics;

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
    useGameStore.getState().setHoveredTerritory(null);
    this.updateSunOverlay();
    this.centerOnRome(true);
  };

  private pointerLeaveHandler = () => {
    useGameStore.getState().setHoveredTerritory(null);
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

    ensureMapDioramaTexture(this);

    this.cameras.main.setBackgroundColor('#0B2234');

    this.mapLayer = this.add.container(0, 0);

    // 1. Base completa do mapa real do Mediterrâneo (1 draw call)
    const diorama = this.add.image(0, 0, MAP_DIORAMA_KEY).setOrigin(0, 0);
    this.mapLayer.add(diorama);

    // 2. Reflexos solares, ondas abertas e esteiras náuticas
    this.seaAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.seaAnimGraphics);

    // 3. Esmalte político translúcido, fronteiras e alcance militar
    this.dynamicGraphics = this.add.graphics();
    this.mapLayer.add(this.dynamicGraphics);

    // 4. Bosques mediterrâneos animados (criados 1 vez)
    this.createForestSprites();

    // 5. Embarcações navegando nas rotas marítimas reais
    this.createShipSprites();

    // 6. Caravanas douradas em movimento nas estradas terrestres
    this.routeAnimGraphics = this.add.graphics();
    this.mapLayer.add(this.routeAnimGraphics);

    // 7. Névoa de guerra suave em tom sépia
    this.fogGraphics = this.add.graphics();
    this.mapLayer.add(this.fogGraphics);

    // 8. Nuvens volumétricas confinadas aos limites do mapa
    const cloudContainer = this.add.container(0, 0);
    for (let i = 0; i < 6; i++) {
      const startX = (i * 560) % WORLD_WIDTH;
      const startY = 200 + ((i * 270) % (WORLD_HEIGHT - 380));
      const scale = 1.45 + (i % 3) * 0.45;
      const shadow = this.add.image(startX + 46, startY + 38, 'cloud_shadow_soft');
      shadow.setScale(scale);
      shadow.setAlpha(0.48);
      const cloud = this.add.image(startX, startY, 'cloud_volumetric');
      cloud.setScale(scale);
      cloud.setAlpha(0.38);
      cloudContainer.add([shadow, cloud]);
      this.clouds.push({ shadow, cloud, speed: 12 + (i % 4) * 4.5 });
    }
    const cloudMaskGfx = this.make.graphics({ x: 0, y: 0 });
    cloudMaskGfx.fillStyle(0xffffff);
    cloudMaskGfx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    const cloudMask = cloudMaskGfx.createGeometryMask();
    cloudContainer.setMask(cloudMask);
    this.mapLayer.add(cloudContainer);

    // Iluminação solar quente mediterrânea fixa na câmera
    this.sunOverlay = this.add.graphics().setScrollFactor(0).setDepth(50);
    this.updateSunOverlay();

    this.centerOnRome(true);
    this.setupInputs();
    this.rebuildDynamicMap();

    const canvas = this.game.canvas;
    canvas?.addEventListener('pointerleave', this.pointerLeaveHandler);
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      canvas?.removeEventListener('pointerleave', this.pointerLeaveHandler);
      this.scale.off('resize', this.resizeHandler);
      cloudContainer.clearMask();
      cloudMask.destroy();
      cloudMaskGfx.destroy();
    });
  }

  private updateSunOverlay(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.sunOverlay.clear();
    this.sunOverlay.fillStyle(0xffe6b3, 0.04);
    this.sunOverlay.fillCircle(w * 0.14, h * 0.08, Math.max(w, h) * 0.52);
  }

  private createForestSprites(): void {
    for (const def of TERRITORY_DEFS) {
      const texKey =
        def.treeStyle === 'pine'
          ? 'tree_pine_cluster'
          : def.treeStyle === 'cypress'
            ? 'tree_cypress_cluster'
            : def.treeStyle === 'palm'
              ? 'tree_palm_cluster'
              : 'tree_olive_cluster';

      def.forests.forEach((f, idx) => {
        const sprite = this.add.image(f.x, f.y, texKey);
        sprite.setOrigin(0.5, 0.72);
        sprite.setScale(0.70 + (idx % 3) * 0.11);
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
      if (!a || !b) return;
      const pts =
        route.points && route.points.length >= 2
          ? route.points
          : [a.portPos ?? a.cityPos, b.portPos ?? b.cityPos];

      const key = SHIP_SPRITE_BY_OWNER[a.initialOwner] ?? 'ship_roman';
      const sprite = this.add.image(pts[0].x, pts[0].y, key);
      sprite.setScale(0.5);
      this.mapLayer.add(sprite);
      this.ships.push({
        sprite,
        points: pts,
        speed: 0.075 + (idx % 3) * 0.016,
        phase: idx * 0.23,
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

    this.input.on('gameout', () => {
      useGameStore.getState().setHoveredTerritory(null);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.pendingWarConfirmation !== null) return;
      if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      const target = pointer.event?.target;
      if (
        store.activeModal !== 'none' ||
        store.pendingWarConfirmation !== null ||
        (target && target !== this.game.canvas) ||
        pointer.y < 64
      ) {
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
        return;
      }

      if (this.isDragging) {
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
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
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
        const cam = this.cameras.main;
        const factor = dy > 0 ? 0.88 : 1.12;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, this.getMinZoom(), this.getMaxZoom()));
        this.applyCameraBounds();
      },
    );
  }

  private getMinZoom(): number {
    return Math.max(0.36, this.scale.width / WORLD_WIDTH, Math.max(420, this.scale.height - 64) / WORLD_HEIGHT);
  }

  private getMaxZoom(): number {
    return Math.max(2.1, this.getMinZoom() * 2.2);
  }

  private applyCameraBounds(): void {
    const cam = this.cameras.main;
    const topPad = Math.ceil(64 / Math.max(0.25, cam.zoom));
    cam.setBounds(0, -topPad, WORLD_WIDTH, WORLD_HEIGHT + topPad);
  }

  private findTerritoryAt(x: number, y: number): string | null {
    for (const def of TERRITORY_DEFS) {
      const polys = getTerritoryPolygons(def);
      for (const poly of polys) {
        if (this.pointInPolygon(x, y, poly)) return def.id;
      }
    }
    return null;
  }

  private pointInPolygon(x: number, y: number, poly: Vec2[]): boolean {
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
    const minZ = this.getMinZoom();
    const maxZ = this.getMaxZoom();

    if (instant) {
      cam.setZoom(minZ);
      this.applyCameraBounds();
      cam.centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 32 / minZ);
    } else {
      const focusZoom = Phaser.Math.Clamp(Math.max(minZ * 1.18, 0.72), minZ, maxZ);
      const romeDef = TERRITORY_BY_ID.roma;
      const targetX = romeDef ? romeDef.cityPos.x + 80 : 1320;
      const targetY = romeDef ? romeDef.cityPos.y + 30 : 920;
      const topPad = Math.ceil(64 / Math.max(0.25, focusZoom));
      cam.setBounds(0, -topPad, WORLD_WIDTH, WORLD_HEIGHT + topPad);
      cam.zoomTo(focusZoom, 450, 'Sine.easeInOut');
      cam.pan(targetX, targetY - 24 / focusZoom, 450, 'Sine.easeInOut');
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

    // Camada política translúcida e fronteiras dinâmicas em TODOS os polígonos (península + ilhas)
    for (const def of TERRITORY_DEFS) {
      const state = campaign.territories[def.id];
      if (!state) continue;
      const faction = FACTION_BY_ID[state.ownerId];
      if (!faction) continue;

      const polys = getTerritoryPolygons(def);
      const isSelected = selectedTerritoryId === def.id;
      const isHovered = hoveredTerritoryId === def.id;
      const isReachable = reachableIds.has(def.id);
      const tint = hexToNum(faction.color);

      for (const poly of polys) {
        this.dynamicGraphics.fillStyle(tint, isSelected ? 0.25 : isHovered ? 0.20 : 0.14);
        this.strokePoly(this.dynamicGraphics, poly);
        this.dynamicGraphics.fillPath();

        this.dynamicGraphics.lineStyle(
          isSelected ? 8 : 4.5,
          tint,
          isSelected ? 0.34 : 0.22,
        );
        this.strokePoly(this.dynamicGraphics, poly);
        this.dynamicGraphics.strokePath();

        this.dynamicGraphics.lineStyle(
          isSelected ? 3.5 : isReachable ? 3.0 : 1.8,
          isSelected ? 0xf2d06b : isReachable ? 0xffd66b : hexToNum(faction.secondaryColor),
          isSelected ? 0.98 : isReachable ? 0.92 : 0.72,
        );
        this.strokePoly(this.dynamicGraphics, poly);
        this.dynamicGraphics.strokePath();

        if (visibility[def.id] === 'shrouded') {
          this.fogGraphics.fillStyle(0x261d14, 0.32);
          this.strokePoly(this.fogGraphics, poly);
          this.fogGraphics.fillPath();
        }
      }

      // Cidade em miniatura arquitetônica 2.5D refletindo facção e obras
      const city = this.add.container(def.cityPos.x, def.cityPos.y);
      const cityTex = def.isRome ? 'city_rome' : CITY_SPRITE_BY_OWNER[state.ownerId] ?? 'city_roman';
      const citySprite = this.add.image(0, -4, cityTex);
      citySprite.setScale(def.isRome ? 0.80 : def.isCapital ? 0.66 : 0.56);
      city.add(citySprite);

      // Acréscimos dinâmicos visíveis conforme construções concluídas
      const addonG = this.add.graphics();
      if (state.buildings.includes('muralhas') && !def.isRome) {
        addonG.lineStyle(2, 0xd8c8a8, 0.9);
        addonG.strokeEllipse(0, 2, 50, 24);
      }
      if (state.buildings.includes('anfiteatros') && !def.isRome) {
        addonG.fillStyle(0xdfd1b4, 0.95);
        addonG.lineStyle(1, 0x5c462e, 0.9);
        addonG.fillEllipse(24, -8, 15, 9);
        addonG.strokeEllipse(24, -8, 15, 9);
      }
      if (state.buildings.includes('aquedutos')) {
        addonG.fillStyle(0xe5d8bd, 0.95);
        addonG.fillRect(-32, -11, 15, 4.5);
      }
      city.add(addonG);

      // Placa de nome refinada em madeira escura e ouro
      const nameText = this.add
        .text(0, def.isRome ? 30 : 23, def.name.toUpperCase(), {
          fontFamily: 'Cinzel, Georgia, serif',
          fontSize: def.isRome ? '13px' : '11px',
          fontStyle: 'bold',
          color: '#FAF3E3',
          stroke: '#140E09',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const tw = nameText.width + 14;
      const ty = nameText.y - 9.5;
      const nameBg = this.add.graphics();
      nameBg.fillStyle(0x18120c, 0.86);
      nameBg.lineStyle(1.1, isSelected ? 0xe7c96e : hexToNum(faction.secondaryColor), 0.88);
      nameBg.fillRoundedRect(-tw / 2, ty, tw, 19, 3);
      nameBg.strokeRoundedRect(-tw / 2, ty, tw, 19, 3);

      city.add([nameBg, nameText]);
      this.mapLayer.add(city);
      this.cityObjects.push(city);

      // Porto com molhe e farol aceso
      if (def.portPos) {
        const portSprite = this.add.image(def.portPos.x, def.portPos.y - 4, 'map_port');
        portSprite.setScale(0.56);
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
      const offsetX = -46 + idx * 54;
      const offsetY = -26;
      const ax = def.cityPos.x + offsetX;
      const ay = def.cityPos.y + offsetY;
      const faction = FACTION_BY_ID[army.factionId];
      const isSelectedArmy = selectedArmyId === army.id;

      const c = this.add.container(ax, ay);
      const tokenG = this.add.graphics();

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

      for (const sx of [-6, 6]) {
        tokenG.fillStyle(hexToNum(faction.color), 1);
        tokenG.fillRect(sx - 3, -2, 6, 14);
        tokenG.fillStyle(0xc8b282, 1);
        tokenG.fillCircle(sx, -5, 3.2);
      }

      tokenG.fillStyle(hexToNum(faction.color), 1);
      tokenG.lineStyle(1.8, hexToNum(faction.secondaryColor), 1);
      tokenG.fillRoundedRect(-9, -8, 18, 22, 3);
      tokenG.strokeRoundedRect(-9, -8, 18, 22, 3);
      tokenG.fillStyle(0xe7c96e, 0.95);
      tokenG.fillCircle(0, 3, 3.2);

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
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * 1.18, this.getMinZoom(), this.getMaxZoom()));
        this.applyCameraBounds();
      } else if (store.cameraCommand.type === 'zoom_out') {
        if (store.hoveredTerritoryId) store.setHoveredTerritory(null);
        cam.setZoom(Phaser.Math.Clamp(cam.zoom * 0.85, this.getMinZoom(), this.getMaxZoom()));
        this.applyCameraBounds();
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
      const speed = 640 / cam.zoom;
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

    // Ondas solares estritamente em pontos de água aberta (nunca sobre terra!)
    this.seaAnimGraphics.clear();
    this.seaAnimGraphics.lineStyle(1.4, 0xd8eef7, 0.22);
    for (let i = 0; i < SEA_WAVE_POINTS.length; i++) {
      const wp = SEA_WAVE_POINTS[i];
      const swayX = Math.sin(this.animTime * 0.7 + i * 1.1) * 14;
      const swayY = Math.sin(this.animTime * 1.4 + i) * 3.2;
      this.seaAnimGraphics.beginPath();
      this.seaAnimGraphics.moveTo(wp.x - 16 + swayX, wp.y + swayY);
      this.seaAnimGraphics.lineTo(wp.x + 16 + swayX, wp.y + swayY);
      this.seaAnimGraphics.strokePath();
    }

    // Embarcações navegando estritamente sobre as rotas marítimas reais
    for (const ship of this.ships) {
      const cycle = (this.animTime * ship.speed + ship.phase) % 2;
      const forward = cycle < 1;
      const t = forward ? cycle : 2 - cycle;
      const pos = evalPolyline(ship.points, t);
      const posPrev = evalPolyline(ship.points, Math.max(0, Math.min(1, t + (forward ? -0.04 : 0.04))));
      ship.sprite.setPosition(pos.x, pos.y + Math.sin(this.animTime * 2.5 + ship.phase) * 1.6);
      ship.sprite.setFlipX(pos.x < posPrev.x);

      const dx = pos.x - posPrev.x;
      const dy = pos.y - posPrev.y;
      const len = Math.max(0.01, Math.hypot(dx, dy));
      const nx = dx / len;
      const ny = dy / len;
      this.seaAnimGraphics.lineStyle(1.2, 0xf2f8fc, 0.34);
      this.seaAnimGraphics.beginPath();
      this.seaAnimGraphics.moveTo(pos.x - nx * 5, pos.y - ny * 5 + 5);
      this.seaAnimGraphics.lineTo(pos.x - nx * 21 - ny * 6, pos.y - ny * 21 + nx * 6 + 5);
      this.seaAnimGraphics.moveTo(pos.x - nx * 5, pos.y - ny * 5 + 5);
      this.seaAnimGraphics.lineTo(pos.x - nx * 21 + ny * 6, pos.y - ny * 21 - nx * 6 + 5);
      this.seaAnimGraphics.strokePath();
    }

    // Vegetação balançando suavemente ao vento mediterrâneo
    for (const tree of this.trees) {
      tree.sprite.rotation = Math.sin(this.animTime * 1.5 + tree.phase) * 0.03;
    }

    // Caravanas douradas nas rotas terrestres reais
    this.routeAnimGraphics.clear();
    for (const route of TRADE_ROUTES) {
      if (route.type !== 'land') continue;
      const a = TERRITORY_BY_ID[route.from];
      const b = TERRITORY_BY_ID[route.to];
      if (!a || !b) continue;
      const pts = route.points && route.points.length >= 2 ? route.points : [a.cityPos, b.cityPos];
      const prog = (this.animTime * 0.13 + route.from.length * 0.18) % 1;
      const pt = evalPolyline(pts, prog);
      this.routeAnimGraphics.fillStyle(0xf5d678, 0.85);
      this.routeAnimGraphics.fillCircle(pt.x, pt.y, 2.8);
    }

    // Bandeiras animadas e poeira sutil dos exércitos
    this.dustEmitterTimer += dt;
    const spawnDust = store.settings.atmosphereEnabled && this.dustEmitterTimer > 0.55;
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
        dust.setScale(0.45);
        dust.setAlpha(0.28);
        this.mapLayer.add(dust);
        this.tweens.add({
          targets: dust,
          y: dust.y - 12,
          alpha: 0,
          scale: 1.05,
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
      c.shadow.x = c.cloud.x + 46;
      if (c.cloud.x > WORLD_WIDTH + 220) {
        c.cloud.x = -220;
        c.shadow.x = c.cloud.x + 46;
      }
    }
  }
}

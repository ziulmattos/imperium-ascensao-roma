import { BALANCE, HISTORICAL_BATTLE_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { clamp, nextRandom } from '@/core/rng';
import { buildBattleUnit, issueAttackNearestOrder, startBattleCombat } from '@/battle/battleEngine';
import { getFormationOffsets } from '@/battle/formations';
import { createHistoricalBattleState } from '@/historical/historicalBattleEngine';
import type {
  BattleEnvironmentThemeId,
  BattleState,
  BattleTerrainFeature,
  BattleUnit,
  FactionId,
  PendingBattleContext,
  TerrainType,
  UnitInstance,
  UnitTypeId,
} from '@/core/types';
import { TOTAL_TACTICAL_MINIATURES, type PerfTestConfig } from './types';

export const DEFAULT_SYNTHETIC_SEED = 42;
export const CANAS_BATTLE_ID = 'canas_216';

export interface MarchAnchor {
  minX: number;
  maxX: number;
  y: number;
  dir: 1 | -1;
}

export interface BuiltPerfScenario {
  battle: BattleState;
  requestedFormations: number;
  requestedTroopMiniatures: number;
  visualScaleNote: string;
  marchAnchors: Map<string, MarchAnchor> | null;
}

export interface CanasReferenceSummary {
  battleId: string;
  title: string;
  formations: number;
  simulatedSoldiers: number;
  troopMiniatures: number;
  seed: number;
  difficulty: 'legado';
  speed: 1;
}

const GRAPHICS_ROME_ROSTER: readonly UnitTypeId[] = [
  'legionarios',
  'legionarios',
  'legionarios',
  'infantaria_pesada',
  'infantaria_pesada',
  'lanceiros',
  'arqueiros',
  'cavalaria',
];

const GRAPHICS_CARTHAGE_ROSTER: readonly UnitTypeId[] = [
  'batalhao_sagrado',
  'batalhao_sagrado',
  'infantaria_pesada',
  'infantaria_pesada',
  'infantaria_leve',
  'lanceiros',
  'arqueiros',
  'cavalaria',
];

const TACTICAL_ROME_BLOCK: readonly UnitTypeId[] = [
  'legionarios',
  'infantaria_pesada',
  'lanceiros',
  'legionarios',
  'arqueiros',
  'cavalaria',
];

const TACTICAL_CARTHAGE_BLOCK: readonly UnitTypeId[] = [
  'batalhao_sagrado',
  'infantaria_pesada',
  'infantaria_leve',
  'lanceiros',
  'arqueiros',
  'cavalaria',
];

const THEME_META_MAP: Record<
  BattleEnvironmentThemeId,
  { terrain: TerrainType; biome: 'mediterranean' | 'forest' | 'arid'; treeStyle: 'cypress' | 'pine' | 'olive' | 'palm' }
> = {
  tuscan_lakeshore: { terrain: 'floresta', biome: 'mediterranean', treeStyle: 'cypress' },
  apulia_plains: { terrain: 'planicie', biome: 'mediterranean', treeStyle: 'olive' },
  tunisia_steppe: { terrain: 'planicie', biome: 'arid', treeStyle: 'palm' },
  nile_delta: { terrain: 'planicie', biome: 'arid', treeStyle: 'palm' },
  greek_highlands: { terrain: 'colina', biome: 'mediterranean', treeStyle: 'olive' },
  anatolia_valley: { terrain: 'planicie', biome: 'mediterranean', treeStyle: 'cypress' },
  macedon_foothills: { terrain: 'colina', biome: 'mediterranean', treeStyle: 'olive' },
  gallic_siege: { terrain: 'colina', biome: 'forest', treeStyle: 'pine' },
  northern_forest: { terrain: 'floresta', biome: 'forest', treeStyle: 'pine' },
};

/**
 * Deriva os numeros exatos da referencia historica de Canas diretamente dos dados do jogo.
 */
export function getCanasReferenceSummary(): CanasReferenceSummary {
  const def = HISTORICAL_BATTLE_BY_ID[CANAS_BATTLE_ID];
  if (!def) {
    throw new Error(`Cenário histórico de referência não encontrado: ${CANAS_BATTLE_ID}`);
  }
  const allSpecs = [...def.playerUnits, ...def.enemyUnits];
  let simulatedSoldiers = 0;
  let troopMiniatures = 0;
  for (const spec of allSpecs) {
    const unitDef = UNIT_BY_ID[spec.typeId];
    simulatedSoldiers += spec.soldiers ?? unitDef.soldiers;
    troopMiniatures += unitDef.visualSoldiers;
  }
  return {
    battleId: def.id,
    title: def.title,
    formations: allSpecs.length,
    simulatedSoldiers,
    troopMiniatures,
    seed: def.seed,
    difficulty: 'legado',
    speed: 1,
  };
}

/**
 * Distribui `total` inteiros entre `buckets` posicoes sem perda de resto,
 * repartindo o resto de forma simetrica entre a metade do jogador e a metade inimiga.
 */
export function distributeInteger(total: number, buckets: number): number[] {
  if (buckets <= 0) return [];
  const safeTotal = Math.max(0, Math.floor(total));
  const base = Math.floor(safeTotal / buckets);
  const rem = safeTotal % buckets;
  const out = new Array<number>(buckets).fill(base);
  const half = Math.floor(buckets / 2);

  for (let i = 0; i < rem; i++) {
    const side = i % 2;
    const rank = Math.floor(i / 2);
    const idx = side === 0 ? rank % Math.max(1, half) : half + (rank % Math.max(1, buckets - half));
    out[idx] += 1;
  }
  return out;
}

function seedUnitAnimPhases(units: BattleUnit[], seed: number): void {
  let rng = seed | 0;
  for (const u of units) {
    const step = nextRandom(rng);
    rng = step.nextState;
    u.animPhase = step.value * Math.PI * 2;
  }
}

function createSyntheticFeatures(
  theme: BattleEnvironmentThemeId,
  seed: number,
): BattleTerrainFeature[] {
  let rng = seed | 0;
  const rand = () => {
    const s = nextRandom(rng);
    rng = s.nextState;
    return s.value;
  };

  if (theme === 'tunisia_steppe') {
    return [
      { id: 'perf_hill_1', type: 'colina', x: 740, y: 265, radiusX: 130, radiusY: 80, elevation: 0.8 },
      { id: 'perf_hill_2', type: 'colina', x: 860, y: 695, radiusX: 135, radiusY: 82, elevation: 0.75 },
      { id: 'perf_rock_1', type: 'rochedo', x: 800, y: 480, radiusX: 40, radiusY: 26, elevation: 0 },
    ];
  }

  if (theme === 'nile_delta') {
    return [
      { id: 'perf_rio_1', type: 'rio', x: 800, y: 170, radiusX: 42, radiusY: 165, elevation: 0 },
      { id: 'perf_vau_1', type: 'vau', x: 800, y: 345, radiusX: 52, radiusY: 62, elevation: 0 },
      { id: 'perf_rio_2', type: 'rio', x: 800, y: 520, radiusX: 42, radiusY: 155, elevation: 0 },
      { id: 'perf_vau_2', type: 'vau', x: 800, y: 695, radiusX: 52, radiusY: 62, elevation: 0 },
      { id: 'perf_rio_3', type: 'rio', x: 800, y: 855, radiusX: 42, radiusY: 145, elevation: 0 },
      { id: 'perf_forest_1', type: 'floresta', x: 960, y: 185, radiusX: 100, radiusY: 62, elevation: 0 },
    ];
  }

  if (theme === 'tuscan_lakeshore' || theme === 'northern_forest') {
    return [
      { id: 'perf_forest_1', type: 'floresta', x: 760, y: 210, radiusX: 115, radiusY: 72, elevation: 0 },
      { id: 'perf_forest_2', type: 'floresta', x: 840, y: 745, radiusX: 120, radiusY: 74, elevation: 0 },
      { id: 'perf_hill_1', type: 'colina', x: 800, y: 480, radiusX: 125, radiusY: 78, elevation: 0.7 },
    ];
  }

  if (theme === 'greek_highlands' || theme === 'macedon_foothills' || theme === 'gallic_siege') {
    return [
      { id: 'perf_hill_1', type: 'colina', x: 720, y: 290, radiusX: 145, radiusY: 92, elevation: 0.9 },
      { id: 'perf_hill_2', type: 'colina', x: 885, y: 655, radiusX: 150, radiusY: 95, elevation: 0.85 },
      { id: 'perf_forest_1', type: 'floresta', x: 800, y: 825, radiusX: 105, radiusY: 64, elevation: 0 },
    ];
  }

  return [
    { id: 'perf_hill_1', type: 'colina', x: 730, y: 265, radiusX: 125, radiusY: 78, elevation: 0.75 },
    { id: 'perf_forest_1', type: 'floresta', x: 880, y: 740, radiusX: 110, radiusY: 68, elevation: 0 },
    {
      id: 'perf_rock_1',
      type: 'rochedo',
      x: 790 + Math.round((rand() - 0.5) * 90),
      y: 480,
      radiusX: 38,
      radiusY: 24,
      elevation: 0,
    },
  ];
}

function makeSyntheticUnitInstance(
  id: string,
  typeId: UnitTypeId,
  soldiersOverride?: number,
): UnitInstance {
  const def = UNIT_BY_ID[typeId];
  const soldiers = soldiersOverride ?? def.soldiers;
  return {
    id,
    typeId,
    soldiers,
    maxSoldiers: Math.max(def.soldiers, soldiers),
    experience: 1,
    morale: def.morale,
    fatigue: 0,
  };
}

function buildSyntheticBattleShell(
  config: PerfTestConfig,
  idPrefix: string,
  title: string,
  units: BattleUnit[],
  seed: number,
): BattleState {
  const themeMeta = THEME_META_MAP[config.environmentTheme];
  const fieldW = BALANCE.battle.fieldWidth;
  const fieldH = BALANCE.battle.fieldHeight;
  const context: PendingBattleContext = {
    id: `${idPrefix}_${seed}`,
    territoryId: `perf_${config.environmentTheme}`,
    attackerFactionId: 'rome',
    defenderFactionId: 'carthage',
    attackerArmyId: `${idPrefix}_player`,
    defenderArmyId: `${idPrefix}_enemy`,
    defenderArmyIds: [`${idPrefix}_enemy`],
    isPlayerAttacker: true,
    weather: 'ensolarado',
    seed,
  };

  return {
    id: context.id,
    context,
    territoryName: title,
    terrain: themeMeta.terrain,
    biome: themeMeta.biome,
    treeStyle: themeMeta.treeStyle,
    environmentTheme: config.environmentTheme,
    weather: 'ensolarado',
    phase: 'active',
    paused: false,
    speedMultiplier: 1,
    elapsedTime: 0,
    fieldWidth: fieldW,
    fieldHeight: fieldH,
    features: createSyntheticFeatures(config.environmentTheme, seed),
    playerCommanderSkill: 3,
    enemyCommanderSkill: 3,
    playerCombatMod: 1,
    enemyCombatMod: 1,
    units,
    projectiles: [],
    flashes: [],
    aiDecisionTimer: 0,
    rngState: seed,
    result: null,
    formationLock: false,
    deploymentPreset: 'acies',
    playerHornCooldown: 0,
    enemyHornCooldown: 0,
    openingDoctrine: 'custom',
    armStrategies: { infantry: null, cavalry: null, ranged: null },
  };
}

function buildGraphicsLoadScenario(config: PerfTestConfig): BuiltPerfScenario {
  const fieldW = BALANCE.battle.fieldWidth;
  const fieldH = BALANCE.battle.fieldHeight;
  const totalFormations = 16;
  const perSide = 8;
  const distribution = distributeInteger(config.graphicsLoad, totalFormations);
  const maxPerUnit = Math.max(...distribution);
  const probeOffsets = getFormationOffsets(config.formation, maxPerUnit);
  let maxHalfY = 24;
  for (const off of probeOffsets) {
    maxHalfY = Math.max(maxHalfY, Math.abs(off.x) * 0.65, Math.abs(off.y) * 0.65);
  }
  const safeTop = clamp(Math.round(maxHalfY * 0.35 + 78), 78, 165);
  const safeBottom = fieldH - safeTop;
  const rows = 4;
  const rowStep = rows > 1 ? (safeBottom - safeTop) / (rows - 1) : 0;

  const units: BattleUnit[] = [];
  const marchAnchors = new Map<string, MarchAnchor>();

  const spawnSide = (
    side: 'player' | 'enemy',
    factionId: FactionId,
    roster: readonly UnitTypeId[],
    baseOffset: number,
  ) => {
    const colXs = side === 'player' ? [215, 455] : [fieldW - 455, fieldW - 215];
    const initialDir: 1 | -1 = side === 'player' ? 1 : -1;

    for (let i = 0; i < perSide; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const baseX = colXs[col];
      const baseY = safeTop + row * rowStep;
      const minX = baseX - 65;
      const maxX = baseX + 65;
      const visualCount = distribution[baseOffset + i];
      const typeId = roster[i % roster.length];
      const def = UNIT_BY_ID[typeId];
      const soldiers = Math.max(def.soldiers, visualCount * 4);
      const inst = makeSyntheticUnitInstance(
        `g_${side === 'player' ? 'p' : 'e'}_${i}`,
        typeId,
        soldiers,
      );
      const unit = buildBattleUnit(inst, side, factionId, baseX, baseY, 0, false, `perf_g_${side}`);
      unit.visualSoldiers = visualCount;
      unit.formation = config.formation;
      unit.order = 'move';
      unit.facing = initialDir > 0 ? 0 : Math.PI;
      unit.desiredFacing = unit.facing;
      const nextX = initialDir > 0 ? maxX : minX;
      unit.targetX = nextX;
      unit.targetY = baseY;
      unit.waypoints = [{ x: nextX, y: baseY }];

      units.push(unit);
      marchAnchors.set(unit.id, { minX, maxX, y: baseY, dir: initialDir });
    }
  };

  spawnSide('player', 'rome', GRAPHICS_ROME_ROSTER, 0);
  spawnSide('enemy', 'carthage', GRAPHICS_CARTHAGE_ROSTER, perSide);
  seedUnitAnimPhases(units, config.seed);

  const battle = buildSyntheticBattleShell(
    config,
    'perf_grafica',
    `Carga Gráfica (${config.graphicsLoad.toLocaleString('pt-BR')} min.)`,
    units,
    config.seed,
  );

  return {
    battle,
    requestedFormations: totalFormations,
    requestedTroopMiniatures: config.graphicsLoad,
    visualScaleNote:
      'Escala visual dos sprites mantida em 1,0x (produção). A disposição usa grade 2×4 por lado com margem central mínima de 560 px e espaçamento interno de getFormationOffsets (piso densityScale 0,66 acima de 26 miniaturas por formação).',
    marchAnchors,
  };
}

function getTacticalGrid(perSide: number): { cols: number; rows: number } {
  if (perSide <= 6) return { cols: 1, rows: perSide };
  if (perSide <= 12) return { cols: 2, rows: Math.ceil(perSide / 2) };
  if (perSide <= 24) return { cols: 3, rows: Math.ceil(perSide / 3) };
  return { cols: 4, rows: Math.ceil(perSide / 4) };
}

function buildTacticalLoadScenario(config: PerfTestConfig): BuiltPerfScenario {
  const fieldW = BALANCE.battle.fieldWidth;
  const fieldH = BALANCE.battle.fieldHeight;
  const totalFormations = config.tacticalLoad;
  const perSide = Math.floor(totalFormations / 2);
  const distribution = distributeInteger(TOTAL_TACTICAL_MINIATURES, totalFormations);
  const grid = getTacticalGrid(perSide);

  const xSpanStart = grid.cols === 1 ? 380 : grid.cols === 2 ? 240 : grid.cols === 3 ? 170 : 120;
  const xSpanEnd = grid.cols === 1 ? 380 : grid.cols === 2 ? 440 : grid.cols === 3 ? 510 : 555;
  const xStep = grid.cols > 1 ? (xSpanEnd - xSpanStart) / (grid.cols - 1) : 0;
  const safeTop = grid.rows >= 10 ? 78 : 112;
  const safeBottom = fieldH - safeTop;
  const yStep = grid.rows > 1 ? (safeBottom - safeTop) / (grid.rows - 1) : 0;

  const units: BattleUnit[] = [];

  const spawnSide = (
    side: 'player' | 'enemy',
    factionId: FactionId,
    block: readonly UnitTypeId[],
    baseOffset: number,
  ) => {
    for (let i = 0; i < perSide; i++) {
      const col = Math.floor(i / grid.rows);
      const row = i % grid.rows;
      const localX = xSpanStart + col * xStep;
      const x = side === 'player' ? localX : fieldW - localX;
      const y = safeTop + row * yStep;
      const visualCount = distribution[baseOffset + i];
      const typeId = block[i % block.length];
      const inst = makeSyntheticUnitInstance(`t_${side === 'player' ? 'p' : 'e'}_${i}`, typeId);
      const unit = buildBattleUnit(inst, side, factionId, x, y, 0, false, `perf_t_${side}`);
      unit.visualSoldiers = visualCount;
      unit.formation = config.formation;
      unit.facing = side === 'player' ? 0 : Math.PI;
      unit.desiredFacing = unit.facing;
      units.push(unit);
    }
  };

  spawnSide('player', 'rome', TACTICAL_ROME_BLOCK, 0);
  spawnSide('enemy', 'carthage', TACTICAL_CARTHAGE_BLOCK, perSide);
  seedUnitAnimPhases(units, config.seed);

  const battle = buildSyntheticBattleShell(
    config,
    'perf_tatica',
    `Carga Tática (${totalFormations} formações / 960 min.)`,
    units,
    config.seed,
  );
  battle.phase = 'deployment';
  startBattleCombat(battle);
  const playerIds = battle.units.filter((u) => u.side === 'player').map((u) => u.id);
  issueAttackNearestOrder(battle, playerIds);

  return {
    battle,
    requestedFormations: totalFormations,
    requestedTroopMiniatures: TOTAL_TACTICAL_MINIATURES,
    visualScaleNote:
      'Escala visual dos sprites mantida em 1,0x (produção). Limite de 12 unidades da campanha ignorado exclusivamente dentro do Laboratório de Performance para medir 12 a 96 formações.',
    marchAnchors: null,
  };
}

function buildCanasScenario(): BuiltPerfScenario {
  const def = HISTORICAL_BATTLE_BY_ID[CANAS_BATTLE_ID];
  if (!def) {
    throw new Error(`Cenário histórico de referência não encontrado: ${CANAS_BATTLE_ID}`);
  }
  const summary = getCanasReferenceSummary();
  const battle = createHistoricalBattleState(def, 'legado', 1);
  seedUnitAnimPhases(battle.units, def.seed);
  startBattleCombat(battle);
  const playerIds = battle.units.filter((u) => u.side === 'player').map((u) => u.id);
  issueAttackNearestOrder(battle, playerIds);

  return {
    battle,
    requestedFormations: summary.formations,
    requestedTroopMiniatures: summary.troopMiniatures,
    visualScaleNote: 'Escala visual padrão de produção (1,0x), sem alteração.',
    marchAnchors: null,
  };
}

/**
 * Constroi um estado de batalha real e inedito para cada repeticao do laboratorio.
 */
export function buildPerfScenario(config: PerfTestConfig): BuiltPerfScenario {
  if (config.mode === 'canas_referencia') return buildCanasScenario();
  if (config.mode === 'carga_grafica') return buildGraphicsLoadScenario(config);
  return buildTacticalLoadScenario(config);
}

/**
 * Mantem a marcha ciclica roteirizada sem baixas e sem IA no teste de carga grafica.
 */
export function tickScriptedGraphicMarch(
  battle: BattleState,
  anchors: Map<string, MarchAnchor>,
): void {
  for (const unit of battle.units) {
    const anchor = anchors.get(unit.id);
    if (!anchor) continue;
    unit.soldiers = unit.initialSoldiers;
    unit.morale = unit.maxMorale;
    unit.fatigue = 0;
    unit.isRouting = false;
    unit.isDestroyed = false;
    unit.isRetreated = false;
    if (unit.waypoints.length === 0) {
      anchor.dir = anchor.dir === 1 ? -1 : 1;
      const nextX = anchor.dir === 1 ? anchor.maxX : anchor.minX;
      unit.order = 'move';
      unit.targetX = nextX;
      unit.targetY = anchor.y;
      unit.waypoints = [{ x: nextX, y: anchor.y }];
    }
  }
}

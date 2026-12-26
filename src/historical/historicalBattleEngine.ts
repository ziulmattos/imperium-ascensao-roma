import {
  BALANCE,
  DIFFICULTY_BY_ID,
  HISTORICAL_BATTLE_DEFS,
  UNIT_BY_ID,
} from '@/core/dataRegistry';
import { applyDeploymentPreset } from '@/battle/armyDeployment';
import { buildBattleUnit } from '@/battle/battleEngine';
import type {
  BattleResult,
  BattleState,
  DifficultyId,
  HistoricalBattleDefinition,
  HistoricalBattleRecord,
  HistoricalBattleUnitSpec,
  PendingBattleContext,
  UnitDefinition,
  UnitInstance,
} from '@/core/types';

const DIFFICULTY_RANK: Record<DifficultyId, number> = {
  recruta: 1,
  legado: 2,
  consul: 3,
};

function makeHistoricalUnitInstance(
  spec: HistoricalBattleUnitSpec,
  id: string,
): UnitInstance {
  const def = UNIT_BY_ID[spec.typeId];
  const soldiers = spec.soldiers ?? def.soldiers;
  return {
    id,
    typeId: spec.typeId,
    soldiers,
    maxSoldiers: Math.max(def.soldiers, soldiers),
    experience: spec.experience ?? 0,
    morale: def.morale,
    fatigue: 0,
  };
}

/** Cria um BattleState autônomo para uma batalha histórica sem alterar a campanha. */
export function createHistoricalBattleState(
  def: HistoricalBattleDefinition,
  difficulty: DifficultyId = 'legado',
  defaultSpeed: 1 | 2 | 3 = 1,
): BattleState {
  const diff = DIFFICULTY_BY_ID[difficulty];
  const fieldW = BALANCE.battle.fieldWidth;
  const fieldH = BALANCE.battle.fieldHeight;

  const context: PendingBattleContext = {
    id: `hist_${def.id}_${Date.now()}`,
    territoryId: `hist_${def.id}`,
    attackerFactionId: 'rome',
    defenderFactionId: def.enemyFactionId,
    attackerArmyId: `hist_player_${def.id}`,
    defenderArmyId: `hist_enemy_${def.id}`,
    defenderArmyIds: [`hist_enemy_${def.id}`],
    isPlayerAttacker: true,
    weather: def.weather,
    seed: def.seed,
  };

  const units = [
    ...def.playerUnits.map((spec, idx) =>
      buildBattleUnit(
        makeHistoricalUnitInstance(spec, `hp_${def.id}_${idx}`),
        'player',
        'rome',
        360,
        fieldH / 2,
        0,
        false,
        `hist_player_${def.id}`,
        spec.name,
      ),
    ),
    ...def.enemyUnits.map((spec, idx) =>
      buildBattleUnit(
        makeHistoricalUnitInstance(spec, `he_${def.id}_${idx}`),
        'enemy',
        def.enemyFactionId,
        fieldW - 360,
        fieldH / 2,
        0,
        false,
        `hist_enemy_${def.id}`,
        spec.name,
      ),
    ),
  ];

  const battle: BattleState = {
    id: context.id,
    context,
    territoryName: def.title,
    terrain: def.terrain,
    biome: def.biome,
    treeStyle: def.treeStyle,
    environmentTheme: def.environmentTheme,
    weather: def.weather,
    phase: 'deployment',
    paused: false,
    speedMultiplier: defaultSpeed,
    elapsedTime: 0,
    fieldWidth: fieldW,
    fieldHeight: fieldH,
    features: def.features.map((f) => ({ ...f })),
    playerCommanderSkill: def.playerCommanderSkill,
    enemyCommanderSkill: def.enemyCommanderSkill,
    playerCombatMod: diff.playerCombatMod,
    enemyCombatMod: diff.aiCombatMod,
    units,
    projectiles: [],
    flashes: [],
    aiDecisionTimer: 0,
    rngState: def.seed,
    result: null,
    formationLock: true,
    deploymentPreset: def.playerDefaultPreset,
    playerHornCooldown: 0,
    enemyHornCooldown: 0,
    openingDoctrine: 'custom',
    armStrategies: { infantry: null, cavalry: null, ranged: null },
    historicalMeta: {
      id: def.id,
      title: def.title,
      yearLabel: def.yearLabel,
      location: def.location,
      playerCommander: def.playerCommander,
      enemyCommander: def.enemyCommander,
      historicalOutcome: def.historicalOutcome,
      tacticalTip: def.tacticalTip,
      difficulty,
    },
  };

  applyDeploymentPreset(battle, 'player', def.playerDefaultPreset);
  applyDeploymentPreset(battle, 'enemy', def.enemyDefaultPreset);

  return battle;
}

export interface RosterSummaryItem {
  typeId: HistoricalBattleUnitSpec['typeId'];
  name: string;
  count: number;
  totalSoldiers: number;
  isElite: boolean;
  unitDef: UnitDefinition;
}

export function summarizeHistoricalRoster(specs: HistoricalBattleUnitSpec[]): {
  totalSoldiers: number;
  unitCount: number;
  eliteCount: number;
  items: RosterSummaryItem[];
} {
  let totalSoldiers = 0;
  let eliteCount = 0;
  const grouped = new Map<HistoricalBattleUnitSpec['typeId'], RosterSummaryItem>();

  for (const spec of specs) {
    const unitDef = UNIT_BY_ID[spec.typeId];
    if (!unitDef) continue;
    const soldiers = spec.soldiers ?? unitDef.soldiers;
    const isElite = Boolean(unitDef.exclusiveFaction);
    totalSoldiers += soldiers;
    if (isElite) eliteCount += 1;

    const existing = grouped.get(spec.typeId);
    if (existing) {
      existing.count += 1;
      existing.totalSoldiers += soldiers;
    } else {
      grouped.set(spec.typeId, {
        typeId: spec.typeId,
        name: unitDef.name,
        count: 1,
        totalSoldiers: soldiers,
        isElite,
        unitDef,
      });
    }
  }

  return {
    totalSoldiers,
    unitCount: specs.length,
    eliteCount,
    items: Array.from(grouped.values()),
  };
}

export function recordHistoricalBattleOutcome(
  records: Record<string, HistoricalBattleRecord>,
  battleId: string,
  difficulty: DifficultyId,
  result: BattleResult,
): Record<string, HistoricalBattleRecord> {
  const prev = records[battleId];
  const initialSoldiers = Math.max(
    1,
    result.playerInitialSoldiers ?? result.playerSurvivors + result.playerLosses,
  );
  const survivorsPct = Math.round((result.playerSurvivors / initialSoldiers) * 100);
  const won = result.playerWon;

  const nextBestDifficulty: DifficultyId | null = won
    ? !prev?.bestDifficulty || DIFFICULTY_RANK[difficulty] > DIFFICULTY_RANK[prev.bestDifficulty]
      ? difficulty
      : prev.bestDifficulty
    : (prev?.bestDifficulty ?? null);

  const nextBestDuration: number | null = won
    ? prev?.bestDurationSeconds == null
      ? result.durationSeconds
      : Math.min(prev.bestDurationSeconds, result.durationSeconds)
    : (prev?.bestDurationSeconds ?? null);

  const updated: HistoricalBattleRecord = {
    battleId,
    completed: Boolean(prev?.completed || won),
    bestDifficulty: nextBestDifficulty,
    bestSurvivorsPct: won
      ? Math.max(prev?.bestSurvivorsPct ?? 0, survivorsPct)
      : (prev?.bestSurvivorsPct ?? 0),
    bestDurationSeconds: nextBestDuration,
    attempts: (prev?.attempts ?? 0) + 1,
    victories: (prev?.victories ?? 0) + (won ? 1 : 0),
    lastPlayedAt: Date.now(),
  };

  return {
    ...records,
    [battleId]: updated,
  };
}

export function getHistoricalCompletionSummary(
  records: Record<string, HistoricalBattleRecord>,
): { completed: number; total: number; pct: number } {
  const total = HISTORICAL_BATTLE_DEFS.length;
  const completed = HISTORICAL_BATTLE_DEFS.filter((b) => records[b.id]?.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

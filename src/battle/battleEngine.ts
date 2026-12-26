import {
  BALANCE,
  DIFFICULTY_BY_ID,
  FORMATION_BY_ID,
  RANKS,
  TERRITORY_BY_ID,
  UNIT_BY_ID,
} from '@/core/dataRegistry';
import { clamp, nextRandom } from '@/core/rng';
import { findBattlePath, getTerrainAt } from './battlePathfinding';
import { computeFlankWaypoint, updateBattleAI } from './battleAI';
import {
  applyDeploymentPreset,
  assignFrontLineTargets,
  computeLineFormationSlots,
  isCavalryUnitType,
  isMountedOrBeastType,
  isSpearUnitType,
} from './armyDeployment';
import { hasActiveAbility, tickBattleAbilities } from './battleAbilities';
import { executeBattlePlansOnStart, getUnitPriorityWeight } from './battlePlan';
import {
  applyMoraleAndRouting,
  calculateMeleeDamage,
  calculateMissileDamage,
} from './combatResolver';
import { evaluateVictoryConditions } from '@/engine/victoryEngine';
import type {
  BattleEnvironmentThemeId,
  BattleResult,
  BattleState,
  BattleTerrainFeature,
  BattleUnit,
  CampaignState,
  DeploymentPresetId,
  FormationId,
  PendingBattleContext,
  TerrainType,
  UnitInstance,
  Vec2,
} from '@/core/types';

function createTerrainFeatures(
  terrain: TerrainType,
  seed: number,
  environmentTheme?: BattleEnvironmentThemeId,
): BattleTerrainFeature[] {
  const features: BattleTerrainFeature[] = [];
  let rng = seed;
  const rand = () => {
    const step = nextRandom(rng);
    rng = step.nextState;
    return step.value;
  };

  if (terrain === 'colina') {
    features.push(
      { id: 'hill_1', type: 'colina', x: 640, y: 310, radiusX: 165, radiusY: 115, elevation: 1.0 },
      { id: 'hill_2', type: 'colina', x: 980, y: 650, radiusX: 185, radiusY: 120, elevation: 0.9 },
      { id: 'forest_1', type: 'floresta', x: 780, y: 155, radiusX: 110, radiusY: 75, elevation: 0 },
      { id: 'forest_2', type: 'floresta', x: 840, y: 810, radiusX: 115, radiusY: 70, elevation: 0 },
    );
  } else if (terrain === 'floresta') {
    features.push(
      { id: 'forest_1', type: 'floresta', x: 680, y: 210, radiusX: 130, radiusY: 90, elevation: 0 },
      { id: 'forest_2', type: 'floresta', x: 900, y: 470, radiusX: 120, radiusY: 85, elevation: 0 },
      { id: 'forest_3', type: 'floresta', x: 720, y: 760, radiusX: 140, radiusY: 85, elevation: 0 },
      { id: 'hill_1', type: 'colina', x: 1090, y: 290, radiusX: 135, radiusY: 95, elevation: 0.8 },
    );
  } else if (environmentTheme === 'tunisia_steppe') {
    // Interior árido da Tunísia/Cartago/Judeia: zero rios, dunas/colinas, espinheiros e afloramentos areníticos
    features.push(
      { id: 'hill_1', type: 'colina', x: 690, y: 280, radiusX: 150, radiusY: 92, elevation: 0.85 },
      { id: 'hill_2', type: 'colina', x: 940, y: 675, radiusX: 155, radiusY: 96, elevation: 0.8 },
      { id: 'forest_1', type: 'floresta', x: 920, y: 210, radiusX: 105, radiusY: 68, elevation: 0 },
      { id: 'forest_2', type: 'floresta', x: 740, y: 785, radiusX: 110, radiusY: 70, elevation: 0 },
      { id: 'rock_1', type: 'rochedo', x: 820, y: 485, radiusX: 44, radiusY: 28, elevation: 0 },
    );
  } else if (environmentTheme === 'nile_delta') {
    // Planície aluvial do Nilo/Eufrates: rio contínuo largo com dois vaus e oásis de palmeiras
    features.push(
      { id: 'rio_1', type: 'rio', x: 800, y: 165, radiusX: 44, radiusY: 165, elevation: 0 },
      { id: 'vau_1', type: 'vau', x: 800, y: 345, radiusX: 54, radiusY: 62, elevation: 0 },
      { id: 'rio_2', type: 'rio', x: 800, y: 525, radiusX: 44, radiusY: 155, elevation: 0 },
      { id: 'vau_2', type: 'vau', x: 800, y: 695, radiusX: 54, radiusY: 62, elevation: 0 },
      { id: 'rio_3', type: 'rio', x: 800, y: 855, radiusX: 44, radiusY: 145, elevation: 0 },
      { id: 'forest_1', type: 'floresta', x: 965, y: 205, radiusX: 115, radiusY: 72, elevation: 0 },
    );
  } else {
    features.push(
      { id: 'hill_1', type: 'colina', x: 560, y: 270, radiusX: 140, radiusY: 90, elevation: 0.85 },
      { id: 'forest_1', type: 'floresta', x: 950, y: 195, radiusX: 110, radiusY: 70, elevation: 0 },
      { id: 'rio_1', type: 'rio', x: 800, y: 290, radiusX: 38, radiusY: 205, elevation: 0 },
      { id: 'rio_2', type: 'rio', x: 800, y: 690, radiusX: 38, radiusY: 210, elevation: 0 },
      { id: 'vau_1', type: 'vau', x: 800, y: 485, radiusX: 48, radiusY: 65, elevation: 0 },
    );
  }

  // Pequena variação orgânica
  if (rand() > 0.5 && environmentTheme !== 'tunisia_steppe') {
    features.push({
      id: 'rock_1',
      type: 'rochedo',
      x: 790 + (rand() - 0.5) * 180,
      y: 840,
      radiusX: 42,
      radiusY: 28,
      elevation: 0,
    });
  }

  return features;
}

export function buildBattleUnit(
  unit: UnitInstance,
  side: 'player' | 'enemy',
  factionId: BattleUnit['factionId'],
  x: number,
  y: number,
  rankMoraleBonus: number,
  isGarrison = false,
  sourceArmyId?: string,
  customName?: string,
): BattleUnit {
  const def = UNIT_BY_ID[unit.typeId];
  const formation: FormationId = isMountedOrBeastType(unit.typeId)
    ? 'cunha'
    : isSpearUnitType(unit.typeId)
      ? 'falange'
      : 'linha';

  return {
    id: `${side}_${unit.id}`,
    sourceUnitId: unit.id,
    sourceArmyId,
    name: isGarrison ? `Guarnição de ${def.name}` : (customName ?? def.name),
    typeId: unit.typeId,
    factionId,
    side,
    x,
    y,
    targetX: x,
    targetY: y,
    waypoints: [],
    facing: side === 'player' ? 0 : Math.PI,
    soldiers: unit.soldiers,
    initialSoldiers: unit.soldiers,
    maxSoldiers: unit.maxSoldiers,
    visualSoldiers: def.visualSoldiers,
    attack: def.attack,
    defense: def.defense,
    speed: def.speed,
    discipline: def.discipline,
    morale: clamp(unit.morale + rankMoraleBonus, 25, 100),
    maxMorale: clamp(def.morale + 10 + rankMoraleBonus, 60, 115),
    fatigue: unit.fatigue,
    experience: unit.experience,
    range: def.range,
    formation,
    order: 'defend',
    targetUnitId: null,
    attackCooldown: 0,
    isRouting: false,
    isRetreated: false,
    isDestroyed: false,
    isEngaged: false,
    isCharging: false,
    kills: 0,
    lastHitAngle: null,
    lastHitTimer: 0,
    animPhase: Math.random() * Math.PI * 2,
    isGarrison,
    desiredFacing: side === 'player' ? 0 : Math.PI,
    groupMoveSpeed: null,
    abilityCooldowns: {},
    activeAbilities: [],
  };
}

export function createBattleState(
  campaign: CampaignState,
  context: PendingBattleContext,
  defaultSpeed: 1 | 2 | 3 = 1,
): BattleState {
  const territoryDef = TERRITORY_BY_ID[context.territoryId];
  const territoryState = campaign.territories[context.territoryId];
  const diff = DIFFICULTY_BY_ID[campaign.difficulty];
  const rank = RANKS.find((r) => r.id === campaign.politics.rankId) ?? RANKS[0];

  const attackerArmy = campaign.armies[context.attackerArmyId];
  const rawDefenderIds =
    context.defenderArmyIds && context.defenderArmyIds.length > 0
      ? context.defenderArmyIds
      : context.defenderArmyId
        ? [context.defenderArmyId]
        : [];
  const defenderArmies = rawDefenderIds
    .map((id) => campaign.armies[id])
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const playerArmies = context.isPlayerAttacker ? (attackerArmy ? [attackerArmy] : []) : defenderArmies;
  const enemyArmies = context.isPlayerAttacker ? defenderArmies : (attackerArmy ? [attackerArmy] : []);
  const playerFaction = context.isPlayerAttacker ? context.attackerFactionId : context.defenderFactionId;
  const enemyFaction = context.isPlayerAttacker ? context.defenderFactionId : context.attackerFactionId;

  const units: BattleUnit[] = [];
  const fieldW = BALANCE.battle.fieldWidth;
  const fieldH = BALANCE.battle.fieldHeight;

  type SourcedUnit = { unit: UnitInstance; armyId?: string; isGarrison?: boolean };
  let pSourceUnits: SourcedUnit[] = playerArmies.flatMap((a) =>
    a.units.map((unit) => ({ unit, armyId: a.id })),
  );
  if (!context.isPlayerAttacker && territoryState && pSourceUnits.length === 0) {
    pSourceUnits.push({
      isGarrison: true,
      unit: {
        id: `garr_rome_${context.territoryId}`,
        typeId: 'lanceiros',
        soldiers: Math.max(80, Math.round(territoryState.garrisonPower * 0.8)),
        maxSoldiers: 140,
        experience: 1,
        morale: 76,
        fatigue: 0,
      },
    });
  }
  if (pSourceUnits.length > 12) {
    pSourceUnits = [...pSourceUnits].sort((a, b) => b.unit.soldiers - a.unit.soldiers).slice(0, 12);
  }

  pSourceUnits.forEach(({ unit: u, armyId, isGarrison }) => {
    units.push(buildBattleUnit(u, 'player', playerFaction, 360, fieldH / 2, rank.moraleBonus, Boolean(isGarrison), armyId));
  });

  let eSourceUnits: SourcedUnit[] = enemyArmies.flatMap((a) =>
    a.units.map((unit) => ({ unit, armyId: a.id })),
  );
  if (eSourceUnits.length > 12) {
    eSourceUnits = [...eSourceUnits].sort((a, b) => b.unit.soldiers - a.unit.soldiers).slice(0, 12);
  }
  if (context.isPlayerAttacker && territoryState && eSourceUnits.length < 12) {
    // Adiciona guarnição local quando o jogador ataca uma província
    eSourceUnits.push({
      isGarrison: true,
      unit: {
        id: `garr_enemy_${context.territoryId}`,
        typeId:
          enemyFaction === 'rome'
            ? 'legionarios'
            : enemyFaction === 'seleucid'
              ? 'infantaria_pesada'
              : enemyFaction === 'gaul'
                ? 'infantaria_leve'
                : 'lanceiros',
        soldiers: Math.max(60, Math.min(150, Math.round(territoryState.garrisonPower * 0.65))),
        maxSoldiers: 140,
        experience: 0,
        morale: 70,
        fatigue: 0,
      },
    });
  }

  eSourceUnits.forEach(({ unit: u, armyId, isGarrison }) => {
    const isGarr = Boolean(isGarrison) || u.id.startsWith('garr_');
    units.push(buildBattleUnit(u, 'enemy', enemyFaction, fieldW - 360, fieldH / 2, 0, isGarr, armyId));
  });

  const bestPlayerSkill = playerArmies.reduce((m, a) => Math.max(m, a.general.commandSkill), 2);
  const bestEnemySkill = enemyArmies.reduce((m, a) => Math.max(m, a.general.commandSkill), 2);

  const battle: BattleState = {
    id: context.id,
    context,
    territoryName: territoryDef?.name ?? context.territoryId,
    terrain: territoryDef?.terrain ?? 'planicie',
    biome: territoryDef?.biome ?? 'mediterranean',
    treeStyle: territoryDef?.treeStyle ?? 'cypress',
    environmentTheme: territoryDef?.environmentTheme,
    weather: context.weather,
    phase: 'deployment',
    paused: false,
    speedMultiplier: defaultSpeed,
    elapsedTime: 0,
    fieldWidth: fieldW,
    fieldHeight: fieldH,
    features: createTerrainFeatures(
      territoryDef?.terrain ?? 'planicie',
      context.seed,
      territoryDef?.environmentTheme,
    ),
    playerCommanderSkill: bestPlayerSkill,
    enemyCommanderSkill: bestEnemySkill,
    playerCombatMod: diff.playerCombatMod,
    enemyCombatMod: diff.aiCombatMod,
    units,
    projectiles: [],
    flashes: [],
    aiDecisionTimer: 0,
    rngState: context.seed,
    result: null,
    formationLock: true,
    deploymentPreset: 'acies',
    playerHornCooldown: 0,
    enemyHornCooldown: 0,
    openingDoctrine: 'custom',
    armStrategies: { infantry: null, cavalry: null, ranged: null },
  };

  applyDeploymentPreset(battle, 'player', 'acies');
  const enemyPreset: DeploymentPresetId =
    enemyFaction === 'macedon' || enemyFaction === 'seleucid'
      ? 'falange_cerrada'
      : enemyFaction === 'carthage'
        ? 'meia_lua'
        : 'acies';
  applyDeploymentPreset(battle, 'enemy', enemyPreset);

  return battle;
}

export function startBattleCombat(battle: BattleState): void {
  if (battle.phase === 'deployment') {
    battle.phase = 'active';
    battle.paused = false;
    executeBattlePlansOnStart(battle);
    updateBattleAI(battle);
  }
}

export function applyPlayerDeploymentPreset(
  battle: BattleState,
  preset: DeploymentPresetId,
): void {
  if (battle.phase !== 'deployment') return;
  battle.deploymentPreset = preset;
  battle.openingDoctrine = 'custom';
  applyDeploymentPreset(battle, 'player', preset);
}

export function toggleBattleFormationLock(battle: BattleState): boolean {
  battle.formationLock = !battle.formationLock;
  if (!battle.formationLock) {
    for (const u of battle.units) {
      if (u.side === 'player') u.groupMoveSpeed = null;
    }
  }
  return battle.formationLock;
}

function getEffectiveMoveSpeed(battle: BattleState, unit: BattleUnit): number {
  const fDef = FORMATION_BY_ID[unit.formation];
  const terrain = getTerrainAt(battle.features, unit.x, unit.y);
  return unit.speed * fDef.speedMod * (1 / Math.max(1, terrain.cost * 0.85));
}

export function moveDeploymentUnit(battle: BattleState, unitId: string, x: number, y: number): void {
  if (battle.phase !== 'deployment') return;
  const unit = battle.units.find((u) => u.id === unitId && u.side === 'player');
  if (!unit) return;
  unit.x = clamp(x, 80, 560);
  unit.y = clamp(y, 145, battle.fieldHeight - 215);
  unit.targetX = unit.x;
  unit.targetY = unit.y;
}

export function setUnitsFormation(battle: BattleState, unitIds: string[], formation: FormationId): void {
  for (const unit of battle.units) {
    if (unitIds.includes(unit.id) && !unit.isDestroyed && !unit.isRetreated && !unit.isRouting) {
      unit.formation = formation;
    }
  }
}

export function issueLineMoveOrder(
  battle: BattleState,
  unitIds: string[],
  start: Vec2,
  end: Vec2,
): void {
  const activeUnits = unitIds
    .map((id) => battle.units.find((bu) => bu.id === id))
    .filter(
      (u): u is BattleUnit =>
        Boolean(u && u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting),
    );
  if (activeUnits.length === 0) return;

  const bounds =
    battle.phase === 'deployment'
      ? { minX: 85, maxX: 550, minY: 145, maxY: battle.fieldHeight - 215 }
      : { minX: 60, maxX: battle.fieldWidth - 60, minY: 70, maxY: battle.fieldHeight - 70 };

  const slots = computeLineFormationSlots(activeUnits, start, end, bounds);
  const syncSpeed =
    battle.phase === 'active' && battle.formationLock && activeUnits.length > 1
      ? Math.min(...activeUnits.map((u) => getEffectiveMoveSpeed(battle, u)))
      : null;

  for (const slot of slots) {
    const unit = activeUnits.find((u) => u.id === slot.unitId);
    if (!unit) continue;
    if (battle.phase === 'deployment') {
      unit.x = slot.x;
      unit.y = slot.y;
      unit.targetX = slot.x;
      unit.targetY = slot.y;
      unit.facing = slot.facing;
      unit.desiredFacing = slot.facing;
      unit.waypoints = [];
      unit.groupMoveSpeed = null;
    } else {
      unit.order = 'move';
      unit.targetUnitId = null;
      unit.isCharging = false;
      unit.planDelayRemaining = 0;
      unit.guardFlank = false;
      unit.targetX = slot.x;
      unit.targetY = slot.y;
      unit.desiredFacing = slot.facing;
      unit.groupMoveSpeed = syncSpeed;
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: slot.x,
        y: slot.y,
      });
    }
  }
}

export function issueMoveOrder(battle: BattleState, unitIds: string[], x: number, y: number): void {
  const activeUnits = unitIds
    .map((id) => battle.units.find((bu) => bu.id === id))
    .filter(
      (u): u is BattleUnit =>
        Boolean(u && u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting),
    );
  if (activeUnits.length === 0) return;

  const targetX = clamp(x, 60, battle.fieldWidth - 60);
  const targetY = clamp(y, 70, battle.fieldHeight - 70);

  if (activeUnits.length === 1) {
    const unit = activeUnits[0];
    unit.order = 'move';
    unit.targetUnitId = null;
    unit.isCharging = false;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.targetX = targetX;
    unit.targetY = targetY;
    unit.desiredFacing = Math.atan2(targetY - unit.y, targetX - unit.x);
    unit.groupMoveSpeed = null;
    unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
      x: targetX,
      y: targetY,
    });
    return;
  }

  const cx = activeUnits.reduce((s, u) => s + u.x, 0) / activeUnits.length;
  const cy = activeUnits.reduce((s, u) => s + u.y, 0) / activeUnits.length;
  const maxDistToCentroid = activeUnits.reduce(
    (m, u) => Math.max(m, Math.hypot(u.x - cx, u.y - cy)),
    0,
  );
  const syncSpeed = battle.formationLock
    ? Math.min(...activeUnits.map((u) => getEffectiveMoveSpeed(battle, u)))
    : null;
  const marchAngle = Math.atan2(targetY - cy, targetX - cx);

  if (battle.formationLock && maxDistToCentroid <= 280) {
    for (const unit of activeUnits) {
      const gx = clamp(targetX + (unit.x - cx), 60, battle.fieldWidth - 60);
      const gy = clamp(targetY + (unit.y - cy), 70, battle.fieldHeight - 70);
      unit.order = 'move';
      unit.targetUnitId = null;
      unit.isCharging = false;
      unit.planDelayRemaining = 0;
      unit.guardFlank = false;
      unit.targetX = gx;
      unit.targetY = gy;
      unit.desiredFacing = marchAngle;
      unit.groupMoveSpeed = syncSpeed;
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: gx,
        y: gy,
      });
    }
    return;
  }

  // Unidades dispersas ou sem bloqueio de formação: reestruturar em linha perpendicular à marcha
  const tx = -Math.sin(marchAngle);
  const ty = Math.cos(marchAngle);
  const halfSpan = ((activeUnits.length - 1) * 56) / 2;
  const lineStart = { x: targetX - tx * halfSpan, y: targetY - ty * halfSpan };
  const lineEnd = { x: targetX + tx * halfSpan, y: targetY + ty * halfSpan };
  const slots = computeLineFormationSlots(activeUnits, lineStart, lineEnd);

  for (const slot of slots) {
    const unit = activeUnits.find((u) => u.id === slot.unitId);
    if (!unit) continue;
    unit.order = 'move';
    unit.targetUnitId = null;
    unit.isCharging = false;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.targetX = slot.x;
    unit.targetY = slot.y;
    unit.desiredFacing = marchAngle;
    unit.groupMoveSpeed = syncSpeed;
    unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
      x: slot.x,
      y: slot.y,
    });
  }
}

export function issueAttackOrder(battle: BattleState, unitIds: string[], targetUnitId: string, isCharge = false): void {
  const target = battle.units.find((u) => u.id === targetUnitId && !u.isDestroyed && !u.isRetreated);
  if (!target) return;
  for (const id of unitIds) {
    const unit = battle.units.find((u) => u.id === id);
    if (!unit || unit.side !== 'player' || unit.isDestroyed || unit.isRetreated || unit.isRouting) continue;
    unit.order = isCharge ? 'charge' : 'attack';
    unit.targetUnitId = target.id;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.groupMoveSpeed = null;
    unit.desiredFacing = null;
    unit.isCharging = isCharge && isMountedOrBeastType(unit.typeId);
    if (isCharge && isCavalryUnitType(unit.typeId)) unit.formation = 'cunha';
    if (unit.range === 0) {
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: target.x,
        y: target.y,
      });
    }
  }
}

export function issueAttackNearestOrder(battle: BattleState, unitIds: string[]): void {
  const enemies = battle.units.filter((u) => u.side === 'enemy' && !u.isDestroyed && !u.isRetreated);
  if (enemies.length === 0) return;

  const activeUnits = unitIds
    .map((id) => battle.units.find((bu) => bu.id === id))
    .filter(
      (u): u is BattleUnit =>
        Boolean(u && u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting),
    );
  if (activeUnits.length === 0) return;

  const meleeUnits = activeUnits.filter((u) => u.range === 0);
  const rangedUnits = activeUnits.filter((u) => u.range > 0);

  if (meleeUnits.length > 0) {
    const targetMap = assignFrontLineTargets(meleeUnits, enemies);
    const syncSpeed =
      battle.formationLock && meleeUnits.length > 1
        ? Math.min(...meleeUnits.map((u) => getEffectiveMoveSpeed(battle, u)))
        : null;

    for (const unit of meleeUnits) {
      const chosen = targetMap.get(unit.id) ?? enemies[0];
      const shouldCharge = !syncSpeed && isMountedOrBeastType(unit.typeId);
      unit.order = shouldCharge ? 'charge' : 'attack';
      unit.targetUnitId = chosen.id;
      unit.isCharging = shouldCharge;
      unit.planDelayRemaining = 0;
      unit.guardFlank = false;
      unit.desiredFacing = null;
      unit.groupMoveSpeed = syncSpeed;
      if (shouldCharge && isCavalryUnitType(unit.typeId)) unit.formation = 'cunha';
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: chosen.x,
        y: chosen.y,
      });
    }
  }

  for (const unit of rangedUnits) {
    let nearest = enemies[0];
    let bestD = Math.hypot(unit.x - nearest.x, unit.y - nearest.y);
    for (const e of enemies) {
      const d = Math.hypot(unit.x - e.x, unit.y - e.y);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    unit.order = 'attack';
    unit.targetUnitId = nearest.id;
    unit.isCharging = false;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.desiredFacing = null;
    unit.groupMoveSpeed = null;
    unit.waypoints = [];
  }
}

export function issueDefendOrder(battle: BattleState, unitIds: string[]): void {
  for (const id of unitIds) {
    const unit = battle.units.find((u) => u.id === id);
    if (!unit || unit.side !== 'player' || unit.isDestroyed || unit.isRetreated || unit.isRouting) continue;
    unit.order = 'defend';
    unit.targetUnitId = null;
    unit.waypoints = [];
    unit.isCharging = false;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.groupMoveSpeed = null;
    unit.desiredFacing = null;
    if (unit.range === 0 && unit.formation !== 'falange' && unit.formation !== 'orbis' && unit.formation !== 'testudo') {
      unit.formation = 'defensiva';
    }
  }
}

export function issueFlankOrder(battle: BattleState, unitIds: string[]): void {
  const enemies = battle.units.filter((u) => u.side === 'enemy' && !u.isDestroyed && !u.isRetreated);
  if (enemies.length === 0) return;
  const target = enemies[0];
  for (const id of unitIds) {
    const unit = battle.units.find((u) => u.id === id);
    if (!unit || unit.side !== 'player' || unit.isDestroyed || unit.isRetreated || unit.isRouting) continue;
    const flankPt = computeFlankWaypoint(unit, target, battle.fieldWidth, battle.fieldHeight);
    unit.order = 'flank';
    unit.targetUnitId = target.id;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.groupMoveSpeed = null;
    unit.desiredFacing = null;
    unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, flankPt);
  }
}

export function issueRetreatOrder(battle: BattleState, unitIds: string[]): void {
  for (const id of unitIds) {
    const unit = battle.units.find((u) => u.id === id);
    if (!unit || unit.side !== 'player' || unit.isDestroyed || unit.isRetreated) continue;
    unit.order = 'retreat';
    unit.isRouting = false;
    unit.isCharging = false;
    unit.planDelayRemaining = 0;
    unit.guardFlank = false;
    unit.targetUnitId = null;
    unit.groupMoveSpeed = null;
    unit.desiredFacing = null;
    unit.waypoints = [{ x: 16, y: clamp(unit.y, 100, battle.fieldHeight - 100) }];
  }
}

export function finishBattle(battle: BattleState, forcedWinner?: 'player' | 'enemy'): BattleResult {
  const playerUnits = battle.units.filter((u) => u.side === 'player');
  const enemyUnits = battle.units.filter((u) => u.side === 'enemy');

  const pActive = playerUnits.filter((u) => !u.isDestroyed && !u.isRouting && !u.isRetreated);
  const eActive = enemyUnits.filter((u) => !u.isDestroyed && !u.isRouting && !u.isRetreated);

  const winnerSide: 'player' | 'enemy' =
    forcedWinner ?? (eActive.length === 0 ? 'player' : pActive.length === 0 ? 'enemy' : 'player');
  const playerWon = winnerSide === 'player';

  const playerInitial = playerUnits.reduce((s, u) => s + u.initialSoldiers, 0);
  const playerSurvivors = playerUnits.reduce((s, u) => s + Math.max(0, Math.round(u.soldiers)), 0);
  const enemyInitial = enemyUnits.reduce((s, u) => s + u.initialSoldiers, 0);
  const enemySurvivors = enemyUnits.reduce((s, u) => s + Math.max(0, Math.round(u.soldiers)), 0);

  const playerLosses = Math.max(0, playerInitial - playerSurvivors);
  const enemyLosses = Math.max(0, enemyInitial - enemySurvivors);

  const xpGained = playerWon ? Math.max(1, Math.round(enemyLosses / 260)) : 0;
  const lootCaptured = playerWon ? Math.round(120 + enemyLosses * 0.65) : 0;

  const result: BattleResult = {
    battleId: battle.id,
    territoryId: battle.context.territoryId,
    territoryName: battle.territoryName,
    winnerSide,
    playerWon,
    playerLosses,
    playerSurvivors,
    enemyLosses,
    enemySurvivors,
    xpGained,
    lootCaptured,
    territoryConquered: playerWon && battle.context.isPlayerAttacker,
    territoryLost: !playerWon && !battle.context.isPlayerAttacker,
    isPlayerAttacker: battle.context.isPlayerAttacker,
    survivingPlayerUnits: playerUnits
      .filter((u) => !u.isDestroyed && u.soldiers >= 1)
      .map((u) => ({
        sourceUnitId: u.sourceUnitId,
        sourceArmyId: u.sourceArmyId,
        soldiers: Math.max(1, Math.round(u.soldiers)),
        experience: Math.min(5, u.experience + (u.kills >= 20 || playerWon ? 1 : 0)),
        morale: clamp(Math.round(u.morale), 35, 100),
      })),
    survivingEnemyUnits: enemyUnits
      .filter((u) => !u.isGarrison && !u.isDestroyed && u.soldiers >= 1)
      .map((u) => ({
        sourceUnitId: u.sourceUnitId,
        sourceArmyId: u.sourceArmyId,
        soldiers: Math.max(1, Math.round(u.soldiers)),
        experience: Math.min(5, u.experience + (!playerWon ? 1 : 0)),
        morale: clamp(Math.round(u.morale), 30, 100),
      })),
    context: battle.context,
    durationSeconds: Math.round(battle.elapsedTime),
    playerRoutedCount: playerUnits.filter((u) => u.isRouting).length,
    playerRetreatedCount: playerUnits.filter((u) => u.isRetreated).length,
    enemyRoutedCount: enemyUnits.filter((u) => u.isRouting).length,
    deployedPlayerUnitIds: playerUnits.filter((u) => !u.isGarrison).map((u) => u.sourceUnitId),
    deployedEnemyUnitIds: enemyUnits.filter((u) => !u.isGarrison).map((u) => u.sourceUnitId),
    historicalBattleId: battle.historicalMeta?.id,
    historicalMeta: battle.historicalMeta,
    playerInitialSoldiers: playerInitial,
  };

  battle.phase = 'finished';
  battle.result = result;
  return result;
}

export interface BattleSimOptions {
  disableAI?: boolean;
  disableCombat?: boolean;
}

/** Avança a simulação tática em tempo real por `rawDt` segundos. */
export function stepBattleSimulation(
  battle: BattleState,
  rawDt: number,
  simOptions?: BattleSimOptions,
): void {
  if (battle.phase !== 'active' || battle.paused) return;
  const disableAI = Boolean(simOptions?.disableAI);
  const disableCombat = Boolean(simOptions?.disableCombat);
  const dt = clamp(rawDt, 0.001, 0.05) * battle.speedMultiplier;
  battle.elapsedTime += dt;

  // Atualizar timers de flashes de combate e habilidades táticas
  battle.flashes = battle.flashes
    .map((f) => ({ ...f, timer: f.timer - dt }))
    .filter((f) => f.timer > 0);
  tickBattleAbilities(battle, dt);

  // Atualizar IA periodicamente
  if (!disableAI) {
    battle.aiDecisionTimer -= dt;
    if (battle.aiDecisionTimer <= 0) {
      battle.aiDecisionTimer = 0.85;
      updateBattleAI(battle);
    }
  }

  // Limpar engajamento antes de recalcular
  for (const unit of battle.units) {
    unit.isEngaged = false;
    if (unit.lastHitTimer > 0) unit.lastHitTimer = Math.max(0, unit.lastHitTimer - dt);
    if (unit.attackCooldown > 0) unit.attackCooldown = Math.max(0, unit.attackCooldown - dt);
  }

  const aliveUnits = battle.units.filter((u) => !u.isDestroyed && !u.isRetreated);

  // Movimento, combate e projéteis
  for (const unit of aliveUnits) {
    const fDef = FORMATION_BY_ID[unit.formation];
    const terrain = getTerrainAt(battle.features, unit.x, unit.y);
    const weatherFatigue = battle.weather === 'chuva' ? 1.25 : 1.0;

    // Fuga por quebra de moral
    if (unit.isRouting) {
      const retreatX = unit.side === 'player' ? -30 : battle.fieldWidth + 30;
      const dx = retreatX - unit.x;
      const dir = Math.sign(dx || (unit.side === 'player' ? -1 : 1));
      unit.x += dir * unit.speed * 1.15 * dt;
      unit.facing = dir >= 0 ? 0 : Math.PI;
      unit.animPhase += dt * 11;
      if (unit.x <= 12 || unit.x >= battle.fieldWidth - 12) {
        unit.isRetreated = true;
      }
      continue;
    }

    // Retirada tática ordenada (pode ser cancelada por nova ordem antes de cruzar a borda)
    if (unit.order === 'retreat') {
      const retreatX = unit.side === 'player' ? -30 : battle.fieldWidth + 30;
      const dx = retreatX - unit.x;
      const dir = Math.sign(dx || (unit.side === 'player' ? -1 : 1));
      unit.x += dir * unit.speed * 1.05 * dt;
      unit.facing = dir >= 0 ? 0 : Math.PI;
      unit.fatigue = clamp(unit.fatigue + 1.0 * weatherFatigue * dt, 0, 100);
      unit.animPhase += dt * 9;
      if (unit.x <= 12 || unit.x >= battle.fieldWidth - 12) {
        unit.isRetreated = true;
      }
      continue;
    }

    // Reserva temporizada do plano pré-batalha (libera se inimigo se aproximar a < 130px)
    let isHoldingReserve = false;
    if ((unit.planDelayRemaining ?? 0) > 0) {
      const threatNear = aliveUnits.some(
        (e) => e.side !== unit.side && !e.isRouting && Math.hypot(e.x - unit.x, e.y - unit.y) < 130,
      );
      if (threatNear) {
        unit.planDelayRemaining = 0;
      } else {
        unit.planDelayRemaining = Math.max(0, (unit.planDelayRemaining ?? 0) - dt);
        isHoldingReserve = true;
      }
    }

    // Buscar alvo caso ordem seja attack/charge/flank/defend
    let target: BattleUnit | undefined;
    if (unit.targetUnitId) {
      target = aliveUnits.find((u) => u.id === unit.targetUnitId && !u.isRouting);
      if (!target) {
        target = aliveUnits.find((u) => u.id === unit.targetUnitId);
      }
    }

    // Guarda de flanco: intercepta cavalaria inimiga a <= 280px ou qualquer ameaça a <= 160px
    let isInterceptingFlank = false;
    if (!target && unit.guardFlank && unit.waypoints.length === 0) {
      const enemies = aliveUnits.filter((u) => u.side !== unit.side && !u.isRouting);
      let threat: BattleUnit | undefined;
      let bestThreatD = Infinity;
      for (const e of enemies) {
        const d = Math.hypot(unit.x - e.x, unit.y - e.y);
        const isCavThreat = isMountedOrBeastType(e.typeId) && d <= 280;
        const isCloseThreat = d <= 160;
        if ((isCavThreat || isCloseThreat) && d < bestThreatD) {
          bestThreatD = d;
          threat = e;
        }
      }
      if (threat) {
        target = threat;
        isInterceptingFlank = true;
      }
    }

    const canAcquireAutoTarget =
      !disableCombat &&
      (unit.order === 'attack' ||
        unit.order === 'defend' ||
        unit.order === 'charge' ||
        (unit.order === 'flank' && unit.waypoints.length === 0));

    if (!target && canAcquireAutoTarget) {
      const enemies = aliveUnits.filter((u) => u.side !== unit.side && !u.isRouting);
      const pool = enemies.length > 0 ? enemies : aliveUnits.filter((u) => u.side !== unit.side);
      if (pool.length > 0) {
        let best = pool[0];
        let bestD = Math.hypot(unit.x - best.x, unit.y - best.y);

        if (unit.targetPriority === 'high_value') {
          let bestScore = -Infinity;
          for (const e of pool) {
            const d = Math.hypot(unit.x - e.x, unit.y - e.y);
            const inRangeBonus = unit.range > 0 && d <= unit.range ? 60 : 0;
            const score = getUnitPriorityWeight(e.typeId) + inRangeBonus - d * 0.08;
            if (score > bestScore) {
              bestScore = score;
              best = e;
              bestD = d;
            }
          }
        } else {
          for (const e of pool) {
            const d = Math.hypot(unit.x - e.x, unit.y - e.y);
            if (d < bestD) {
              bestD = d;
              best = e;
            }
          }
        }

        if (
          unit.order !== 'defend' ||
          (unit.range > 0 && bestD <= unit.range) ||
          bestD < 82
        ) {
          target = best;
        }
      }
    }

    // Combate à distância (arqueiros, auxiliares, máquinas de cerco)
    if (!disableCombat && unit.range > 0 && target && Math.hypot(target.x - unit.x, target.y - unit.y) <= unit.range) {
      unit.facing = Math.atan2(target.y - unit.y, target.x - unit.x);
      if (unit.attackCooldown <= 0) {
        unit.attackCooldown = unit.typeId === 'maquinas_cerco' ? 2.8 : 1.75;
        const dmg = calculateMissileDamage(battle, unit, target);
        const isFire = hasActiveAbility(unit, 'flechas_incendiarias');
        const kind =
          unit.typeId === 'maquinas_cerco'
            ? isFire
              ? 'fire_stone'
              : 'stone'
            : unit.typeId === 'auxiliares'
              ? 'javelin'
              : isFire
                ? 'fire_arrow'
                : 'arrow';
        battle.projectiles.push({
          id: `proj_${battle.elapsedTime}_${unit.id}_${battle.projectiles.length}`,
          side: unit.side,
          startX: unit.x,
          startY: unit.y,
          x: unit.x,
          y: unit.y,
          targetX: target.x,
          targetY: target.y,
          targetUnitId: target.id,
          progress: 0,
          speed: unit.typeId === 'maquinas_cerco' ? 1.05 : unit.typeId === 'auxiliares' ? 2.1 : 1.9,
          damage: dmg,
          arcHeight: unit.typeId === 'maquinas_cerco' ? 95 : unit.typeId === 'auxiliares' ? 34 : 52,
          kind,
        });
        unit.fatigue = clamp(unit.fatigue + 1.2 * weatherFatigue, 0, 100);
      }
      if (unit.order !== 'move') continue;
    }

    if (isHoldingReserve) {
      unit.fatigue = Math.max(0, unit.fatigue - 2.0 * dt);
      unit.animPhase += dt * 1.4;
      continue;
    }

    // Combate corpo a corpo se próximo do inimigo
    if (!disableCombat && target && unit.range === 0) {
      const d = Math.hypot(target.x - unit.x, target.y - unit.y);
      if (d <= 60) {
        unit.isEngaged = true;
        target.isEngaged = true;
        unit.groupMoveSpeed = null;
        unit.facing = Math.atan2(target.y - unit.y, target.x - unit.x);

        const calc = calculateMeleeDamage(battle, unit, target, dt);
        const canEmitFlash = target.lastHitTimer <= 0;
        target.soldiers = Math.max(0, target.soldiers - calc.casualties);
        unit.kills += calc.casualties;
        target.lastHitAngle = calc.angle;
        if (canEmitFlash) {
          target.lastHitTimer = 0.65;
        }
        unit.fatigue = clamp(unit.fatigue + 3.2 * weatherFatigue * dt, 0, 100);

        if (unit.isCharging) {
          unit.isCharging = false;
          if (battle.flashes.length < 16) {
            battle.flashes.push({
              x: target.x,
              y: target.y - 16,
              timer: 0.75,
              label: 'CARGA!',
              color: '#E7C96E',
            });
          }
        } else if (canEmitFlash && calc.angle === 'rear' && battle.flashes.length < 16) {
          battle.flashes.push({
            x: target.x,
            y: target.y - 18,
            timer: 0.55,
            label: 'RETAGUARDA',
            color: '#FF7058',
          });
        } else if (canEmitFlash && calc.angle === 'flank' && battle.flashes.length < 16) {
          battle.flashes.push({
            x: target.x,
            y: target.y - 18,
            timer: 0.5,
            label: 'FLANCO',
            color: '#F2B84B',
          });
        }

        applyMoraleAndRouting(target, calc.moraleDamage, dt);

        if (target.soldiers <= 0.5) {
          target.soldiers = 0;
          target.isDestroyed = true;
          target.isRouting = false;
          // Queda de aliado abala moral próxima
          for (const ally of aliveUnits) {
            if (ally.side === target.side && !ally.isDestroyed && Math.hypot(ally.x - target.x, ally.y - target.y) < 220) {
              applyMoraleAndRouting(ally, 8, dt);
            }
          }
        }
        continue;
      }
    }

    // Deslocamento ao longo dos waypoints ou em direção ao alvo
    let dest: Vec2 | null = null;
    if (unit.waypoints.length > 0) {
      dest = unit.waypoints[0];
      if (Math.hypot(dest.x - unit.x, dest.y - unit.y) < 18) {
        unit.waypoints.shift();
        dest = unit.waypoints[0] ?? null;
      }
    } else if (
      target &&
      (unit.order === 'attack' ||
        unit.order === 'charge' ||
        unit.order === 'flank' ||
        isInterceptingFlank)
    ) {
      dest = { x: target.x, y: target.y };
      if (unit.order === 'flank' && Math.hypot(target.x - unit.x, target.y - unit.y) < 85) {
        unit.order = 'attack';
      }
    }

    if (dest) {
      if (
        unit.groupMoveSpeed != null &&
        (unit.isEngaged ||
          unit.isRouting ||
          (target && Math.hypot(target.x - unit.x, target.y - unit.y) < 95))
      ) {
        unit.groupMoveSpeed = null;
      }
      const dx = dest.x - unit.x;
      const dy = dest.y - unit.y;
      const distLen = Math.hypot(dx, dy);
      if (distLen > 2) {
        let abilitySpeedMod = 1.0;
        if (hasActiveAbility(unit, 'grito_guerra')) abilitySpeedMod *= 1.16;
        if (hasActiveAbility(unit, 'investida_trovao')) abilitySpeedMod *= 1.32;
        if (hasActiveAbility(unit, 'muralha_ferro')) abilitySpeedMod *= 0.65;

        const rawSpeed =
          unit.speed * fDef.speedMod * abilitySpeedMod * (1 / Math.max(1, terrain.cost * 0.85));
        const moveSpeed =
          unit.groupMoveSpeed != null ? Math.min(rawSpeed, unit.groupMoveSpeed) : rawSpeed;
        const step = Math.min(distLen, moveSpeed * dt);
        unit.x += (dx / distLen) * step;
        unit.y += (dy / distLen) * step;
        unit.facing = Math.atan2(dy, dx);
        unit.fatigue = clamp(unit.fatigue + (unit.isCharging ? 4.5 : 1.4) * weatherFatigue * dt, 0, 100);
        unit.animPhase += dt * (moveSpeed / 12);
      }
    } else {
      if (unit.order === 'move' && unit.waypoints.length === 0 && !unit.isEngaged) {
        unit.groupMoveSpeed = null;
        if (unit.desiredFacing != null) {
          let diff = unit.desiredFacing - unit.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.min(Math.abs(diff), 6 * dt);
          unit.facing += Math.sign(diff) * turn;
        }
      }
      unit.fatigue = Math.max(0, unit.fatigue - 2.0 * dt);
      unit.animPhase += dt * 1.4;
    }

    unit.x = clamp(unit.x, 42, battle.fieldWidth - 42);
    unit.y = clamp(unit.y, 48, battle.fieldHeight - 48);
  }

  // Separação suave entre unidades (permite alinhamento ombro a ombro sem repulsão caótica)
  for (let i = 0; i < aliveUnits.length; i++) {
    for (let j = i + 1; j < aliveUnits.length; j++) {
      const a = aliveUnits[i];
      const b = aliveUnits[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minDist = a.side === b.side ? 44 : 42;
      if (d > 0.01 && d < minDist) {
        const strength = a.isEngaged && b.isEngaged ? 0.16 : 0.24;
        const push = (minDist - d) * strength;
        const nx = dx / d;
        const ny = dy / d;
        a.x = clamp(a.x - nx * push, 40, battle.fieldWidth - 40);
        a.y = clamp(a.y - ny * push, 46, battle.fieldHeight - 46);
        b.x = clamp(b.x + nx * push, 40, battle.fieldWidth - 40);
        b.y = clamp(b.y + ny * push, 46, battle.fieldHeight - 46);
      }
    }
  }

  if (disableCombat) {
    return;
  }

  // Atualizar projéteis
  const remainingProj = [];
  for (const proj of battle.projectiles) {
    proj.progress += proj.speed * dt;
    proj.x = proj.startX + (proj.targetX - proj.startX) * proj.progress;
    proj.y = proj.startY + (proj.targetY - proj.startY) * proj.progress;

    if (proj.progress >= 1) {
      const target = battle.units.find((u) => u.id === proj.targetUnitId && !u.isDestroyed && !u.isRetreated);
      if (target) {
        target.soldiers = Math.max(0, target.soldiers - proj.damage);
        const moraleHit =
          proj.kind === 'fire_stone'
            ? 10.0
            : proj.kind === 'stone'
              ? 5.5
              : proj.kind === 'fire_arrow'
                ? 5.0
                : 2.2;
        applyMoraleAndRouting(target, moraleHit, 1);
        if (battle.flashes.length < 18) {
          battle.flashes.push({
            x: target.x,
            y: target.y,
            timer: proj.kind === 'fire_arrow' || proj.kind === 'fire_stone' ? 0.36 : 0.25,
            color:
              proj.kind === 'fire_arrow' || proj.kind === 'fire_stone'
                ? '#FF9B3D'
                : proj.kind === 'stone'
                  ? '#C9A227'
                  : '#EAE2D3',
          });
        }
        if (target.soldiers <= 0.5) {
          target.soldiers = 0;
          target.isDestroyed = true;
          target.isRouting = false;
        }
      }
    } else {
      remainingProj.push(proj);
    }
  }
  battle.projectiles = remainingProj;

  // Verificar encerramento
  const pAlive = battle.units.some((u) => u.side === 'player' && !u.isDestroyed && !u.isRouting && !u.isRetreated);
  const eAlive = battle.units.some((u) => u.side === 'enemy' && !u.isDestroyed && !u.isRouting && !u.isRetreated);
  if (!eAlive) {
    finishBattle(battle, 'player');
  } else if (!pAlive) {
    finishBattle(battle, 'enemy');
  }
}

/** Aplica o resultado da batalha tática de volta ao estado estratégico da campanha. */
export function applyBattleOutcome(
  state: CampaignState,
  result: BattleResult,
): CampaignState {
  const nextArmies = { ...state.armies };
  const nextTerritories = { ...state.territories };
  const ctx = result.context;

  const rawDefIds =
    ctx.defenderArmyIds && ctx.defenderArmyIds.length > 0
      ? ctx.defenderArmyIds
      : ctx.defenderArmyId
        ? [ctx.defenderArmyId]
        : [];
  const playerArmyIds = ctx.isPlayerAttacker ? [ctx.attackerArmyId] : rawDefIds;
  const enemyArmyIds = ctx.isPlayerAttacker ? rawDefIds : [ctx.attackerArmyId];

  const deployedPlayerSet = result.deployedPlayerUnitIds
    ? new Set(result.deployedPlayerUnitIds)
    : null;
  const deployedEnemySet = result.deployedEnemyUnitIds
    ? new Set(result.deployedEnemyUnitIds)
    : null;

  // Atualizar unidades sobreviventes do jogador (preservando reservas não desdobradas)
  for (const pArmyId of playerArmyIds) {
    if (!pArmyId || !nextArmies[pArmyId]) continue;
    const pArmy = nextArmies[pArmyId];
    const mySurvivors = result.survivingPlayerUnits.filter(
      (s) => (s.sourceArmyId ?? playerArmyIds[0]) === pArmyId,
    );
    const survivingUnits: UnitInstance[] = [];
    for (const orig of pArmy.units) {
      if (deployedPlayerSet && !deployedPlayerSet.has(orig.id)) {
        survivingUnits.push(orig);
        continue;
      }
      const s = mySurvivors.find((item) => item.sourceUnitId === orig.id);
      if (s) {
        survivingUnits.push({
          ...orig,
          soldiers: s.soldiers,
          experience: s.experience,
          morale: s.morale,
          fatigue: 15,
        });
      }
    }
    if (survivingUnits.length === 0) {
      delete nextArmies[pArmyId];
    } else {
      nextArmies[pArmyId] = {
        ...pArmy,
        units: survivingUnits,
        territoryId: result.territoryConquered ? ctx.territoryId : pArmy.territoryId,
      };
    }
  }

  // Atualizar unidades sobreviventes inimigas (preservando reservas quando defensor não perde província)
  for (const eArmyId of enemyArmyIds) {
    if (!eArmyId || !nextArmies[eArmyId]) continue;
    const eArmy = nextArmies[eArmyId];
    const mySurvivors = result.survivingEnemyUnits.filter(
      (s) => (s.sourceArmyId ?? enemyArmyIds[0]) === eArmyId,
    );
    const survivingUnits: UnitInstance[] = [];
    for (const orig of eArmy.units) {
      if (deployedEnemySet && !deployedEnemySet.has(orig.id)) {
        survivingUnits.push(orig);
        continue;
      }
      const s = mySurvivors.find((item) => item.sourceUnitId === orig.id);
      if (s) {
        survivingUnits.push({
          ...orig,
          soldiers: s.soldiers,
          experience: s.experience,
          morale: s.morale,
        });
      }
    }
    if (survivingUnits.length === 0 || result.territoryConquered) {
      delete nextArmies[eArmyId];
    } else {
      nextArmies[eArmyId] = {
        ...eArmy,
        units: survivingUnits,
        territoryId: result.territoryLost ? ctx.territoryId : eArmy.territoryId,
      };
    }
  }

  // Conquista ou perda territorial
  let conqueredCount = state.stats.territoriesConquered;
  const territory = nextTerritories[ctx.territoryId];
  const neighbors = TERRITORY_BY_ID[ctx.territoryId]?.neighbors ?? [];

  if (territory && result.territoryConquered) {
    nextTerritories[ctx.territoryId] = {
      ...territory,
      ownerId: 'rome',
      loyalty: 58,
      happiness: Math.max(45, territory.happiness - 10),
      garrisonPower: 110,
      turnsSinceConquest: 0,
      buildingQueue: null,
      recruitQueue: [],
    };
    conqueredCount += 1;

    // Garantir que nenhum exército inimigo fique preso dentro da província conquistada
    for (const [aId, army] of Object.entries(nextArmies)) {
      if (army.territoryId === ctx.territoryId && army.factionId !== 'rome') {
        const retreatDest = neighbors.find(
          (nId) => nextTerritories[nId]?.ownerId === army.factionId,
        );
        if (retreatDest && army.units.length > 0) {
          nextArmies[aId] = { ...army, territoryId: retreatDest };
        } else {
          delete nextArmies[aId];
        }
      }
    }
  } else if (territory && result.territoryLost) {
    nextTerritories[ctx.territoryId] = {
      ...territory,
      ownerId: ctx.attackerFactionId,
      loyalty: 55,
      garrisonPower: 100,
      turnsSinceConquest: 0,
      buildingQueue: null,
      recruitQueue: [],
    };

    // Garantir que nenhum exército romano fique preso dentro da província perdida
    for (const [aId, army] of Object.entries(nextArmies)) {
      if (army.territoryId === ctx.territoryId && army.factionId === 'rome') {
        const retreatDest = neighbors.find(
          (nId) => nextTerritories[nId]?.ownerId === 'rome',
        );
        if (retreatDest && army.units.length > 0) {
          nextArmies[aId] = { ...army, territoryId: retreatDest };
        } else {
          delete nextArmies[aId];
        }
      }
    }
  }

  let working: CampaignState = {
    ...state,
    armies: nextArmies,
    territories: nextTerritories,
    pendingBattle: null,
    factions: {
      ...state.factions,
      rome: {
        ...state.factions.rome,
        treasury: state.factions.rome.treasury + result.lootCaptured,
      },
    },
    politics: {
      ...state.politics,
      prestigioMilitar: state.politics.prestigioMilitar + (result.playerWon ? 16 : 0),
      popularidade: clamp(state.politics.popularidade + (result.playerWon ? 6 : -8), 0, 100),
      lealdadeTropas: clamp(state.politics.lealdadeTropas + (result.playerWon ? 5 : -6), 0, 100),
    },
    stats: {
      battlesWon: state.stats.battlesWon + (result.playerWon ? 1 : 0),
      battlesLost: state.stats.battlesLost + (result.playerWon ? 0 : 1),
      enemiesDefeated: state.stats.enemiesDefeated + result.enemyLosses,
      casualtiesTaken: state.stats.casualtiesTaken + result.playerLosses,
      territoriesConquered: conqueredCount,
    },
  };

  // Recalcular rank e vitória/derrota imediata (ex.: queda de Roma ou conquista total)
  const check = evaluateVictoryConditions(working, false);
  working = {
    ...working,
    romeHoldTurns: check.romeHoldTurns,
    outcome: check.outcome,
  };

  return working;
}

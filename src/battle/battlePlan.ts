import { FORMATION_BY_ID } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import type {
  BattleArmGroup,
  BattleState,
  BattleUnit,
  CavalryStrategyId,
  InfantryStrategyId,
  OpeningDoctrineId,
  PlannedOrderKind,
  RangedStrategyId,
  UnitTypeId,
  Vec2,
} from '@/core/types';
import {
  applyDeploymentPreset,
  computeLineFormationSlots,
  isCavalryWing,
  isFrontLine,
  isMountedOrBeastType,
  isRangedSupport,
  isSpearUnitType,
} from './armyDeployment';
import { findBattlePath, getTerrainAt } from './battlePathfinding';

const MAX_PLAN_WAYPOINTS = 5;

const HIGH_VALUE_WEIGHT: Partial<Record<UnitTypeId, number>> = {
  elefantes_guerra: 100,
  carros_guerra: 95,
  maquinas_cerco: 90,
  catafractarios: 85,
  guarda_pretoriana: 75,
  batalhao_sagrado: 75,
  companheiros_reais: 75,
  guerreiros_jurados: 75,
  arqueiros: 60,
};

function ensureArmStrategies(battle: BattleState): {
  infantry: InfantryStrategyId | null;
  cavalry: CavalryStrategyId | null;
  ranged: RangedStrategyId | null;
} {
  if (!battle.armStrategies) {
    battle.armStrategies = { infantry: null, cavalry: null, ranged: null };
  }
  return battle.armStrategies;
}

function getEffectiveMoveSpeed(battle: BattleState, unit: BattleUnit): number {
  const fDef = FORMATION_BY_ID[unit.formation];
  const terrain = getTerrainAt(battle.features, unit.x, unit.y);
  return unit.speed * fDef.speedMod * (1 / Math.max(1, terrain.cost * 0.85));
}

function getAliveEnemies(battle: BattleState): BattleUnit[] {
  return battle.units.filter((u) => u.side === 'enemy' && !u.isDestroyed && !u.isRetreated);
}

function findNearestEnemy(battle: BattleState, from: Vec2): BattleUnit | null {
  const enemies = getAliveEnemies(battle);
  if (enemies.length === 0) return null;
  let best = enemies[0];
  let bestD = Math.hypot(from.x - best.x, from.y - best.y);
  for (const e of enemies) {
    const d = Math.hypot(from.x - e.x, from.y - e.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

export function getUnitPriorityWeight(typeId: UnitTypeId): number {
  return HIGH_VALUE_WEIGHT[typeId] ?? 30;
}

function pickHighValueEnemy(battle: BattleState, from: Vec2): BattleUnit | null {
  const enemies = getAliveEnemies(battle);
  if (enemies.length === 0) return null;
  let best = enemies[0];
  let bestScore = -Infinity;
  for (const e of enemies) {
    const d = Math.hypot(from.x - e.x, from.y - e.y);
    const score = getUnitPriorityWeight(e.typeId) - d * 0.04;
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

function getEnemyBounds(battle: BattleState): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  centerY: number;
} {
  const enemies = getAliveEnemies(battle);
  if (enemies.length === 0) {
    const cx = battle.fieldWidth - 360;
    const cy = battle.fieldHeight / 2;
    return {
      minX: cx - 60,
      maxX: cx + 60,
      minY: cy - 120,
      maxY: cy + 120,
      centerX: cx,
      centerY: cy,
    };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let sumX = 0;
  let sumY = 0;
  for (const e of enemies) {
    if (e.x < minX) minX = e.x;
    if (e.x > maxX) maxX = e.x;
    if (e.y < minY) minY = e.y;
    if (e.y > maxY) maxY = e.y;
    sumX += e.x;
    sumY += e.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    centerX: sumX / enemies.length,
    centerY: sumY / enemies.length,
  };
}

export function getUnitsByArm(battle: BattleState, arm: BattleArmGroup): BattleUnit[] {
  const alive = battle.units.filter(
    (u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting,
  );
  if (arm === 'all') return alive;
  if (arm === 'infantry') return alive.filter(isFrontLine);
  if (arm === 'cavalry') return alive.filter(isCavalryWing);
  return alive.filter(isRangedSupport);
}

export function applyInfantryStrategy(
  battle: BattleState,
  strategy: InfantryStrategyId,
): BattleUnit[] {
  if (battle.phase !== 'deployment') return [];
  const infantry = getUnitsByArm(battle, 'infantry');
  const strategies = ensureArmStrategies(battle);
  strategies.infantry = strategy;

  if (infantry.length === 0) return infantry;

  const enemyBounds = getEnemyBounds(battle);
  const enemyHasRanged = getAliveEnemies(battle).some((u) => u.range > 0);
  const infCenterY = infantry.reduce((s, u) => s + u.y, 0) / infantry.length;

  for (const u of infantry) {
    if (strategy === 'avancar_linha') {
      u.formation = isSpearUnitType(u.typeId) ? 'falange' : 'linha';
      const wpX = clamp(Math.min(u.x + 280, enemyBounds.centerX - 180), 420, battle.fieldWidth - 220);
      const wpY = clamp(u.y, 90, battle.fieldHeight - 90);
      u.battlePlan = {
        kind: 'attack',
        waypoints: [{ x: wpX, y: wpY }],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Avançar Linha',
      };
    } else if (strategy === 'sustentar_posicao') {
      if (isSpearUnitType(u.typeId)) {
        u.formation = 'falange';
      } else if (
        enemyHasRanged &&
        (u.typeId === 'legionarios' ||
          u.typeId === 'infantaria_pesada' ||
          u.typeId === 'guarda_pretoriana')
      ) {
        u.formation = 'testudo';
      } else {
        u.formation = 'defensiva';
      }
      u.battlePlan = {
        kind: 'defend',
        waypoints: [],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Sustentar',
      };
    } else if (strategy === 'choque_concentrado') {
      const heavyOrElite =
        u.typeId === 'legionarios' ||
        u.typeId === 'infantaria_pesada' ||
        u.typeId === 'guarda_pretoriana' ||
        u.typeId === 'guerreiros_jurados' ||
        u.typeId === 'elefantes_guerra';
      u.formation = heavyOrElite ? 'cunha' : 'linha';
      const wpX = clamp(enemyBounds.centerX - 160, 520, battle.fieldWidth - 180);
      const wpY = clamp(enemyBounds.centerY + (u.y - infCenterY) * 0.45, 110, battle.fieldHeight - 110);
      u.battlePlan = {
        kind: 'attack',
        waypoints: [{ x: wpX, y: wpY }],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Choque Central',
      };
    } else {
      u.formation = 'reserva_estrategica';
      const wpX = clamp(Math.min(u.x + 260, enemyBounds.centerX - 190), 440, battle.fieldWidth - 220);
      const wpY = clamp(u.y, 100, battle.fieldHeight - 100);
      u.battlePlan = {
        kind: 'attack',
        waypoints: [{ x: wpX, y: wpY }],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 6,
        desiredFacing: 0,
        label: 'Reserva (6s)',
      };
    }
  }

  return infantry;
}

export function applyCavalryStrategy(
  battle: BattleState,
  strategy: CavalryStrategyId,
): BattleUnit[] {
  if (battle.phase !== 'deployment') return [];
  const cavalry = getUnitsByArm(battle, 'cavalry');
  const strategies = ensureArmStrategies(battle);
  strategies.cavalry = strategy;

  if (cavalry.length === 0) return cavalry;

  const enemyBounds = getEnemyBounds(battle);
  const infantry = getUnitsByArm(battle, 'infantry');
  const infCenterX =
    infantry.length > 0 ? infantry.reduce((s, u) => s + u.x, 0) / infantry.length : 420;
  const infMinY =
    infantry.length > 0 ? Math.min(...infantry.map((u) => u.y)) : battle.fieldHeight / 2 - 120;
  const infMaxY =
    infantry.length > 0 ? Math.max(...infantry.map((u) => u.y)) : battle.fieldHeight / 2 + 120;

  const northArcY = clamp(Math.min(130, enemyBounds.minY - 95), 78, 210);
  const southArcY = clamp(
    Math.max(battle.fieldHeight - 165, enemyBounds.maxY + 95),
    battle.fieldHeight - 235,
    battle.fieldHeight - 82,
  );
  const midX = clamp(enemyBounds.centerX - 40, 740, battle.fieldWidth - 200);
  const rearX = clamp(enemyBounds.maxX + 95, 920, battle.fieldWidth - 82);

  if (strategy === 'flanquear_norte') {
    cavalry.forEach((u, idx) => {
      u.formation = 'cunha';
      u.battlePlan = {
        kind: 'flank',
        waypoints: [
          { x: midX, y: clamp(northArcY + idx * 24, 78, battle.fieldHeight - 160) },
          { x: rearX, y: clamp(enemyBounds.centerY - 55 + idx * 28, 110, battle.fieldHeight - 150) },
        ],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Flanco Norte',
      };
    });
  } else if (strategy === 'flanquear_sul') {
    cavalry.forEach((u, idx) => {
      u.formation = 'cunha';
      u.battlePlan = {
        kind: 'flank',
        waypoints: [
          { x: midX, y: clamp(southArcY - idx * 24, 160, battle.fieldHeight - 82) },
          { x: rearX, y: clamp(enemyBounds.centerY + 55 - idx * 28, 150, battle.fieldHeight - 110) },
        ],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Flanco Sul',
      };
    });
  } else if (strategy === 'pinca_alas') {
    const sorted = [...cavalry].sort((a, b) => a.y - b.y);
    let northIdx = 0;
    let southIdx = 0;
    sorted.forEach((u, i) => {
      u.formation = 'cunha';
      const goNorth =
        sorted.length === 1 ? u.y < battle.fieldHeight / 2 : i < Math.ceil(sorted.length / 2);
      if (goNorth) {
        u.battlePlan = {
          kind: 'flank',
          waypoints: [
            { x: midX, y: clamp(northArcY + northIdx * 24, 78, battle.fieldHeight - 160) },
            { x: rearX, y: clamp(enemyBounds.centerY - 55 + northIdx * 28, 110, battle.fieldHeight - 150) },
          ],
          targetUnitId: null,
          targetPriority: 'nearest',
          delaySeconds: 0,
          label: 'Pinça Norte',
        };
        northIdx += 1;
      } else {
        u.battlePlan = {
          kind: 'flank',
          waypoints: [
            { x: midX, y: clamp(southArcY - southIdx * 24, 160, battle.fieldHeight - 82) },
            { x: rearX, y: clamp(enemyBounds.centerY + 55 - southIdx * 28, 150, battle.fieldHeight - 110) },
          ],
          targetUnitId: null,
          targetPriority: 'nearest',
          delaySeconds: 0,
          label: 'Pinça Sul',
        };
        southIdx += 1;
      }
    });
  } else if (strategy === 'proteger_flancos') {
    const sorted = [...cavalry].sort((a, b) => a.y - b.y);
    const guardX = clamp(infCenterX + 75, 360, 620);
    let northIdx = 0;
    let southIdx = 0;
    sorted.forEach((u, i) => {
      u.formation = 'flancos_reforcados';
      const guardNorth =
        sorted.length === 1 ? u.y < battle.fieldHeight / 2 : i < Math.ceil(sorted.length / 2);
      const guardY = guardNorth
        ? clamp(infMinY - 78 - northIdx * 42, 92, battle.fieldHeight - 160)
        : clamp(infMaxY + 78 + southIdx * 42, 160, battle.fieldHeight - 92);
      if (guardNorth) northIdx += 1;
      else southIdx += 1;
      u.battlePlan = {
        kind: 'guard_flank',
        waypoints: [{ x: guardX, y: guardY }],
        targetUnitId: null,
        targetPriority: 'cavalry',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Proteger Flancos',
      };
    });
  } else {
    cavalry.forEach((u) => {
      u.formation = 'cunha';
      const nearest = findNearestEnemy(battle, u);
      u.battlePlan = {
        kind: 'charge',
        waypoints: [],
        targetUnitId: nearest?.id ?? null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Carga Frontal',
      };
    });
  }

  return cavalry;
}

export function applyRangedStrategy(
  battle: BattleState,
  strategy: RangedStrategyId,
): BattleUnit[] {
  if (battle.phase !== 'deployment') return [];
  const ranged = getUnitsByArm(battle, 'ranged');
  const strategies = ensureArmStrategies(battle);
  strategies.ranged = strategy;

  if (ranged.length === 0) return ranged;

  for (const u of ranged) {
    if (strategy === 'apoio_linha') {
      u.formation = 'linha';
      const waypoints: Vec2[] =
        u.x < 460
          ? [{ x: clamp(u.x + 120, 320, 600), y: clamp(u.y, 90, battle.fieldHeight - 90) }]
          : [];
      u.battlePlan = {
        kind: 'fire_volley',
        waypoints,
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Apoio de Linha',
      };
    } else if (strategy === 'focar_prioritarios') {
      u.formation = 'linha';
      const hv = pickHighValueEnemy(battle, u);
      u.battlePlan = {
        kind: 'fire_volley',
        waypoints: [],
        targetUnitId: hv?.id ?? null,
        targetPriority: 'high_value',
        delaySeconds: 0,
        label: 'Alvos Prioritários',
      };
    } else {
      u.formation = 'escaramuca';
      u.battlePlan = {
        kind: 'defend',
        waypoints: [],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Escaramuça',
      };
    }
  }

  return ranged;
}

export function applyOpeningDoctrine(
  battle: BattleState,
  doctrine: OpeningDoctrineId,
): void {
  if (battle.phase !== 'deployment') return;
  if (doctrine === 'custom') {
    battle.openingDoctrine = 'custom';
    return;
  }

  const cavCount = getUnitsByArm(battle, 'cavalry').length;

  if (doctrine === 'martelo_bigorna') {
    battle.deploymentPreset = 'acies';
    applyDeploymentPreset(battle, 'player', 'acies');
    applyInfantryStrategy(battle, 'sustentar_posicao');
    applyCavalryStrategy(battle, cavCount >= 2 ? 'pinca_alas' : 'flanquear_sul');
    applyRangedStrategy(battle, 'apoio_linha');
  } else if (doctrine === 'pinca_canas') {
    battle.deploymentPreset = 'meia_lua';
    applyDeploymentPreset(battle, 'player', 'meia_lua');
    applyInfantryStrategy(battle, 'sustentar_posicao');
    applyCavalryStrategy(battle, 'pinca_alas');
    applyRangedStrategy(battle, 'focar_prioritarios');
  } else if (doctrine === 'defesa_terreno') {
    battle.deploymentPreset = 'falange_cerrada';
    applyDeploymentPreset(battle, 'player', 'falange_cerrada');
    applyInfantryStrategy(battle, 'sustentar_posicao');
    applyCavalryStrategy(battle, 'proteger_flancos');
    applyRangedStrategy(battle, 'escaramuca_segura');
  } else if (doctrine === 'assalto_geral') {
    battle.deploymentPreset = 'triplex_acies';
    applyDeploymentPreset(battle, 'player', 'triplex_acies');
    applyInfantryStrategy(battle, 'choque_concentrado');
    applyCavalryStrategy(battle, 'carga_frontal');
    applyRangedStrategy(battle, 'focar_prioritarios');
  }

  battle.openingDoctrine = doctrine;
}

export function setUnitsManualPlanWaypoint(
  battle: BattleState,
  unitIds: string[],
  point: Vec2,
  append = false,
): void {
  if (battle.phase !== 'deployment') return;
  const activeUnits = unitIds
    .map((id) => battle.units.find((bu) => bu.id === id))
    .filter(
      (u): u is BattleUnit =>
        Boolean(u && u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting),
    );
  if (activeUnits.length === 0) return;

  const targetX = clamp(point.x, 60, battle.fieldWidth - 60);
  const targetY = clamp(point.y, 75, battle.fieldHeight - 75);

  const assignPoint = (unit: BattleUnit, dest: Vec2, facing: number) => {
    if (append && unit.battlePlan) {
      const nextWaypoints =
        unit.battlePlan.waypoints.length >= MAX_PLAN_WAYPOINTS
          ? unit.battlePlan.waypoints
          : [...unit.battlePlan.waypoints, dest];
      const nextKind =
        unit.battlePlan.kind === 'defend' || unit.battlePlan.kind === 'guard_flank'
          ? 'move'
          : unit.battlePlan.kind;
      unit.battlePlan = {
        ...unit.battlePlan,
        kind: nextKind,
        waypoints: nextWaypoints,
        desiredFacing: facing,
        label: `Rota (${nextWaypoints.length})`,
      };
    } else {
      unit.battlePlan = {
        kind: 'move',
        waypoints: [dest],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: facing,
        label: 'Rota (1)',
      };
    }
  };

  if (activeUnits.length === 1) {
    const unit = activeUnits[0];
    const prev =
      append && unit.battlePlan && unit.battlePlan.waypoints.length > 0
        ? unit.battlePlan.waypoints[unit.battlePlan.waypoints.length - 1]
        : unit;
    const facing = Math.atan2(targetY - prev.y, targetX - prev.x);
    assignPoint(unit, { x: targetX, y: targetY }, facing);
    battle.openingDoctrine = 'custom';
    return;
  }

  // Referência do grupo: se append com plano existente, ancora no último ponto médio
  const refPts = activeUnits.map((u) =>
    append && u.battlePlan && u.battlePlan.waypoints.length > 0
      ? u.battlePlan.waypoints[u.battlePlan.waypoints.length - 1]
      : { x: u.x, y: u.y },
  );
  const cx = refPts.reduce((s, p) => s + p.x, 0) / refPts.length;
  const cy = refPts.reduce((s, p) => s + p.y, 0) / refPts.length;
  const maxDist = refPts.reduce((m, p) => Math.max(m, Math.hypot(p.x - cx, p.y - cy)), 0);
  const marchAngle = Math.atan2(targetY - cy, targetX - cx);

  if (maxDist <= 260) {
    activeUnits.forEach((unit, idx) => {
      const ref = refPts[idx];
      const gx = clamp(targetX + (ref.x - cx), 60, battle.fieldWidth - 60);
      const gy = clamp(targetY + (ref.y - cy), 75, battle.fieldHeight - 75);
      assignPoint(unit, { x: gx, y: gy }, marchAngle);
    });
  } else {
    const tx = -Math.sin(marchAngle);
    const ty = Math.cos(marchAngle);
    const halfSpan = ((activeUnits.length - 1) * 56) / 2;
    const lineStart = { x: targetX - tx * halfSpan, y: targetY - ty * halfSpan };
    const lineEnd = { x: targetX + tx * halfSpan, y: targetY + ty * halfSpan };
    const slots = computeLineFormationSlots(activeUnits, lineStart, lineEnd, {
      minX: 60,
      maxX: battle.fieldWidth - 60,
      minY: 75,
      maxY: battle.fieldHeight - 75,
    });
    for (const slot of slots) {
      const unit = activeUnits.find((u) => u.id === slot.unitId);
      if (!unit) continue;
      assignPoint(unit, { x: slot.x, y: slot.y }, marchAngle);
    }
  }

  battle.openingDoctrine = 'custom';
}

export function setUnitsManualPlanLine(
  battle: BattleState,
  unitIds: string[],
  start: Vec2,
  end: Vec2,
): void {
  if (battle.phase !== 'deployment') return;
  const activeUnits = unitIds
    .map((id) => battle.units.find((bu) => bu.id === id))
    .filter(
      (u): u is BattleUnit =>
        Boolean(u && u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting),
    );
  if (activeUnits.length === 0) return;

  const slots = computeLineFormationSlots(activeUnits, start, end, {
    minX: 60,
    maxX: battle.fieldWidth - 60,
    minY: 75,
    maxY: battle.fieldHeight - 75,
  });

  for (const slot of slots) {
    const unit = activeUnits.find((u) => u.id === slot.unitId);
    if (!unit) continue;
    unit.battlePlan = {
      kind: 'move',
      waypoints: [{ x: slot.x, y: slot.y }],
      targetUnitId: null,
      targetPriority: 'nearest',
      delaySeconds: 0,
      desiredFacing: slot.facing,
      label: 'Linha Prevista',
    };
  }

  battle.openingDoctrine = 'custom';
}

export function setUnitsManualPlanAttack(
  battle: BattleState,
  unitIds: string[],
  targetUnitId: string,
  append = false,
): void {
  if (battle.phase !== 'deployment') return;
  const target = battle.units.find(
    (u) => u.id === targetUnitId && u.side === 'enemy' && !u.isDestroyed && !u.isRetreated,
  );
  if (!target) return;

  for (const id of unitIds) {
    const u = battle.units.find((bu) => bu.id === id);
    if (!u || u.side !== 'player' || u.isDestroyed || u.isRetreated || u.isRouting) continue;
    const isCav = isMountedOrBeastType(u.typeId);
    if (isCav) u.formation = 'cunha';
    const keepWaypoints = append && u.battlePlan && u.battlePlan.waypoints.length > 0;
    u.battlePlan = {
      kind: isCav ? 'charge' : 'attack',
      waypoints: keepWaypoints ? [...u.battlePlan!.waypoints] : [],
      targetUnitId: target.id,
      targetPriority: 'nearest',
      delaySeconds: keepWaypoints ? (u.battlePlan!.delaySeconds ?? 0) : 0,
      label: keepWaypoints ? 'Rota + Ataque' : isCav ? 'Carga no Alvo' : 'Atacar Alvo',
    };
  }

  battle.openingDoctrine = 'custom';
}

export function setUnitsPlannedOrder(
  battle: BattleState,
  unitIds: string[],
  kind: PlannedOrderKind,
): void {
  if (battle.phase !== 'deployment') return;
  const enemyBounds = getEnemyBounds(battle);
  const northArcY = clamp(Math.min(130, enemyBounds.minY - 95), 78, 210);
  const southArcY = clamp(
    Math.max(battle.fieldHeight - 165, enemyBounds.maxY + 95),
    battle.fieldHeight - 235,
    battle.fieldHeight - 82,
  );
  const midX = clamp(enemyBounds.centerX - 40, 740, battle.fieldWidth - 200);
  const rearX = clamp(enemyBounds.maxX + 95, 920, battle.fieldWidth - 82);

  for (const id of unitIds) {
    const u = battle.units.find((bu) => bu.id === id);
    if (!u || u.side !== 'player' || u.isDestroyed || u.isRetreated || u.isRouting) continue;

    if (kind === 'attack') {
      const nearest = findNearestEnemy(battle, u);
      u.battlePlan = {
        kind: 'attack',
        waypoints: [],
        targetUnitId: nearest?.id ?? null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Atacar',
      };
    } else if (kind === 'defend') {
      if (
        u.range === 0 &&
        u.formation !== 'falange' &&
        u.formation !== 'orbis' &&
        u.formation !== 'testudo'
      ) {
        u.formation = 'defensiva';
      }
      u.battlePlan = {
        kind: 'defend',
        waypoints: [],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Sustentar',
      };
    } else if (kind === 'flank') {
      const goNorth = u.y < battle.fieldHeight / 2;
      u.battlePlan = {
        kind: 'flank',
        waypoints: [
          { x: midX, y: goNorth ? northArcY : southArcY },
          {
            x: rearX,
            y: clamp(enemyBounds.centerY + (goNorth ? -55 : 55), 110, battle.fieldHeight - 110),
          },
        ],
        targetUnitId: null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: goNorth ? 'Flanco Norte' : 'Flanco Sul',
      };
    } else if (kind === 'charge') {
      u.formation = 'cunha';
      const nearest = findNearestEnemy(battle, u);
      u.battlePlan = {
        kind: 'charge',
        waypoints: [],
        targetUnitId: nearest?.id ?? null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Carga',
      };
    } else if (kind === 'fire_volley') {
      const nearest = findNearestEnemy(battle, u);
      u.battlePlan = {
        kind: 'fire_volley',
        waypoints: [],
        targetUnitId: nearest?.id ?? null,
        targetPriority: 'nearest',
        delaySeconds: 0,
        label: 'Salva de Flechas',
      };
    } else if (kind === 'guard_flank') {
      u.battlePlan = {
        kind: 'guard_flank',
        waypoints: [],
        targetUnitId: null,
        targetPriority: 'cavalry',
        delaySeconds: 0,
        desiredFacing: 0,
        label: 'Proteger Flancos',
      };
    }
  }

  battle.openingDoctrine = 'custom';
}

export function clearBattlePlan(battle: BattleState, unitIds?: string[]): void {
  const filterSet = unitIds && unitIds.length > 0 ? new Set(unitIds) : null;
  for (const u of battle.units) {
    if (u.side !== 'player') continue;
    if (filterSet && !filterSet.has(u.id)) continue;
    u.battlePlan = null;
  }
  const anyLeft = battle.units.some((u) => u.side === 'player' && u.battlePlan != null);
  if (!anyLeft) {
    battle.openingDoctrine = 'custom';
    battle.armStrategies = { infantry: null, cavalry: null, ranged: null };
  }
}

export function executeBattlePlansOnStart(battle: BattleState): void {
  const plannedInfantry = battle.units.filter(
    (u) =>
      u.side === 'player' &&
      !u.isDestroyed &&
      !u.isRetreated &&
      !u.isRouting &&
      isFrontLine(u) &&
      u.battlePlan != null &&
      (u.battlePlan.kind === 'move' || u.battlePlan.kind === 'attack') &&
      u.battlePlan.waypoints.length > 0 &&
      (u.battlePlan.delaySeconds ?? 0) === 0,
  );
  const syncInfSpeed =
    battle.formationLock && plannedInfantry.length >= 2
      ? Math.min(...plannedInfantry.map((u) => getEffectiveMoveSpeed(battle, u)))
      : null;

  for (const unit of battle.units) {
    if (unit.side !== 'player' || unit.isDestroyed || unit.isRetreated || unit.isRouting) {
      continue;
    }
    const plan = unit.battlePlan;
    if (!plan) continue;

    const expanded: Vec2[] = [];
    let cursor: Vec2 = { x: unit.x, y: unit.y };
    for (const wp of plan.waypoints) {
      const seg = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, cursor, wp);
      for (const p of seg) expanded.push(p);
      cursor = wp;
    }

    unit.planDelayRemaining = Math.max(0, plan.delaySeconds ?? 0);
    unit.targetPriority = plan.targetPriority ?? 'nearest';
    unit.guardFlank = plan.kind === 'guard_flank';
    unit.desiredFacing = plan.desiredFacing ?? null;
    unit.waypoints = expanded;

    if (expanded.length > 0) {
      const last = expanded[expanded.length - 1];
      unit.targetX = last.x;
      unit.targetY = last.y;
    }

    if (plan.kind === 'move') {
      unit.order = 'move';
      unit.targetUnitId = null;
      unit.isCharging = false;
      unit.groupMoveSpeed = isFrontLine(unit) && expanded.length > 0 ? syncInfSpeed : null;
    } else if (plan.kind === 'defend') {
      unit.order = 'defend';
      unit.targetUnitId = null;
      unit.isCharging = false;
      unit.groupMoveSpeed = null;
    } else if (plan.kind === 'guard_flank') {
      unit.order = 'defend';
      unit.targetUnitId = null;
      unit.isCharging = false;
      unit.groupMoveSpeed = null;
      unit.guardFlank = true;
      unit.targetPriority = 'cavalry';
    } else if (plan.kind === 'attack') {
      unit.order = 'attack';
      unit.targetUnitId = plan.targetUnitId ?? null;
      unit.isCharging = false;
      unit.groupMoveSpeed =
        expanded.length > 0 && isFrontLine(unit) && (plan.delaySeconds ?? 0) === 0
          ? syncInfSpeed
          : null;
    } else if (plan.kind === 'flank') {
      unit.order = 'flank';
      unit.targetUnitId = plan.targetUnitId ?? null;
      unit.isCharging = false;
      unit.groupMoveSpeed = null;
    } else if (plan.kind === 'charge') {
      unit.order = 'charge';
      unit.targetUnitId = plan.targetUnitId ?? null;
      unit.isCharging = true;
      unit.groupMoveSpeed = null;
    } else if (plan.kind === 'fire_volley') {
      unit.order = 'attack';
      unit.targetUnitId = plan.targetUnitId ?? null;
      unit.isCharging = false;
      unit.groupMoveSpeed = null;
    }

    unit.battlePlan = null;
  }
}

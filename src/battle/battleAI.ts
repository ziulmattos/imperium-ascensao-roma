import { clamp } from '@/core/rng';
import { FORMATION_BY_ID } from '@/core/dataRegistry';
import {
  assignFrontLineTargets,
  isCavalryUnitType,
  isCavalryWing,
  isFrontLine,
  isRangedSupport,
  isSpearUnitType,
} from './armyDeployment';
import {
  activateCommanderHorn,
  activateUnitAbility,
  getUnitAbilities,
  getUnitAbilityCooldown,
} from './battleAbilities';
import { findBattlePath, getTerrainAt } from './battlePathfinding';
import type { BattleState, BattleUnit } from '@/core/types';

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** IA tática reativa: avança em linha coesa, protege arqueiros atrás da frente, flanqueia com cavalaria, usa habilidades e recua em colapso. */
export function updateBattleAI(battle: BattleState): void {
  const enemies = battle.units.filter((u) => u.side === 'enemy' && !u.isDestroyed && !u.isRetreated);
  const players = battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated && !u.isRouting);
  const activePlayers =
    players.length > 0
      ? players
      : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRetreated);
  if (activePlayers.length === 0 || enemies.length === 0) return;

  const avgPlayerX = activePlayers.reduce((s, u) => s + u.x, 0) / activePlayers.length;
  const avgPlayerY = activePlayers.reduce((s, u) => s + u.y, 0) / activePlayers.length;

  const readyEnemies: BattleUnit[] = [];
  let lowMoraleCount = 0;
  let routingCount = 0;

  for (const unit of enemies) {
    if (unit.morale < 55) lowMoraleCount += 1;
    if (unit.isRouting) {
      routingCount += 1;
      unit.order = 'retreat';
      unit.groupMoveSpeed = null;
      unit.targetX = battle.fieldWidth - 30;
      unit.targetY = clamp(unit.y, 120, battle.fieldHeight - 120);
      continue;
    }
    if (unit.soldiers < unit.initialSoldiers * 0.16 && unit.morale < 30) {
      unit.order = 'retreat';
      unit.isRouting = true;
      unit.groupMoveSpeed = null;
      routingCount += 1;
      continue;
    }
    readyEnemies.push(unit);
  }

  // Cornu do general inimigo quando moral está abalada ou há fuga
  if ((lowMoraleCount >= 2 || routingCount >= 1) && (battle.enemyHornCooldown ?? 0) <= 0) {
    activateCommanderHorn(battle, 'enemy');
  }

  const enemyFront = readyEnemies.filter(isFrontLine);
  const enemyRanged = readyEnemies.filter(isRangedSupport);
  const enemyCavalry = readyEnemies.filter(isCavalryWing);

  // Linha de frente inimiga: escolhe formações apropriadas e distribui alvos pela frente
  const frontTargets = assignFrontLineTargets(enemyFront, activePlayers);
  let minFrontSpeed = Infinity;

  for (const unit of enemyFront) {
    const playerCavNear = activePlayers.some((p) => isCavalryUnitType(p.typeId) && dist(p, unit) < 240);
    if (isSpearUnitType(unit.typeId) && (playerCavNear || avgPlayerX < unit.x - 160)) {
      unit.formation = 'falange';
    } else if (unit.typeId === 'elefantes_guerra') {
      unit.formation = 'cunha';
    } else if (unit.typeId === 'infantaria_pesada' && avgPlayerX < unit.x - 180) {
      unit.formation = 'linha';
    }

    const assigned = frontTargets.get(unit.id) ?? activePlayers[0];
    unit.order = 'attack';
    unit.targetUnitId = assigned.id;

    const d = dist(unit, assigned);
    if (!unit.isEngaged && d > 105) {
      const fDef = FORMATION_BY_ID[unit.formation];
      const terrain = getTerrainAt(battle.features, unit.x, unit.y);
      const effSpeed = unit.speed * fDef.speedMod * (1 / Math.max(1, terrain.cost * 0.85));
      minFrontSpeed = Math.min(minFrontSpeed, effSpeed);
    }

    // Habilidades táticas da linha de frente inimiga
    const abilities = getUnitAbilities(unit);
    if (
      abilities.includes('muralha_ferro') &&
      getUnitAbilityCooldown(unit, 'muralha_ferro') <= 0 &&
      (unit.isEngaged || activePlayers.some((p) => isCavalryUnitType(p.typeId) && dist(p, unit) < 140))
    ) {
      activateUnitAbility(battle, [unit.id], 'muralha_ferro', 'enemy');
    } else if (
      abilities.includes('grito_guerra') &&
      getUnitAbilityCooldown(unit, 'grito_guerra') <= 0 &&
      (unit.isEngaged || d < 110)
    ) {
      activateUnitAbility(battle, [unit.id], 'grito_guerra', 'enemy');
    } else if (
      unit.typeId === 'elefantes_guerra' &&
      abilities.includes('investida_trovao') &&
      getUnitAbilityCooldown(unit, 'investida_trovao') <= 0 &&
      d < 185
    ) {
      activateUnitAbility(battle, [unit.id], 'investida_trovao', 'enemy');
    }
  }

  const syncFrontSpeed =
    enemyFront.length > 1 && Number.isFinite(minFrontSpeed) ? minFrontSpeed : null;

  for (const unit of enemyFront) {
    const assigned = frontTargets.get(unit.id) ?? activePlayers[0];
    const d = dist(unit, assigned);
    if (!unit.isEngaged && d > 105) {
      unit.groupMoveSpeed = syncFrontSpeed;
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: assigned.x,
        y: assigned.y,
      });
    } else {
      unit.groupMoveSpeed = null;
    }
  }

  // Suporte à distância: mantém-se atrás da própria linha de infantaria e dispara em segurança
  const frontAvgX =
    enemyFront.length > 0
      ? enemyFront.reduce((s, u) => s + u.x, 0) / enemyFront.length
      : Math.max(avgPlayerX + 260, battle.fieldWidth * 0.65);

  for (const unit of enemyRanged) {
    unit.groupMoveSpeed = null;
    let nearest = activePlayers[0];
    let bestD = dist(unit, nearest);
    for (const p of activePlayers) {
      const d = dist(unit, p);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }

    const nearestMelee = activePlayers.find((p) => p.range === 0 && dist(p, unit) < 115);
    if (nearestMelee && unit.typeId === 'arqueiros') {
      unit.order = 'move';
      unit.targetX = clamp(unit.x + 125, 220, battle.fieldWidth - 90);
      unit.targetY = clamp(unit.y, 100, battle.fieldHeight - 100);
      unit.waypoints = [{ x: unit.targetX, y: unit.targetY }];
      unit.desiredFacing = Math.PI;
    } else if (bestD > unit.range * 0.96 && enemyFront.length > 0) {
      const desiredX = clamp(frontAvgX + 66, 220, battle.fieldWidth - 85);
      unit.order = 'move';
      unit.targetUnitId = nearest.id;
      unit.targetX = desiredX;
      unit.targetY = clamp(unit.y, 110, battle.fieldHeight - 110);
      if (Math.hypot(unit.x - desiredX, unit.y - unit.targetY) > 36) {
        unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
          x: desiredX,
          y: unit.targetY,
        });
      }
      unit.desiredFacing = Math.PI;
    } else {
      unit.order = 'attack';
      unit.targetUnitId = nearest.id;
      unit.waypoints = [];

      const abilities = getUnitAbilities(unit);
      if (
        abilities.includes('flechas_incendiarias') &&
        getUnitAbilityCooldown(unit, 'flechas_incendiarias') <= 0 &&
        bestD <= unit.range
      ) {
        activateUnitAbility(battle, [unit.id], 'flechas_incendiarias', 'enemy');
      } else if (
        abilities.includes('salva_pilos') &&
        getUnitAbilityCooldown(unit, 'salva_pilos') <= 0 &&
        bestD <= 175
      ) {
        activateUnitAbility(battle, [unit.id], 'salva_pilos', 'enemy');
      }
    }
  }

  // Cavalaria, companheiros, carros e catafractários: velocidade livre pelos flancos
  for (const unit of enemyCavalry) {
    unit.groupMoveSpeed = null;
    let nearest = activePlayers[0];
    let bestD = dist(unit, nearest);
    for (const p of activePlayers) {
      const d = dist(unit, p);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }

    const vulnerable = activePlayers.find(
      (p) => p.range > 0 || p.typeId === 'maquinas_cerco',
    );
    const chosen = vulnerable ?? nearest;
    unit.targetUnitId = chosen.id;

    const chosenD = dist(unit, chosen);
    if (chosenD > 195) {
      const flankSide = unit.y < avgPlayerY ? -1 : 1;
      const flankTarget = {
        x: clamp(chosen.x - 36, 120, battle.fieldWidth - 120),
        y: clamp(chosen.y + flankSide * 135, 80, battle.fieldHeight - 80),
      };
      unit.formation = 'cunha';
      unit.order = 'flank';
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, flankTarget);
    } else {
      unit.order = 'charge';
      unit.isCharging = true;
      if (
        chosenD < 185 &&
        getUnitAbilities(unit).includes('investida_trovao') &&
        getUnitAbilityCooldown(unit, 'investida_trovao') <= 0
      ) {
        activateUnitAbility(battle, [unit.id], 'investida_trovao', 'enemy');
      }
    }
  }
}

export function computeFlankWaypoint(
  unit: BattleUnit,
  target: BattleUnit,
  fieldWidth: number,
  fieldHeight: number,
): { x: number; y: number } {
  const side = unit.y <= target.y ? -1 : 1;
  return {
    x: clamp(target.x + Math.cos(target.facing + Math.PI) * 90, 80, fieldWidth - 80),
    y: clamp(target.y + side * 125, 80, fieldHeight - 80),
  };
}

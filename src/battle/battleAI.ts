import { clamp } from '@/core/rng';
import { findBattlePath } from './battlePathfinding';
import type { BattleState, BattleUnit } from '@/core/types';

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** IA tática reativa: protege arqueiros, flanqueia com cavalaria e recua em colapso. */
export function updateBattleAI(battle: BattleState): void {
  const enemies = battle.units.filter((u) => u.side === 'enemy' && !u.isDestroyed);
  const players = battle.units.filter((u) => u.side === 'player' && !u.isDestroyed && !u.isRouting);
  const activePlayers = players.length > 0 ? players : battle.units.filter((u) => u.side === 'player' && !u.isDestroyed);
  if (activePlayers.length === 0 || enemies.length === 0) return;

  const avgPlayerX = activePlayers.reduce((s, u) => s + u.x, 0) / activePlayers.length;
  const avgPlayerY = activePlayers.reduce((s, u) => s + u.y, 0) / activePlayers.length;

  for (const unit of enemies) {
    if (unit.isRouting) {
      unit.order = 'retreat';
      unit.targetX = battle.fieldWidth - 30;
      unit.targetY = clamp(unit.y, 120, battle.fieldHeight - 120);
      continue;
    }

    // Recuar se severamente enfraquecida
    if (unit.soldiers < unit.initialSoldiers * 0.16 && unit.morale < 30) {
      unit.order = 'retreat';
      unit.isRouting = true;
      continue;
    }

    // Encontrar alvo mais próximo
    let nearest = activePlayers[0];
    let bestD = dist(unit, nearest);
    for (const p of activePlayers) {
      const d = dist(unit, p);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }

    // Arqueiros e máquinas de cerco mantêm distância e atacam
    if (unit.range > 0) {
      if (bestD < unit.range * 0.45 && unit.typeId === 'arqueiros') {
        unit.order = 'move';
        unit.targetX = clamp(unit.x + 150, 200, battle.fieldWidth - 90);
        unit.targetY = clamp(unit.y, 100, battle.fieldHeight - 100);
        unit.waypoints = [{ x: unit.targetX, y: unit.targetY }];
      } else {
        unit.order = 'attack';
        unit.targetUnitId = nearest.id;
      }
      continue;
    }

    // Cavalaria busca flancos e arqueiros expostos
    if (unit.typeId === 'cavalaria') {
      const vulnerable = activePlayers.find(
        (p) => p.range > 0 || p.typeId === 'maquinas_cerco',
      );
      const chosen = vulnerable ?? nearest;
      unit.targetUnitId = chosen.id;

      if (dist(unit, chosen) > 190) {
        const flankSide = unit.y < avgPlayerY ? -1 : 1;
        const flankTarget = {
          x: clamp(chosen.x - 40, 120, battle.fieldWidth - 120),
          y: clamp(chosen.y + flankSide * 130, 80, battle.fieldHeight - 80),
        };
        unit.formation = 'cunha';
        unit.order = 'flank';
        unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, flankTarget);
      } else {
        unit.order = 'charge';
        unit.isCharging = true;
      }
      continue;
    }

    // Infantaria pesada / lanceiros / elefantes avançam em formação sólida
    if (unit.typeId === 'lanceiros' && activePlayers.some((p) => p.typeId === 'cavalaria' && dist(p, unit) < 220)) {
      unit.formation = 'defensiva';
    } else if (unit.typeId === 'elefantes_guerra') {
      unit.formation = 'cunha';
    } else if (avgPlayerX < unit.x - 240 && unit.typeId === 'infantaria_pesada') {
      unit.formation = 'linha';
    }

    unit.order = 'attack';
    unit.targetUnitId = nearest.id;
    if (!unit.isEngaged && bestD > 110) {
      unit.waypoints = findBattlePath(battle.features, battle.fieldWidth, battle.fieldHeight, unit, {
        x: nearest.x,
        y: nearest.y,
      });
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

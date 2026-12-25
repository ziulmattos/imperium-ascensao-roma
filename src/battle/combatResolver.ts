import { BALANCE, FORMATION_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import { isCavalryUnitType, isMountedOrBeastType } from './armyDeployment';
import { hasActiveAbility } from './battleAbilities';
import { getTerrainAt } from './battlePathfinding';
import type { BattleState, BattleUnit } from '@/core/types';

export type AttackAngle = 'front' | 'flank' | 'rear';

export function computeAttackAngle(attacker: BattleUnit, defender: BattleUnit): AttackAngle {
  const incomingAngle = Math.atan2(attacker.y - defender.y, attacker.x - defender.x);
  let diff = incomingAngle - defender.facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const absDiff = Math.abs(diff);

  if (absDiff > (Math.PI * 2) / 3) return 'rear';
  if (absDiff > Math.PI / 3) return 'flank';
  return 'front';
}

export interface DamageCalculation {
  casualties: number;
  moraleDamage: number;
  angle: AttackAngle;
}

export function calculateMeleeDamage(
  battle: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  dt: number,
): DamageCalculation {
  const aForm = FORMATION_BY_ID[attacker.formation];
  const dForm = FORMATION_BY_ID[defender.formation];
  const aDef = UNIT_BY_ID[attacker.typeId];
  const dDef = UNIT_BY_ID[defender.typeId];

  const aTerrain = getTerrainAt(battle.features, attacker.x, attacker.y);
  const dTerrain = getTerrainAt(battle.features, defender.x, defender.y);

  const rawAngle = computeAttackAngle(attacker, defender);
  const effectiveAngle: AttackAngle = dForm.immuneToFlank ? 'front' : rawAngle;
  let angleMult =
    effectiveAngle === 'rear'
      ? BALANCE.battle.rearMultiplier
      : effectiveAngle === 'flank'
        ? BALANCE.battle.flankMultiplier
        : 1.0;

  if (effectiveAngle !== 'front' && dForm.flankVulnerabilityMod) {
    angleMult *= dForm.flankVulnerabilityMod;
  }

  const elevationMult =
    aTerrain.elevation > dTerrain.elevation + 0.15 ? 1 + BALANCE.battle.elevationBonus : 1.0;

  const forestCavPenalty =
    isCavalryUnitType(attacker.typeId) && (aTerrain.inForest || dTerrain.inForest)
      ? 1 - BALANCE.battle.forestCavalryPenalty
      : 1.0;

  const isAttackerMountedOrBeast = isMountedOrBeastType(attacker.typeId);
  const isDefenderMountedOrBeast = isMountedOrBeastType(defender.typeId);

  const bonusVs = aDef.bonusVs[defender.typeId] ?? aDef.bonusVs[dDef.category] ?? 1.0;
  let chargeMult = attacker.isCharging ? aForm.chargeMod * 1.45 : 1.0;
  if (hasActiveAbility(attacker, 'investida_trovao') && attacker.isCharging) {
    chargeMult *= 1.38;
  }
  if (effectiveAngle === 'front' && dForm.antiCavalryMod && isAttackerMountedOrBeast) {
    chargeMult = 1 + (chargeMult - 1) * 0.25;
  }

  const attackerAntiCavBonus =
    aForm.antiCavalryMod && isDefenderMountedOrBeast ? 1.22 : 1.0;

  const warcryMod = hasActiveAbility(attacker, 'grito_guerra')
    ? attacker.typeId === 'guerreiros_jurados'
      ? 1.38
      : 1.28
    : 1.0;
  const thunderSustainedMod =
    hasActiveAbility(attacker, 'investida_trovao') && !attacker.isCharging ? 1.24 : 1.0;

  const fatiguePenalty = 1 - clamp(attacker.fatigue / 240, 0, 0.35);
  const xpBonus = 1 + attacker.experience * 0.06;
  const commanderMult =
    attacker.side === 'player'
      ? (1 + battle.playerCommanderSkill * 0.04) * battle.playerCombatMod
      : (1 + battle.enemyCommanderSkill * 0.04) * battle.enemyCombatMod;

  const numericalRatio = clamp(attacker.soldiers / Math.max(12, defender.soldiers), 0.55, 1.8);
  const effectiveAttack =
    attacker.attack *
    aForm.attackMod *
    bonusVs *
    attackerAntiCavBonus *
    warcryMod *
    thunderSustainedMod *
    angleMult *
    elevationMult *
    forestCavPenalty *
    chargeMult *
    fatiguePenalty *
    xpBonus *
    commanderMult *
    Math.sqrt(numericalRatio);

  const defenderAntiCavMult =
    effectiveAngle === 'front' && dForm.antiCavalryMod && isAttackerMountedOrBeast
      ? dForm.antiCavalryMod
      : 1.0;

  const directionalDefenseMod =
    effectiveAngle !== 'front' && dForm.flankVulnerabilityMod
      ? Math.min(1.0, dForm.defenseMod)
      : dForm.defenseMod;

  const ironWallDefMod = hasActiveAbility(defender, 'muralha_ferro') ? 1.4 : 1.0;

  const effectiveDefense = Math.max(
    4,
    defender.defense *
      directionalDefenseMod *
      defenderAntiCavMult *
      ironWallDefMod *
      (1 + defender.experience * 0.04) *
      (1 - clamp(defender.fatigue / 300, 0, 0.25)),
  );

  const rawRate = (effectiveAttack / (effectiveAttack + effectiveDefense * 0.65)) * (attacker.soldiers * 0.22);
  const casualties = Math.max(0.6 * dt, rawRate * dt);

  let moraleDamage = casualties * 0.48;
  if (effectiveAngle === 'flank') moraleDamage += 6.5 * dt;
  if (effectiveAngle === 'rear') moraleDamage += 13 * dt;
  if (attacker.typeId === 'elefantes_guerra' || attacker.typeId === 'carros_guerra') {
    moraleDamage += 5.5 * dt;
  }
  if (attacker.isCharging) moraleDamage += 7.5 * dt;
  if (hasActiveAbility(defender, 'muralha_ferro')) {
    moraleDamage *= 0.55;
  }
  moraleDamage *= 100 / Math.max(50, defender.discipline + 25);

  return { casualties, moraleDamage, angle: effectiveAngle };
}

export function calculateMissileDamage(
  battle: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
): number {
  const aDef = UNIT_BY_ID[attacker.typeId];
  const dDef = UNIT_BY_ID[defender.typeId];
  const dForm = FORMATION_BY_ID[defender.formation];
  const dTerrain = getTerrainAt(battle.features, defender.x, defender.y);

  const forestMod = dTerrain.inForest ? 1 - BALANCE.battle.forestMissileReduction : 1.0;
  const weatherMod =
    battle.weather === 'chuva'
      ? 1 - BALANCE.battle.rainMissilePenalty
      : battle.weather === 'neblina'
        ? 1 - BALANCE.battle.fogMissilePenalty
        : 1.0;
  const bonusVs = aDef.bonusVs[defender.typeId] ?? aDef.bonusVs[dDef.category] ?? 1.0;
  const sideMod = attacker.side === 'player' ? battle.playerCombatMod : battle.enemyCombatMod;

  let fireMod = 1.0;
  if (hasActiveAbility(attacker, 'flechas_incendiarias')) {
    fireMod = 1.3;
    if (defender.typeId === 'elefantes_guerra' || defender.typeId === 'carros_guerra') {
      fireMod *= 1.35;
    }
  }

  const base =
    attacker.attack *
    0.42 *
    (attacker.soldiers / Math.max(20, attacker.maxSoldiers)) *
    bonusVs *
    fireMod *
    forestMod *
    weatherMod *
    sideMod;

  const ironWallMissileMod = hasActiveAbility(defender, 'muralha_ferro') ? 1.35 : 1.0;
  return Math.max(1, base / Math.max(0.75, dForm.missileDefenseMod * ironWallMissileMod));
}

export function applyMoraleAndRouting(unit: BattleUnit, moraleLoss: number, dt: number): void {
  if (unit.isDestroyed) return;
  unit.morale = clamp(unit.morale - moraleLoss, 0, unit.maxMorale);

  if (!unit.isEngaged && !unit.isRouting && unit.soldiers > 0) {
    unit.morale = clamp(unit.morale + 1.4 * dt, 0, unit.maxMorale);
  }

  if (unit.morale <= BALANCE.battle.routingThreshold && !unit.isRouting) {
    unit.isRouting = true;
    unit.order = 'retreat';
    unit.targetUnitId = null;
  } else if (unit.isRouting && unit.morale >= BALANCE.battle.rallyThreshold && unit.soldiers > unit.initialSoldiers * 0.2) {
    unit.isRouting = false;
    unit.order = 'defend';
  }
}

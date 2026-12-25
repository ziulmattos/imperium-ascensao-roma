import { UNIT_BY_ID } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import type { BattleAbilityId, BattleState, BattleUnit } from '@/core/types';

export interface BattleAbilityDefinition {
  id: BattleAbilityId;
  name: string;
  shortName: string;
  description: string;
  cooldown: number;
  duration: number;
  hotkey: string;
  isGlobal?: boolean;
  flashLabel: string;
  flashColor: string;
}

export const BATTLE_ABILITY_DEFS: Record<BattleAbilityId, BattleAbilityDefinition> = {
  salva_pilos: {
    id: 'salva_pilos',
    name: 'Salva de Pilos',
    shortName: 'Pilos',
    description: 'Arremessa uma rajada devastadora de dardos (+45% de dano e -7 moral) contra inimigo até 175px.',
    cooldown: 18,
    duration: 0,
    hotkey: '1',
    flashLabel: 'PILUM!',
    flashColor: '#F0CA65',
  },
  grito_guerra: {
    id: 'grito_guerra',
    name: 'Grito de Guerra',
    shortName: 'Grito',
    description: 'Por 8s: +28% ataque (+38% Jurados), +16% velocidade e +10 moral. Jurados reduzem moral inimiga próxima.',
    cooldown: 24,
    duration: 8,
    hotkey: '2',
    flashLabel: 'GRITO DE GUERRA!',
    flashColor: '#FF7058',
  },
  muralha_ferro: {
    id: 'muralha_ferro',
    name: 'Muralha de Ferro',
    shortName: 'Muralha',
    description: 'Por 9s: +40% defesa, +35% defesa contra projéteis, -45% dano moral sofrido e -35% velocidade.',
    cooldown: 26,
    duration: 9,
    hotkey: '3',
    flashLabel: 'MURALHA DE FERRO!',
    flashColor: '#8CC7EB',
  },
  flechas_incendiarias: {
    id: 'flechas_incendiarias',
    name: 'Flechas Incendiárias',
    shortName: 'Fogo',
    description: 'Por 8s: projéteis flamejantes (+30% dano, 2x dano moral e +35% contra elefantes/carros).',
    cooldown: 22,
    duration: 8,
    hotkey: '4',
    flashLabel: 'FOGO!',
    flashColor: '#FF9B3D',
  },
  investida_trovao: {
    id: 'investida_trovao',
    name: 'Investida Trovão',
    shortName: 'Investida',
    description: 'Por 7s: ativa carga total, +32% velocidade, +38% impacto de carga e -12 fadiga.',
    cooldown: 24,
    duration: 7,
    hotkey: '5',
    flashLabel: 'INVESTIDA!',
    flashColor: '#F4D470',
  },
  tocar_cornu: {
    id: 'tocar_cornu',
    name: 'Tocar Cornu',
    shortName: 'Cornu',
    description: 'Comando geral: +14 moral e -12 fadiga em todo o exército, reagrupando tropas em fuga com >18% efetivo.',
    cooldown: 32,
    duration: 6,
    hotkey: 'T',
    isGlobal: true,
    flashLabel: 'REAGRUPAR!',
    flashColor: '#F7E08B',
  },
};

export const UNIT_ABILITY_ORDER: BattleAbilityId[] = [
  'salva_pilos',
  'grito_guerra',
  'muralha_ferro',
  'flechas_incendiarias',
  'investida_trovao',
];

export function hasActiveAbility(unit: BattleUnit, id: BattleAbilityId): boolean {
  return Boolean(unit.activeAbilities?.some((a) => a.id === id && a.remaining > 0));
}

export function getUnitAbilities(unit: BattleUnit): BattleAbilityId[] {
  return UNIT_BY_ID[unit.typeId]?.abilities ?? [];
}

export function getUnitAbilityCooldown(unit: BattleUnit, id: BattleAbilityId): number {
  return Math.max(0, unit.abilityCooldowns?.[id] ?? 0);
}

export function tickBattleAbilities(battle: BattleState, dt: number): void {
  battle.playerHornCooldown = Math.max(0, (battle.playerHornCooldown ?? 0) - dt);
  battle.enemyHornCooldown = Math.max(0, (battle.enemyHornCooldown ?? 0) - dt);

  for (const unit of battle.units) {
    if (unit.abilityCooldowns) {
      for (const key of Object.keys(unit.abilityCooldowns) as BattleAbilityId[]) {
        const cur = unit.abilityCooldowns[key] ?? 0;
        if (cur > 0) {
          unit.abilityCooldowns[key] = Math.max(0, cur - dt);
        }
      }
    }
    if (unit.activeAbilities && unit.activeAbilities.length > 0) {
      unit.activeAbilities = unit.activeAbilities
        .map((a) => ({ ...a, remaining: a.remaining - dt }))
        .filter((a) => a.remaining > 0);
    }
  }
}

function pushFlash(battle: BattleState, x: number, y: number, label: string, color: string): void {
  if (battle.flashes.length >= 20) battle.flashes.shift();
  battle.flashes.push({ x, y, timer: 0.95, label, color });
}

function setActiveBuff(unit: BattleUnit, id: BattleAbilityId, duration: number): void {
  const list = (unit.activeAbilities ?? []).filter((a) => a.id !== id);
  list.push({ id, remaining: duration });
  unit.activeAbilities = list;
}

export function activateUnitAbility(
  battle: BattleState,
  unitIds: string[],
  abilityId: BattleAbilityId,
  side: 'player' | 'enemy' = 'player',
): { activatedCount: number; message?: string } {
  if (battle.phase !== 'active') {
    return { activatedCount: 0, message: 'Inicie a batalha para usar habilidades.' };
  }
  if (abilityId === 'tocar_cornu') {
    const ok = activateCommanderHorn(battle, side);
    return {
      activatedCount: ok ? 1 : 0,
      message: ok ? undefined : 'Cornu em recarga.',
    };
  }

  const def = BATTLE_ABILITY_DEFS[abilityId];
  const aliveEnemies = battle.units.filter(
    (u) => u.side !== side && !u.isDestroyed && !u.isRetreated,
  );
  let activatedCount = 0;
  let eligibleButOutOfRange = 0;

  for (const unit of battle.units) {
    if (
      unit.side !== side ||
      !unitIds.includes(unit.id) ||
      unit.isDestroyed ||
      unit.isRetreated ||
      unit.isRouting
    ) {
      continue;
    }
    if (!getUnitAbilities(unit).includes(abilityId)) continue;
    if (getUnitAbilityCooldown(unit, abilityId) > 0) continue;

    if (abilityId === 'salva_pilos') {
      const preferred = unit.targetUnitId
        ? aliveEnemies.find((e) => e.id === unit.targetUnitId && Math.hypot(e.x - unit.x, e.y - unit.y) <= 175)
        : undefined;
      let target = preferred;
      if (!target) {
        let bestD = 175;
        for (const e of aliveEnemies) {
          const d = Math.hypot(e.x - unit.x, e.y - unit.y);
          if (d <= bestD) {
            bestD = d;
            target = e;
          }
        }
      }
      if (!target) {
        eligibleButOutOfRange += 1;
        continue;
      }

      const ratio = unit.soldiers / Math.max(20, unit.maxSoldiers);
      const dmg = Math.max(4, unit.attack * 0.58 * 1.45 * ratio);
      unit.facing = Math.atan2(target.y - unit.y, target.x - unit.x);
      battle.projectiles.push({
        id: `pilum_${battle.elapsedTime}_${unit.id}_${battle.projectiles.length}`,
        side: unit.side,
        startX: unit.x,
        startY: unit.y,
        x: unit.x,
        y: unit.y,
        targetX: target.x,
        targetY: target.y,
        targetUnitId: target.id,
        progress: 0,
        speed: 2.35,
        damage: dmg,
        arcHeight: 38,
        kind: 'javelin',
      });
      target.morale = clamp(target.morale - 7, 0, target.maxMorale);
      unit.abilityCooldowns = { ...(unit.abilityCooldowns ?? {}), [abilityId]: def.cooldown };
      pushFlash(battle, unit.x, unit.y - 12, def.flashLabel, def.flashColor);
      activatedCount += 1;
      continue;
    }

    if (abilityId === 'grito_guerra') {
      setActiveBuff(unit, abilityId, def.duration);
      unit.morale = clamp(unit.morale + 10, 0, unit.maxMorale);
      if (unit.typeId === 'guerreiros_jurados') {
        for (const e of aliveEnemies) {
          if (Math.hypot(e.x - unit.x, e.y - unit.y) <= 140) {
            e.morale = clamp(e.morale - 8, 0, e.maxMorale);
          }
        }
      }
      unit.abilityCooldowns = { ...(unit.abilityCooldowns ?? {}), [abilityId]: def.cooldown };
      pushFlash(battle, unit.x, unit.y - 14, def.flashLabel, def.flashColor);
      activatedCount += 1;
      continue;
    }

    if (abilityId === 'muralha_ferro') {
      setActiveBuff(unit, abilityId, def.duration);
      unit.abilityCooldowns = { ...(unit.abilityCooldowns ?? {}), [abilityId]: def.cooldown };
      pushFlash(battle, unit.x, unit.y - 14, def.flashLabel, def.flashColor);
      activatedCount += 1;
      continue;
    }

    if (abilityId === 'flechas_incendiarias') {
      setActiveBuff(unit, abilityId, def.duration);
      unit.abilityCooldowns = { ...(unit.abilityCooldowns ?? {}), [abilityId]: def.cooldown };
      pushFlash(battle, unit.x, unit.y - 14, def.flashLabel, def.flashColor);
      activatedCount += 1;
      continue;
    }

    if (abilityId === 'investida_trovao') {
      setActiveBuff(unit, abilityId, def.duration);
      unit.isCharging = true;
      unit.groupMoveSpeed = null;
      unit.fatigue = Math.max(0, unit.fatigue - 12);
      unit.abilityCooldowns = { ...(unit.abilityCooldowns ?? {}), [abilityId]: def.cooldown };
      pushFlash(battle, unit.x, unit.y - 14, def.flashLabel, def.flashColor);
      activatedCount += 1;
    }
  }

  if (activatedCount === 0 && abilityId === 'salva_pilos' && eligibleButOutOfRange > 0) {
    return { activatedCount: 0, message: 'Inimigo fora de alcance (175px).' };
  }
  return { activatedCount };
}

export function activateCommanderHorn(battle: BattleState, side: 'player' | 'enemy'): boolean {
  if (battle.phase !== 'active') return false;
  const cd = side === 'player' ? battle.playerHornCooldown : battle.enemyHornCooldown;
  if (cd > 0) return false;

  const def = BATTLE_ABILITY_DEFS.tocar_cornu;
  const allies = battle.units.filter(
    (u) => u.side === side && !u.isDestroyed && !u.isRetreated,
  );
  if (allies.length === 0) return false;

  for (const u of allies) {
    u.morale = clamp(u.morale + 14, 0, u.maxMorale);
    u.fatigue = Math.max(0, u.fatigue - 12);
    setActiveBuff(u, 'tocar_cornu', def.duration);
    if (u.isRouting && u.soldiers > u.initialSoldiers * 0.18) {
      u.isRouting = false;
      u.order = 'defend';
      u.waypoints = [];
    }
  }

  const avgX = allies.reduce((s, u) => s + u.x, 0) / allies.length;
  const avgY = allies.reduce((s, u) => s + u.y, 0) / allies.length;
  pushFlash(battle, avgX, avgY - 22, def.flashLabel, def.flashColor);

  if (side === 'player') battle.playerHornCooldown = def.cooldown;
  else battle.enemyHornCooldown = def.cooldown;
  return true;
}

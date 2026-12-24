import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  applyBattleOutcome,
  createBattleState,
  finishBattle,
  issueAttackNearestOrder,
  setUnitsFormation,
  startBattleCombat,
  stepBattleSimulation,
} from '@/battle/battleEngine';
import { getFormationOffsets } from '@/battle/formations';
import { findBattlePath } from '@/battle/battlePathfinding';
import { calculateMeleeDamage, computeAttackAngle } from '@/battle/combatResolver';
import { moveArmyToTerritory } from '@/military/militarySystem';
import type { FormationId } from '@/core/types';

describe('Motor de Batalha Tática', () => {
  it('gera posições coerentes para todas as 7 formações', () => {
    const formations: FormationId[] = [
      'linha',
      'coluna',
      'cunha',
      'defensiva',
      'testudo',
      'flancos_reforcados',
      'reserva_estrategica',
    ];
    for (const f of formations) {
      const offsets = getFormationOffsets(f, 20);
      expect(offsets).toHaveLength(20);
      for (const p of offsets) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
      }
    }
  });

  it('aplica multiplicadores de flanco e retaguarda superiores ao ataque frontal', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_2', 'sicilia');
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    const pUnit = battle.units.find((u) => u.side === 'player')!;
    const eUnit = battle.units.find((u) => u.side === 'enemy')!;

    eUnit.facing = 0; // Olhando para +x (leste)
    // Ataque frontal (+x)
    pUnit.x = eUnit.x + 40;
    pUnit.y = eUnit.y;
    expect(computeAttackAngle(pUnit, eUnit)).toBe('front');
    const frontDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    // Ataque pelo flanco (sul)
    pUnit.x = eUnit.x;
    pUnit.y = eUnit.y + 40;
    expect(computeAttackAngle(pUnit, eUnit)).toBe('flank');
    const flankDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    // Ataque pela retaguarda (-x)
    pUnit.x = eUnit.x - 40;
    pUnit.y = eUnit.y;
    expect(computeAttackAngle(pUnit, eUnit)).toBe('rear');
    const rearDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    expect(flankDmg.casualties).toBeGreaterThan(frontDmg.casualties);
    expect(rearDmg.casualties).toBeGreaterThan(flankDmg.casualties);
    expect(rearDmg.moraleDamage).toBeGreaterThan(frontDmg.moraleDamage);
  });

  it('calcula rota A* desviando de obstáculos bloqueados', () => {
    const path = findBattlePath(
      [{ id: 'r1', type: 'rochedo', x: 800, y: 480, radiusX: 90, radiusY: 160, elevation: 0 }],
      1600,
      960,
      { x: 500, y: 480 },
      { x: 1100, y: 480 },
    );
    expect(path.length).toBeGreaterThan(1);
    const last = path[path.length - 1];
    expect(Math.hypot(last.x - 1100, last.y - 480)).toBeLessThan(60);
  });

  it('executa combate completo em tempo real e conquista território em vitória', () => {
    const camp = createInitialCampaignState('recruta');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'cisalpina', true);
    const battle = createBattleState(atk.state, atk.state.pendingBattle!, 3);

    const playerIds = battle.units.filter((u) => u.side === 'player').map((u) => u.id);
    setUnitsFormation(battle, playerIds, 'testudo');
    expect(battle.units.find((u) => u.id === playerIds[0])?.formation).toBe('testudo');

    startBattleCombat(battle);
    issueAttackNearestOrder(battle, playerIds);

    for (let i = 0; i < 600 && battle.phase === 'active'; i++) {
      stepBattleSimulation(battle, 0.05);
    }

    const res = battle.result ?? finishBattle(battle, 'player');
    expect(res.enemyLosses).toBeGreaterThan(0);

    const after = applyBattleOutcome(atk.state, res);
    if (res.playerWon) {
      expect(after.territories.cisalpina.ownerId).toBe('rome');
      expect(after.stats.battlesWon).toBe(1);
    }
    expect(after.pendingBattle).toBeNull();
  });

  it('engaja e remove ou recua todos os exércitos inimigos ao conquistar província com 2 defensores', () => {
    const camp = createInitialCampaignState('recruta');
    // Move segundo exército gaulês para reforçar Gália Cisalpina
    camp.armies.army_gaul_3.territoryId = 'cisalpina';

    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'cisalpina', true);
    expect(atk.battleTriggered).toBe(true);
    expect(atk.state.pendingBattle?.defenderArmyIds).toContain('army_gaul_1');
    expect(atk.state.pendingBattle?.defenderArmyIds).toContain('army_gaul_3');

    const battle = createBattleState(atk.state, atk.state.pendingBattle!, 3);
    const enemyUnits = battle.units.filter((u) => u.side === 'enemy' && !u.isGarrison);
    const sourceArmyIds = new Set(enemyUnits.map((u) => u.sourceArmyId));
    expect(sourceArmyIds.has('army_gaul_1')).toBe(true);
    expect(sourceArmyIds.has('army_gaul_3')).toBe(true);

    const res = finishBattle(battle, 'player');
    const after = applyBattleOutcome(atk.state, res);

    expect(after.territories.cisalpina.ownerId).toBe('rome');
    const strandedEnemies = Object.values(after.armies).filter(
      (a) => a.territoryId === 'cisalpina' && a.factionId !== 'rome',
    );
    expect(strandedEnemies).toHaveLength(0);
  });
});

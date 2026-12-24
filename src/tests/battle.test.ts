import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  applyBattleOutcome,
  createBattleState,
  finishBattle,
  issueAttackNearestOrder,
  issueRetreatOrder,
  setUnitsFormation,
  startBattleCombat,
  stepBattleSimulation,
} from '@/battle/battleEngine';
import { getFormationOffsets } from '@/battle/formations';
import { findBattlePath } from '@/battle/battlePathfinding';
import { calculateMeleeDamage, computeAttackAngle } from '@/battle/combatResolver';
import { mergeArmiesInTerritory, moveArmyToTerritory } from '@/military/militarySystem';
import { makeUnit } from '@/core/createInitialState';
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
    const atk = moveArmyToTerritory(camp, 'army_rome_2', 'cartago');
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
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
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
      expect(after.territories.galia.ownerId).toBe('rome');
      expect(after.stats.battlesWon).toBe(1);
    }
    expect(after.pendingBattle).toBeNull();
  });

  it('engaja e remove ou recua todos os exércitos inimigos ao conquistar província com 2 defensores', () => {
    const camp = createInitialCampaignState('recruta');
    // Move segundo exército gaulês para reforçar a Gália
    camp.armies.army_gaul_2.territoryId = 'galia';

    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
    expect(atk.battleTriggered).toBe(true);
    expect(atk.state.pendingBattle?.defenderArmyIds).toContain('army_gaul_1');
    expect(atk.state.pendingBattle?.defenderArmyIds).toContain('army_gaul_2');

    const battle = createBattleState(atk.state, atk.state.pendingBattle!, 3);
    const enemyUnits = battle.units.filter((u) => u.side === 'enemy' && !u.isGarrison);
    const sourceArmyIds = new Set(enemyUnits.map((u) => u.sourceArmyId));
    expect(sourceArmyIds.has('army_gaul_1')).toBe(true);
    expect(sourceArmyIds.has('army_gaul_2')).toBe(true);

    const res = finishBattle(battle, 'player');
    const after = applyBattleOutcome(atk.state, res);

    expect(after.territories.galia.ownerId).toBe('rome');
    const strandedEnemies = Object.values(after.armies).filter(
      (a) => a.territoryId === 'galia' && a.factionId !== 'rome',
    );
    expect(strandedEnemies).toHaveLength(0);
  });

  it('preserva todas as unidades ao reunir legiões (9 unidades) e reservas acima do limite de 12', () => {
    const camp = createInitialCampaignState('legado');
    const merged = mergeArmiesInTerritory(camp, 'army_rome_1', 'army_rome_2');
    expect(merged.ok).toBe(true);
    expect(merged.state.armies.army_rome_1.units).toHaveLength(9);

    const atk9 = moveArmyToTerritory(merged.state, 'army_rome_1', 'macedonia', true);
    const battle9 = createBattleState(atk9.state, atk9.state.pendingBattle!);
    expect(battle9.units.filter((u) => u.side === 'player')).toHaveLength(9);
    const res9 = finishBattle(battle9, 'player');
    const after9 = applyBattleOutcome(atk9.state, res9);
    expect(after9.armies.army_rome_1.units).toHaveLength(9);

    // Adiciona mais 4 unidades (total 13 > limite 12) para validar preservação de reserva intacta
    const reserveUnit = makeUnit('auxiliares', 'reserve_test', 0);
    const army13 = structuredClone(merged.state);
    army13.armies.army_rome_1.units.push(
      makeUnit('infantaria_leve', 'r1', 0),
      makeUnit('arqueiros', 'r2', 0),
      makeUnit('lanceiros', 'r3', 0),
      reserveUnit,
    );
    expect(army13.armies.army_rome_1.units).toHaveLength(13);

    const atk13 = moveArmyToTerritory(army13, 'army_rome_1', 'macedonia', true);
    const battle13 = createBattleState(atk13.state, atk13.state.pendingBattle!);
    expect(battle13.units.filter((u) => u.side === 'player')).toHaveLength(12);
    const res13 = finishBattle(battle13, 'player');
    const after13 = applyBattleOutcome(atk13.state, res13);
    expect(after13.armies.army_rome_1.units).toHaveLength(13);
    expect(after13.armies.army_rome_1.units.some((u) => u.id === reserveUnit.id)).toBe(true);
  });

  it('preserva sobreviventes na retirada ordenada e permite cancelar antes da borda', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'macedonia', true);
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    const playerUnits = battle.units.filter((u) => u.side === 'player');
    const retreating = playerUnits[0];
    const cancelTarget = playerUnits[1];
    const startSoldiers = retreating.soldiers;

    startBattleCombat(battle);
    issueRetreatOrder(battle, [retreating.id, cancelTarget.id]);
    expect(retreating.order).toBe('retreat');
    expect(retreating.isRouting).toBe(false);

    // Cancela retirada da segunda unidade com nova ordem de ataque
    issueAttackNearestOrder(battle, [cancelTarget.id]);
    expect(cancelTarget.order).toBe('attack');
    expect(cancelTarget.isRetreated).toBe(false);

    // Posiciona a primeira próxima à borda oeste e avança simulação até cruzar x <= 12
    retreating.x = 20;
    for (let i = 0; i < 6 && !retreating.isRetreated; i++) {
      stepBattleSimulation(battle, 0.05);
    }
    expect(retreating.isRetreated).toBe(true);
    expect(retreating.isDestroyed).toBe(false);
    expect(retreating.soldiers).toBe(startSoldiers);

    const res = finishBattle(battle, 'player');
    expect(res.playerRetreatedCount).toBe(1);
    expect(res.survivingPlayerUnits.some((u) => u.sourceUnitId === retreating.sourceUnitId)).toBe(true);
  });

  it('atribui bioma e vegetação corretos à batalha e dispara dardos (javelin) com auxiliares', () => {
    const camp = createInitialCampaignState('legado');

    // Cartago -> árido / palmeiras
    const atkCartago = moveArmyToTerritory(camp, 'army_rome_2', 'cartago');
    const bDesert = createBattleState(atkCartago.state, atkCartago.state.pendingBattle!);
    expect(bDesert.biome).toBe('arid');
    expect(bDesert.treeStyle).toBe('palm');

    // Gália -> floresta / pinheiros
    const atkGalia = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
    const bForest = createBattleState(atkGalia.state, atkGalia.state.pendingBattle!);
    expect(bForest.biome).toBe('forest');

    // Macedônia -> mediterrâneo / oliveiras
    const atkMac = moveArmyToTerritory(camp, 'army_rome_1', 'macedonia', true);
    const bMed = createBattleState(atkMac.state, atkMac.state.pendingBattle!);
    expect(bMed.biome).toBe('mediterranean');

    // Disparo de dardos (javelin) por unidade auxiliar em alcance
    const aux = bMed.units.find((u) => u.side === 'player')!;
    const enemy = bMed.units.find((u) => u.side === 'enemy')!;
    aux.typeId = 'auxiliares';
    aux.range = 140;
    aux.attackCooldown = 0;
    aux.x = enemy.x - 100;
    aux.y = enemy.y;
    aux.order = 'attack';
    aux.targetUnitId = enemy.id;
    startBattleCombat(bMed);
    stepBattleSimulation(bMed, 0.05);
    expect(bMed.projectiles.some((p) => p.kind === 'javelin')).toBe(true);
  });
});

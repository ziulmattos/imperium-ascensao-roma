import { describe, expect, it } from 'vitest';
import { HISTORICAL_BATTLE_BY_ID } from '@/core/dataRegistry';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  createBattleState,
  startBattleCombat,
  stepBattleSimulation,
} from '@/battle/battleEngine';
import {
  applyCavalryStrategy,
  applyInfantryStrategy,
  applyOpeningDoctrine,
  applyRangedStrategy,
  clearBattlePlan,
  executeBattlePlansOnStart,
  getUnitsByArm,
  setUnitsManualPlanAttack,
  setUnitsManualPlanLine,
  setUnitsManualPlanWaypoint,
} from '@/battle/battlePlan';
import { createHistoricalBattleState } from '@/historical/historicalBattleEngine';
import { moveArmyToTerritory } from '@/military/militarySystem';
import { useGameStore } from '@/store/gameStore';

function makeZamaBattle() {
  return createHistoricalBattleState(HISTORICAL_BATTLE_BY_ID.zama_202, 'legado', 1);
}

describe('Plano de Batalha Estratégico Pré-Batalha (v0.8.0)', () => {
  it('separa corretamente infantaria, cavalaria e atiradores em batalhas históricas e de campanha', () => {
    const zama = makeZamaBattle();
    const all = getUnitsByArm(zama, 'all');
    const inf = getUnitsByArm(zama, 'infantry');
    const cav = getUnitsByArm(zama, 'cavalry');
    const ranged = getUnitsByArm(zama, 'ranged');

    expect(all.length).toBeGreaterThanOrEqual(6);
    expect(inf.length).toBeGreaterThan(0);
    expect(cav.length).toBeGreaterThan(0);
    expect(ranged.length).toBeGreaterThan(0);
    expect(inf.length + cav.length + ranged.length).toBe(all.length);

    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
    const campBattle = createBattleState(atk.state, atk.state.pendingBattle!);
    const cAll = getUnitsByArm(campBattle, 'all');
    const cInf = getUnitsByArm(campBattle, 'infantry');
    const cCav = getUnitsByArm(campBattle, 'cavalry');
    const cRanged = getUnitsByArm(campBattle, 'ranged');
    expect(cInf.length + cCav.length + cRanged.length).toBe(cAll.length);
  });

  it('aplica as 4 doutrinas de abertura com preset, formações e planos por arma', () => {
    const zama1 = makeZamaBattle();
    applyOpeningDoctrine(zama1, 'martelo_bigorna');
    expect(zama1.openingDoctrine).toBe('martelo_bigorna');
    expect(zama1.deploymentPreset).toBe('acies');
    expect(getUnitsByArm(zama1, 'infantry').every((u) => u.battlePlan?.kind === 'defend')).toBe(true);
    expect(getUnitsByArm(zama1, 'cavalry').every((u) => u.battlePlan?.kind === 'flank')).toBe(true);
    expect(getUnitsByArm(zama1, 'ranged').every((u) => u.battlePlan?.kind === 'fire_volley')).toBe(true);

    const zama2 = makeZamaBattle();
    applyOpeningDoctrine(zama2, 'pinca_canas');
    expect(zama2.deploymentPreset).toBe('meia_lua');
    expect(zama2.armStrategies?.ranged).toBe('focar_prioritarios');
    expect(getUnitsByArm(zama2, 'ranged').every((u) => u.battlePlan?.targetPriority === 'high_value')).toBe(true);

    const zama3 = makeZamaBattle();
    applyOpeningDoctrine(zama3, 'defesa_terreno');
    expect(zama3.deploymentPreset).toBe('falange_cerrada');
    expect(getUnitsByArm(zama3, 'cavalry').every((u) => u.battlePlan?.kind === 'guard_flank')).toBe(true);
    expect(getUnitsByArm(zama3, 'ranged').every((u) => u.formation === 'escaramuca')).toBe(true);

    const zama4 = makeZamaBattle();
    applyOpeningDoctrine(zama4, 'assalto_geral');
    expect(zama4.deploymentPreset).toBe('triplex_acies');
    expect(getUnitsByArm(zama4, 'infantry').every((u) => u.battlePlan?.kind === 'attack')).toBe(true);
    expect(getUnitsByArm(zama4, 'cavalry').every((u) => u.battlePlan?.kind === 'charge')).toBe(true);
  });

  it('aplica todas as estratégias individuais de Infantaria, Cavalaria e Atiradores', () => {
    const battle = makeZamaBattle();

    applyInfantryStrategy(battle, 'avancar_linha');
    expect(getUnitsByArm(battle, 'infantry').every((u) => u.battlePlan?.waypoints.length === 1)).toBe(true);

    applyInfantryStrategy(battle, 'choque_concentrado');
    expect(getUnitsByArm(battle, 'infantry').every((u) => u.battlePlan?.label === 'Choque Central')).toBe(true);

    applyInfantryStrategy(battle, 'reserva_tatica');
    expect(getUnitsByArm(battle, 'infantry').every((u) => u.formation === 'reserva_estrategica')).toBe(true);
    expect(getUnitsByArm(battle, 'infantry').every((u) => u.battlePlan?.delaySeconds === 6)).toBe(true);

    applyCavalryStrategy(battle, 'flanquear_norte');
    const northCav = getUnitsByArm(battle, 'cavalry');
    expect(northCav.every((u) => u.battlePlan?.kind === 'flank' && u.battlePlan.waypoints.length === 2)).toBe(true);
    expect(northCav[0].battlePlan!.waypoints[0].y).toBeLessThan(battle.fieldHeight / 2);

    applyCavalryStrategy(battle, 'flanquear_sul');
    const southCav = getUnitsByArm(battle, 'cavalry');
    expect(southCav[0].battlePlan!.waypoints[0].y).toBeGreaterThan(battle.fieldHeight / 2);

    applyCavalryStrategy(battle, 'pinca_alas');
    const pincaCav = getUnitsByArm(battle, 'cavalry');
    if (pincaCav.length >= 2) {
      expect(pincaCav.some((u) => u.battlePlan?.label === 'Pinça Norte')).toBe(true);
      expect(pincaCav.some((u) => u.battlePlan?.label === 'Pinça Sul')).toBe(true);
    }

    applyCavalryStrategy(battle, 'proteger_flancos');
    expect(getUnitsByArm(battle, 'cavalry').every((u) => u.battlePlan?.kind === 'guard_flank')).toBe(true);

    applyCavalryStrategy(battle, 'carga_frontal');
    expect(getUnitsByArm(battle, 'cavalry').every((u) => u.battlePlan?.kind === 'charge' && u.formation === 'cunha')).toBe(true);

    applyRangedStrategy(battle, 'apoio_linha');
    expect(getUnitsByArm(battle, 'ranged').every((u) => u.battlePlan?.kind === 'fire_volley')).toBe(true);

    applyRangedStrategy(battle, 'focar_prioritarios');
    const enemyElephants = battle.units.find((u) => u.side === 'enemy' && u.typeId === 'elefantes_guerra');
    if (enemyElephants) {
      const rangedTargetId = getUnitsByArm(battle, 'ranged')[0].battlePlan?.targetUnitId;
      const targeted = battle.units.find((u) => u.id === rangedTargetId);
      expect(targeted?.typeId).toBe('elefantes_guerra');
    }

    applyRangedStrategy(battle, 'escaramuca_segura');
    expect(getUnitsByArm(battle, 'ranged').every((u) => u.formation === 'escaramuca')).toBe(true);
  });

  it('permite encadear waypoints, traçar linha prevista, atacar após rota e limpar plano', () => {
    const battle = makeZamaBattle();
    const cav = getUnitsByArm(battle, 'cavalry')[0];
    const enemy = battle.units.find((u) => u.side === 'enemy')!;

    setUnitsManualPlanWaypoint(battle, [cav.id], { x: 760, y: 150 }, false);
    expect(cav.battlePlan?.waypoints).toHaveLength(1);
    expect(cav.battlePlan?.label).toBe('Rota (1)');

    setUnitsManualPlanWaypoint(battle, [cav.id], { x: 1120, y: 160 }, true);
    expect(cav.battlePlan?.waypoints).toHaveLength(2);
    expect(cav.battlePlan?.label).toBe('Rota (2)');

    setUnitsManualPlanAttack(battle, [cav.id], enemy.id, true);
    expect(cav.battlePlan?.waypoints).toHaveLength(2);
    expect(cav.battlePlan?.targetUnitId).toBe(enemy.id);
    expect(cav.battlePlan?.label).toBe('Rota + Ataque');

    const inf = getUnitsByArm(battle, 'infantry');
    setUnitsManualPlanLine(battle, inf.map((u) => u.id), { x: 780, y: 260 }, { x: 780, y: 580 });
    expect(inf.every((u) => u.battlePlan?.label === 'Linha Prevista')).toBe(true);

    clearBattlePlan(battle, [cav.id]);
    expect(cav.battlePlan).toBeNull();
    expect(inf[0].battlePlan).not.toBeNull();

    clearBattlePlan(battle);
    expect(battle.units.filter((u) => u.side === 'player').every((u) => u.battlePlan == null)).toBe(true);
    expect(battle.openingDoctrine).toBe('custom');
  });

  it('ordens da barra inferior no pré-batalha agendam plano sem iniciar combate', () => {
    const battle = makeZamaBattle();
    useGameStore.setState({
      battle,
      screen: 'battle',
      activeModal: 'none',
      selectedBattleUnitIds: getUnitsByArm(battle, 'infantry').map((u) => u.id),
      battleSnapshotVersion: 0,
    });

    const store = useGameStore.getState();
    store.commandAttackNearest();
    expect(useGameStore.getState().battle?.phase).toBe('deployment');
    expect(getUnitsByArm(battle, 'infantry')[0].battlePlan?.kind).toBe('attack');

    store.commandFlankUnits();
    expect(useGameStore.getState().battle?.phase).toBe('deployment');
    expect(getUnitsByArm(battle, 'infantry')[0].battlePlan?.kind).toBe('flank');

    store.commandChargeUnits();
    expect(useGameStore.getState().battle?.phase).toBe('deployment');
    expect(getUnitsByArm(battle, 'cavalry')[0].battlePlan?.kind).toBe('charge');

    store.commandFireVolley();
    expect(useGameStore.getState().battle?.phase).toBe('deployment');
    expect(getUnitsByArm(battle, 'ranged')[0].battlePlan?.kind).toBe('fire_volley');
  });

  it('executa reserva temporizada (6s), liberação por proximidade e flanco até engajar', () => {
    // 1. Reserva temporizada permanece parada até 6s
    const b1 = makeZamaBattle();
    applyInfantryStrategy(b1, 'reserva_tatica');
    const inf1 = getUnitsByArm(b1, 'infantry')[0];
    // Afasta inimigos para não disparar liberação antecipada
    for (const e of b1.units.filter((u) => u.side === 'enemy')) {
      e.x = 1350;
      e.order = 'defend';
    }
    const startX = inf1.x;
    startBattleCombat(b1);
    expect(inf1.planDelayRemaining).toBe(6);

    for (let i = 0; i < 40; i++) stepBattleSimulation(b1, 0.05); // 2s
    expect(inf1.planDelayRemaining).toBeGreaterThan(3.5);
    expect(Math.abs(inf1.x - startX)).toBeLessThan(12);

    for (let i = 0; i < 120; i++) stepBattleSimulation(b1, 0.05); // +6s -> total 8s
    expect(inf1.planDelayRemaining).toBe(0);
    expect(inf1.x).toBeGreaterThan(startX + 15);

    // 2. Liberação antecipada se inimigo entrar a < 130px
    const b2 = makeZamaBattle();
    applyInfantryStrategy(b2, 'reserva_tatica');
    const inf2 = getUnitsByArm(b2, 'infantry')[0];
    const enemy2 = b2.units.find((u) => u.side === 'enemy')!;
    enemy2.x = inf2.x + 100;
    enemy2.y = inf2.y;
    executeBattlePlansOnStart(b2);
    b2.phase = 'active';
    stepBattleSimulation(b2, 0.05);
    expect(inf2.planDelayRemaining).toBe(0);

    // 3. Cavalaria conclui arco de flanco e fecha sobre inimigo automaticamente
    const b3 = makeZamaBattle();
    applyCavalryStrategy(b3, 'flanquear_norte');
    const cav3 = getUnitsByArm(b3, 'cavalry')[0];
    for (const e of b3.units.filter((u) => u.side === 'enemy')) {
      e.order = 'defend';
    }
    startBattleCombat(b3);
    expect(cav3.order).toBe('flank');
    expect(cav3.waypoints.length).toBeGreaterThan(1);
    const enemyTarget = b3.units.find((u) => u.side === 'enemy')!;
    // Simula conclusão de waypoints
    cav3.waypoints = [];
    cav3.x = enemyTarget.x + 130;
    cav3.y = enemyTarget.y - 10;
    for (let i = 0; i < 60 && b3.phase === 'active'; i++) {
      stepBattleSimulation(b3, 0.05);
    }
    expect(cav3.order === 'attack' || cav3.isEngaged || cav3.kills > 0).toBe(true);
  });

  it('atiradores com foco prioritário disparam contra elefantes de guerra em Zama', () => {
    const zama = makeZamaBattle();
    applyRangedStrategy(zama, 'focar_prioritarios');
    const ranged = getUnitsByArm(zama, 'ranged')[0];
    const elephant = zama.units.find((u) => u.side === 'enemy' && u.typeId === 'elefantes_guerra')!;
    expect(elephant).toBeDefined();
    ranged.x = elephant.x - 140;
    ranged.y = elephant.y;
    ranged.attackCooldown = 0;
    startBattleCombat(zama);
    stepBattleSimulation(zama, 0.05);
    const fired = zama.projectiles.find((p) => p.side === 'player');
    expect(fired).toBeDefined();
    expect(fired?.targetUnitId).toBe(elephant.id);
  });
});

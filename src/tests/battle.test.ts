import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  applyBattleOutcome,
  applyPlayerDeploymentPreset,
  createBattleState,
  finishBattle,
  issueAttackNearestOrder,
  issueLineMoveOrder,
  issueRetreatOrder,
  setUnitsFormation,
  startBattleCombat,
  stepBattleSimulation,
} from '@/battle/battleEngine';
import {
  activateCommanderHorn,
  activateUnitAbility,
  getUnitAbilityCooldown,
} from '@/battle/battleAbilities';
import { isCavalryWing, isFrontLine, isRangedSupport } from '@/battle/armyDeployment';
import { getFormationOffsets } from '@/battle/formations';
import { findBattlePath } from '@/battle/battlePathfinding';
import {
  calculateMeleeDamage,
  calculateMissileDamage,
  computeAttackAngle,
} from '@/battle/combatResolver';
import { mergeArmiesInTerritory, moveArmyToTerritory } from '@/military/militarySystem';
import { makeUnit } from '@/core/createInitialState';
import type { DeploymentPresetId, FormationId } from '@/core/types';

describe('Motor de Batalha Tática', () => {
  it('gera posições coerentes para todas as 10 formações', () => {
    const formations: FormationId[] = [
      'linha',
      'coluna',
      'cunha',
      'defensiva',
      'testudo',
      'falange',
      'orbis',
      'escaramuca',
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

    // Cartago -> árido / estepe tunisiense sem rios
    const atkCartago = moveArmyToTerritory(camp, 'army_rome_2', 'cartago');
    const bDesert = createBattleState(atkCartago.state, atkCartago.state.pendingBattle!);
    expect(bDesert.biome).toBe('arid');
    expect(bDesert.treeStyle).toBe('palm');
    expect(bDesert.environmentTheme).toBe('tunisia_steppe');
    expect(bDesert.features.some((f) => f.type === 'rio')).toBe(false);

    // Egito -> delta do Nilo com rio contínuo e vaus
    const campForEgito = structuredClone(camp);
    campForEgito.armies.army_rome_2.territoryId = 'cartago';
    campForEgito.armies.army_rome_2.movementPoints = 2;
    const atkEgito = moveArmyToTerritory(campForEgito, 'army_rome_2', 'egito', true);
    const bNile = createBattleState(atkEgito.state, atkEgito.state.pendingBattle!);
    expect(bNile.environmentTheme).toBe('nile_delta');
    expect(bNile.features.some((f) => f.type === 'rio')).toBe(true);
    expect(bNile.features.some((f) => f.type === 'vau')).toBe(true);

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

  it('orbis anula penalidades de flanco e retaguarda', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_2', 'cartago');
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    const pUnit = battle.units.find((u) => u.side === 'player')!;
    const eUnit = battle.units.find((u) => u.side === 'enemy')!;

    eUnit.formation = 'orbis';
    eUnit.facing = 0;

    pUnit.x = eUnit.x + 40;
    pUnit.y = eUnit.y;
    const frontDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    pUnit.x = eUnit.x;
    pUnit.y = eUnit.y + 40;
    const flankDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    pUnit.x = eUnit.x - 40;
    pUnit.y = eUnit.y;
    const rearDmg = calculateMeleeDamage(battle, pUnit, eUnit, 1);

    expect(frontDmg.angle).toBe('front');
    expect(flankDmg.angle).toBe('front');
    expect(rearDmg.angle).toBe('front');
    expect(flankDmg.casualties).toBeCloseTo(frontDmg.casualties, 4);
    expect(rearDmg.casualties).toBeCloseTo(frontDmg.casualties, 4);
    expect(rearDmg.moraleDamage).toBeCloseTo(frontDmg.moraleDamage, 4);
  });

  it('falange reforça defesa frontal contra cavalaria e sofre mais dano pelos flancos', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_2', 'cartago');
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    const cav = battle.units.find((u) => u.side === 'player')!;
    const def = battle.units.find((u) => u.side === 'enemy')!;

    cav.typeId = 'cavalaria';
    cav.isCharging = true;
    def.facing = 0;

    // Ataque frontal: falange vs linha
    cav.x = def.x + 40;
    cav.y = def.y;
    def.formation = 'linha';
    const vsLinhaFront = calculateMeleeDamage(battle, cav, def, 1);
    def.formation = 'falange';
    const vsFalangeFront = calculateMeleeDamage(battle, cav, def, 1);
    expect(vsFalangeFront.casualties).toBeLessThan(vsLinhaFront.casualties);

    // Ataque pelo flanco: falange é mais vulnerável que linha
    cav.isCharging = false;
    cav.x = def.x;
    cav.y = def.y + 40;
    def.formation = 'linha';
    const vsLinhaFlank = calculateMeleeDamage(battle, cav, def, 1);
    def.formation = 'falange';
    const vsFalangeFlank = calculateMeleeDamage(battle, cav, def, 1);
    expect(vsFalangeFlank.casualties).toBeGreaterThan(vsLinhaFlank.casualties);
  });

  it('aplica os 4 presets históricos em formação cerrada (infantaria à frente, arqueiros atrás, cavalaria nas alas)', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);

    const presets: DeploymentPresetId[] = ['acies', 'triplex_acies', 'falange_cerrada', 'meia_lua'];
    for (const preset of presets) {
      applyPlayerDeploymentPreset(battle, preset);
      expect(battle.deploymentPreset).toBe(preset);
      const pUnits = battle.units.filter((u) => u.side === 'player');
      const front = pUnits.filter(isFrontLine).sort((a, b) => a.y - b.y);
      const ranged = pUnits.filter(isRangedSupport);
      const cav = pUnits.filter(isCavalryWing);

      if (front.length >= 2 && preset !== 'triplex_acies') {
        for (let i = 1; i < front.length; i++) {
          expect(Math.abs(front[i].y - front[i - 1].y)).toBeLessThanOrEqual(82);
        }
      }
      if (front.length > 0 && ranged.length > 0) {
        const minFrontX = Math.min(...front.map((u) => u.x));
        for (const r of ranged) {
          expect(r.x).toBeLessThan(minFrontX);
        }
      }
      if (front.length > 0 && cav.length > 0) {
        const minFrontY = Math.min(...front.map((u) => u.y));
        const maxFrontY = Math.max(...front.map((u) => u.y));
        for (const c of cav) {
          expect(c.y < minFrontY || c.y > maxFrontY).toBe(true);
        }
      }
    }
  });

  it('alinha tropas com issueLineMoveOrder, sincroniza velocidade e distribui alvos no ataque em grupo', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'macedonia', true);
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    const playerUnits = battle.units.filter((u) => u.side === 'player');
    const playerIds = playerUnits.map((u) => u.id);

    startBattleCombat(battle);
    expect(battle.formationLock).toBe(true);

    // Arraste vertical de cima para baixo -> unidades alinhadas olhando para leste (facing ~ 0)
    issueLineMoveOrder(battle, playerIds, { x: 640, y: 260 }, { x: 640, y: 680 });
    for (const u of playerUnits) {
      expect(u.order).toBe('move');
      expect(u.desiredFacing).toBeCloseTo(0, 2);
      expect(u.groupMoveSpeed).not.toBeNull();
    }
    const speeds = new Set(playerUnits.map((u) => Number(u.groupMoveSpeed?.toFixed(2))));
    expect(speeds.size).toBe(1);

    // Ataque em grupo distribui coortes corpo a corpo entre inimigos distintos
    const enemies = battle.units.filter((u) => u.side === 'enemy');
    if (enemies.length >= 2) {
      issueAttackNearestOrder(battle, playerIds);
      const meleeUnits = playerUnits.filter((u) => u.range === 0);
      if (meleeUnits.length >= 2) {
        const distinctTargets = new Set(meleeUnits.map((u) => u.targetUnitId));
        expect(distinctTargets.size).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('ativa todas as 6 habilidades táticas com recargas, buffs, choque moral e projéteis incendiários', () => {
    const camp = createInitialCampaignState('legado');
    const atk = moveArmyToTerritory(camp, 'army_rome_1', 'galia', true);
    const battle = createBattleState(atk.state, atk.state.pendingBattle!);
    startBattleCombat(battle);

    const praetorian = battle.units.find((u) => u.side === 'player' && u.typeId === 'guarda_pretoriana')!;
    const archer = battle.units.find((u) => u.side === 'player' && u.typeId === 'arqueiros')!;
    const cav = battle.units.find((u) => u.side === 'player' && u.typeId === 'cavalaria')!;
    const enemy = battle.units.find((u) => u.side === 'enemy')!;
    expect(praetorian).toBeDefined();
    expect(archer).toBeDefined();
    expect(cav).toBeDefined();

    // 1. salva_pilos fora de alcance -> mensagem; em alcance -> lança javelin e reduz moral
    praetorian.x = 200;
    praetorian.y = 480;
    enemy.x = 600;
    enemy.y = 480;
    const outRange = activateUnitAbility(battle, [praetorian.id], 'salva_pilos', 'player');
    expect(outRange.activatedCount).toBe(0);
    expect(outRange.message).toContain('175px');

    praetorian.x = enemy.x - 140;
    const eMoraleBeforePilos = enemy.morale;
    const pilosRes = activateUnitAbility(battle, [praetorian.id], 'salva_pilos', 'player');
    expect(pilosRes.activatedCount).toBe(1);
    expect(battle.projectiles.some((p) => p.kind === 'javelin')).toBe(true);
    expect(enemy.morale).toBeCloseTo(eMoraleBeforePilos - 7, 3);
    expect(getUnitAbilityCooldown(praetorian, 'salva_pilos')).toBe(18);

    // 2. grito_guerra aumenta ataque corpo a corpo e moral; Jurados aplicam choque moral em inimigo próximo
    praetorian.x = enemy.x - 40;
    praetorian.facing = 0;
    enemy.facing = Math.PI;
    const meleeBeforeWarcry = calculateMeleeDamage(battle, praetorian, enemy, 1);
    praetorian.morale = 60;
    const warcryRes = activateUnitAbility(battle, [praetorian.id], 'grito_guerra', 'player');
    expect(warcryRes.activatedCount).toBe(1);
    expect(praetorian.morale).toBe(70);
    const meleeAfterWarcry = calculateMeleeDamage(battle, praetorian, enemy, 1);
    expect(meleeAfterWarcry.casualties).toBeGreaterThan(meleeBeforeWarcry.casualties);

    const oathsworn = structuredClone(praetorian);
    oathsworn.id = 'test_jurados';
    oathsworn.typeId = 'guerreiros_jurados';
    oathsworn.activeAbilities = [];
    oathsworn.abilityCooldowns = {};
    oathsworn.x = enemy.x - 80;
    battle.units.push(oathsworn);
    const enemyMoraleBeforeOath = enemy.morale;
    expect(activateUnitAbility(battle, [oathsworn.id], 'grito_guerra', 'player').activatedCount).toBe(1);
    expect(enemy.morale).toBeCloseTo(enemyMoraleBeforeOath - 8, 3);

    // 3. muralha_ferro aumenta defesa e reduz dano moral recebido
    const defBeforeWall = calculateMeleeDamage(battle, enemy, praetorian, 1);
    expect(activateUnitAbility(battle, [praetorian.id], 'muralha_ferro', 'player').activatedCount).toBe(1);
    const defAfterWall = calculateMeleeDamage(battle, enemy, praetorian, 1);
    expect(defAfterWall.casualties).toBeLessThan(defBeforeWall.casualties);
    expect(defAfterWall.moraleDamage).toBeLessThan(defBeforeWall.moraleDamage * 0.65);

    // 4. flechas_incendiarias dispara fire_arrow e dá bônus extra contra elefantes/carros
    const chariotTarget = structuredClone(enemy);
    chariotTarget.id = 'test_chariot';
    chariotTarget.typeId = 'carros_guerra';
    chariotTarget.x = archer.x + 220;
    chariotTarget.y = archer.y;
    battle.units.push(chariotTarget);

    const normalVsInf = calculateMissileDamage(battle, archer, enemy);
    const normalVsChariot = calculateMissileDamage(battle, archer, chariotTarget);
    expect(activateUnitAbility(battle, [archer.id], 'flechas_incendiarias', 'player').activatedCount).toBe(1);
    const fireVsInf = calculateMissileDamage(battle, archer, enemy);
    const fireVsChariot = calculateMissileDamage(battle, archer, chariotTarget);
    expect(fireVsInf).toBeGreaterThan(normalVsInf * 1.25);
    expect(fireVsChariot).toBeGreaterThan(normalVsChariot * 1.7);

    archer.attackCooldown = 0;
    archer.order = 'attack';
    archer.targetUnitId = chariotTarget.id;
    stepBattleSimulation(battle, 0.05);
    expect(battle.projectiles.some((p) => p.kind === 'fire_arrow')).toBe(true);

    // 5. investida_trovao ativa carga, reduz fadiga e eleva impacto
    cav.x = enemy.x - 40;
    cav.facing = 0;
    cav.fatigue = 30;
    cav.isCharging = false;
    const cavNormal = calculateMeleeDamage(battle, cav, enemy, 1);
    cav.isCharging = true;
    const cavChargeOnly = calculateMeleeDamage(battle, cav, enemy, 1);
    cav.isCharging = false;
    expect(activateUnitAbility(battle, [cav.id], 'investida_trovao', 'player').activatedCount).toBe(1);
    expect(cav.isCharging).toBe(true);
    expect(cav.fatigue).toBeCloseTo(18, 1);
    expect(getUnitAbilityCooldown(cav, 'investida_trovao')).toBe(24);
    const cavThunder = calculateMeleeDamage(battle, cav, enemy, 1);
    expect(cavThunder.casualties).toBeGreaterThan(cavChargeOnly.casualties);
    expect(cavThunder.casualties).toBeGreaterThan(cavNormal.casualties * 1.15);

    // 6. tocar_cornu reagrupa unidade em fuga, restaura moral/fadiga e ativa recarga global
    praetorian.isRouting = true;
    praetorian.order = 'retreat';
    praetorian.morale = 25;
    praetorian.fatigue = 40;
    praetorian.soldiers = Math.max(praetorian.initialSoldiers * 0.5, 40);
    expect(activateCommanderHorn(battle, 'player')).toBe(true);
    expect(praetorian.isRouting).toBe(false);
    expect(praetorian.order).toBe('defend');
    expect(praetorian.morale).toBe(39);
    expect(praetorian.fatigue).toBe(28);
    expect(battle.playerHornCooldown).toBe(32);
    expect(activateCommanderHorn(battle, 'player')).toBe(false);
  });
});

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { HISTORICAL_BATTLE_DEFS, UNIT_BY_ID } from '@/core/dataRegistry';
import { finishBattle, startBattleCombat, stepBattleSimulation } from '@/battle/battleEngine';
import {
  createHistoricalBattleState,
  getHistoricalCompletionSummary,
  recordHistoricalBattleOutcome,
  summarizeHistoricalRoster,
} from '@/historical/historicalBattleEngine';
import { resetDBCacheForTests } from '@/storage/indexedDb';
import { loadHistoricalProgress, saveHistoricalProgress } from '@/storage/saveManager';
import type { FactionId, HistoricalBattleRecord, UnitTypeId } from '@/core/types';

const VALID_PORTRAITS = new Set([
  './assets/images/portrait_commander_rome.jpg',
  './assets/images/portrait_general_scipio.jpg',
  './assets/images/portrait_senator_rome.jpg',
  './assets/images/portrait_ruler_carthage.jpg',
  './assets/images/portrait_ruler_gaul.jpg',
  './assets/images/portrait_ruler_macedon.jpg',
  './assets/images/portrait_ruler_egypt.jpg',
  './assets/images/portrait_ruler_seleucid.jpg',
]);

describe('Módulo de Batalhas Históricas', () => {
  beforeEach(() => {
    resetDBCacheForTests();
  });

  it('valida catálogo de 8 batalhas cronológicas, facções, elites, retratos e topografia', () => {
    expect(HISTORICAL_BATTLE_DEFS).toHaveLength(8);

    const expectedOrder = [
      'trasimeno_217',
      'canas_216',
      'zama_202',
      'cinoscefalos_197',
      'magnesia_190',
      'pidna_168',
      'alesia_52',
      'nilo_47',
    ];
    expect(HISTORICAL_BATTLE_DEFS.map((b) => b.id)).toEqual(expectedOrder);

    const rivals = new Set<FactionId>();
    const elitesFound = new Set<UnitTypeId>();

    for (const battle of HISTORICAL_BATTLE_DEFS) {
      rivals.add(battle.enemyFactionId);
      expect(battle.playerUnits.length).toBeGreaterThanOrEqual(4);
      expect(battle.playerUnits.length).toBeLessThanOrEqual(12);
      expect(battle.enemyUnits.length).toBeGreaterThanOrEqual(4);
      expect(battle.enemyUnits.length).toBeLessThanOrEqual(12);

      // Validar retratos conhecidos em public/assets/images/
      for (const rel of [battle.playerPortrait, battle.enemyPortrait]) {
        expect(VALID_PORTRAITS.has(rel), `Retrato inválido: ${rel}`).toBe(true);
      }

      // Nenhum rochedo dentro das zonas iniciais de posicionamento
      for (const feat of battle.features) {
        if (feat.type === 'rochedo') {
          const inPlayerZone = feat.x >= 60 && feat.x <= 580;
          const inEnemyZone = feat.x >= 1020 && feat.x <= 1540;
          expect(inPlayerZone, `Rochedo na zona romana em ${battle.id}`).toBe(false);
          expect(inEnemyZone, `Rochedo na zona inimiga em ${battle.id}`).toBe(false);
        }
      }

      // Validar unidades compatíveis com cada facção
      for (const spec of battle.playerUnits) {
        const uDef = UNIT_BY_ID[spec.typeId];
        expect(uDef).toBeDefined();
        expect(uDef.factions).toContain('rome');
        if (uDef.exclusiveFaction) elitesFound.add(spec.typeId);
      }
      for (const spec of battle.enemyUnits) {
        const uDef = UNIT_BY_ID[spec.typeId];
        expect(uDef).toBeDefined();
        expect(uDef.factions).toContain(battle.enemyFactionId);
        if (uDef.exclusiveFaction) elitesFound.add(spec.typeId);
      }

      const roster = summarizeHistoricalRoster(battle.enemyUnits);
      expect(roster.unitCount).toBe(battle.enemyUnits.length);
      expect(roster.totalSoldiers).toBeGreaterThan(200);
    }

    // Todas as 5 potências rivais e as 6 unidades de elite exclusivas (+ legionários) presentes
    expect(rivals).toEqual(new Set(['carthage', 'macedon', 'seleucid', 'gaul', 'egypt']));
    for (const requiredElite of [
      'legionarios',
      'guarda_pretoriana',
      'batalhao_sagrado',
      'guerreiros_jurados',
      'companheiros_reais',
      'carros_guerra',
      'catafractarios',
    ] as const) {
      expect(elitesFound.has(requiredElite), `Faltando ${requiredElite}`).toBe(true);
    }
  });

  it('constrói BattleState autônomo para todas as 8 batalhas, escala dificuldade e simula combate', () => {
    for (const def of HISTORICAL_BATTLE_DEFS) {
      const battle = createHistoricalBattleState(def, 'legado', 2);
      expect(battle.historicalMeta?.id).toBe(def.id);
      expect(battle.terrain).toBe(def.terrain);
      expect(battle.biome).toBe(def.biome);
      expect(battle.environmentTheme).toBe(def.environmentTheme);
      expect(battle.weather).toBe(def.weather);
      expect(battle.units.filter((u) => u.side === 'player')).toHaveLength(def.playerUnits.length);
      expect(battle.units.filter((u) => u.side === 'enemy')).toHaveLength(def.enemyUnits.length);
      expect(battle.speedMultiplier).toBe(2);
    }

    const uniqueThemes = new Set(HISTORICAL_BATTLE_DEFS.map((b) => b.environmentTheme));
    expect(uniqueThemes.size).toBe(8);
    expect(HISTORICAL_BATTLE_DEFS.find((b) => b.id === 'zama_202')?.environmentTheme).toBe(
      'tunisia_steppe',
    );
    expect(HISTORICAL_BATTLE_DEFS.find((b) => b.id === 'nilo_47')?.environmentTheme).toBe(
      'nile_delta',
    );

    const zama = HISTORICAL_BATTLE_DEFS.find((b) => b.id === 'zama_202')!;
    const easy = createHistoricalBattleState(zama, 'recruta');
    const hard = createHistoricalBattleState(zama, 'consul');
    expect(easy.playerCombatMod).toBeGreaterThan(hard.playerCombatMod);
    expect(hard.enemyCombatMod).toBeGreaterThan(easy.enemyCombatMod);

    startBattleCombat(easy);
    for (let i = 0; i < 60 && easy.phase === 'active'; i++) {
      stepBattleSimulation(easy, 0.05);
    }
    const res = easy.result ?? finishBattle(easy, 'player');
    expect(res.historicalBattleId).toBe('zama_202');
    expect(res.historicalMeta?.title).toBe(zama.title);
    expect(res.playerInitialSoldiers).toBeGreaterThan(400);
  });

  it('registra vitórias, preserva recorde após derrota posterior e persiste no IndexedDB', async () => {
    const zama = HISTORICAL_BATTLE_DEFS.find((b) => b.id === 'zama_202')!;
    const battle1 = createHistoricalBattleState(zama, 'recruta');
    const winEasy = finishBattle(battle1, 'player');
    winEasy.durationSeconds = 95;
    winEasy.playerSurvivors = Math.round((winEasy.playerInitialSoldiers ?? 100) * 0.65);

    let progress: Record<string, HistoricalBattleRecord> = {};
    progress = recordHistoricalBattleOutcome(progress, 'zama_202', 'recruta', winEasy);
    expect(progress.zama_202.completed).toBe(true);
    expect(progress.zama_202.bestDifficulty).toBe('recruta');
    expect(progress.zama_202.bestDurationSeconds).toBe(95);
    expect(progress.zama_202.attempts).toBe(1);
    expect(progress.zama_202.victories).toBe(1);

    // Derrota posterior não apaga a vitória registrada
    const battle2 = createHistoricalBattleState(zama, 'consul');
    const loseHard = finishBattle(battle2, 'enemy');
    loseHard.durationSeconds = 40;
    progress = recordHistoricalBattleOutcome(progress, 'zama_202', 'consul', loseHard);
    expect(progress.zama_202.completed).toBe(true);
    expect(progress.zama_202.bestDifficulty).toBe('recruta');
    expect(progress.zama_202.bestDurationSeconds).toBe(95);
    expect(progress.zama_202.attempts).toBe(2);
    expect(progress.zama_202.victories).toBe(1);

    // Vitória em dificuldade maior atualiza recorde e melhor tempo
    const battle3 = createHistoricalBattleState(zama, 'consul');
    const winHard = finishBattle(battle3, 'player');
    winHard.durationSeconds = 72;
    progress = recordHistoricalBattleOutcome(progress, 'zama_202', 'consul', winHard);
    expect(progress.zama_202.bestDifficulty).toBe('consul');
    expect(progress.zama_202.bestDurationSeconds).toBe(72);
    expect(progress.zama_202.victories).toBe(2);

    const summary = getHistoricalCompletionSummary(progress);
    expect(summary).toEqual({ completed: 1, total: 8, pct: 13 });

    await saveHistoricalProgress(progress);
    const loaded = await loadHistoricalProgress();
    expect(loaded.zama_202.bestDifficulty).toBe('consul');
    expect(loaded.zama_202.bestDurationSeconds).toBe(72);
  });
});

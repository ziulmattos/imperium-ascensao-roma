import { describe, expect, it } from 'vitest';
import { stepBattleSimulation } from '@/battle/battleEngine';
import {
  buildExportPayload,
  exportReportToJson,
  exportRunsToCsv,
  parseAndValidateReportJson,
} from '@/performance/exportImport';
import { PerfSampleCollector } from '@/performance/collector';
import { usePerfLabStore } from '@/performance/perfLabStore';
import {
  buildPerfScenario,
  DEFAULT_SYNTHETIC_SEED,
  distributeInteger,
  getCanasReferenceSummary,
  tickScriptedGraphicMarch,
} from '@/performance/scenarios';
import {
  classifyGraphicsSeries,
  compareRuns,
  computeCpuStats,
  computeFrameIntervalStats,
  computeLoadMedians,
  percentileCeil,
} from '@/performance/stats';
import {
  DEFAULT_PERF_GOAL_CRITERIA,
  GRAPHICS_LOAD_PRESETS,
  PERF_EXPORT_FORMAT,
  PERF_EXPORT_SCHEMA_VERSION,
  TACTICAL_LOAD_PRESETS,
  TOTAL_TACTICAL_MINIATURES,
  type PerfEnvironmentInfo,
  type PerfRunResult,
  type PerfTestConfig,
} from '@/performance/types';

function makeBaseConfig(patch?: Partial<PerfTestConfig>): PerfTestConfig {
  return {
    mode: 'carga_grafica',
    graphicsLoad: 1000,
    tacticalLoad: 24,
    durationMode: 'standard_30s',
    repetitions: 3,
    environmentTheme: 'apulia_plains',
    formation: 'linha',
    atmosphereEnabled: true,
    shadowsEnabled: true,
    resolutionPreset: '1920x1080',
    seed: DEFAULT_SYNTHETIC_SEED,
    ...patch,
  };
}

function makeBaseEnv(patch?: Partial<PerfEnvironmentInfo>): PerfEnvironmentInfo {
  return {
    timestampIso: '2026-12-26T15:00:00.000Z',
    gitRevision: 'c8d6274',
    gitDirty: false,
    appVersion: '0.10.0',
    labVersion: '0.9.6',
    buildMode: 'production',
    userAgent: 'Mozilla/5.0 Chrome/135.0.0.0',
    browserLabel: 'Chrome 135.0.0.0',
    hardwareConcurrency: 8,
    deviceMemoryGb: 16,
    rendererType: 'WebGL',
    webglVendor: 'NVIDIA',
    webglRenderer: 'NVIDIA GeForce RTX 4070',
    softwareRenderingDetected: false,
    isHeadless: false,
    viewportCss: { width: 1920, height: 1080 },
    dpr: 1,
    requestedResolution: { width: 1920, height: 1080 },
    effectiveDrawingBuffer: { width: 1920, height: 1080 },
    canvasDisplayCss: { width: 1920, height: 1080 },
    resolutionMismatch: false,
    resolutionMismatchNote: null,
    engineDeltaNote: 'passo variavel',
    ...patch,
  };
}

function makeSyntheticRun(params: {
  id: string;
  load: 500 | 1000 | 2000 | 5000 | 10000;
  rep: number;
  avgFps: number;
  p95Ms: number;
  status?: PerfRunResult['status'];
  incompleteReason?: PerfRunResult['incompleteReason'];
  targetLoadMatched?: boolean;
  configPatch?: Partial<PerfTestConfig>;
  envPatch?: Partial<PerfEnvironmentInfo>;
}): PerfRunResult {
  const status = params.status ?? 'valid';
  const cfg = makeBaseConfig({ graphicsLoad: params.load, ...params.configPatch });
  return {
    id: params.id,
    label: `Grafico ${params.load} • Rep. ${params.rep}/3`,
    source: 'session',
    seriesId: 's1',
    repetition: params.rep,
    totalRepetitions: 3,
    status,
    incompleteReason: params.incompleteReason ?? null,
    incompleteMessage: null,
    targetLoadMatched: params.targetLoadMatched ?? true,
    targetLoadNote: null,
    config: cfg,
    environment: makeBaseEnv(params.envPatch),
    metrics: {
      sampleCount: status === 'valid' ? 100 : 0,
      durationActualMs: status === 'valid' ? 30000 : 0,
      avgFps: status === 'valid' ? params.avgFps : null,
      onePercentLowFps: status === 'valid' ? params.avgFps * 0.8 : null,
      frameTimeP50Ms: status === 'valid' ? 1000 / Math.max(1, params.avgFps) : null,
      frameTimeP95Ms: status === 'valid' ? params.p95Ms : null,
      frameTimeP99Ms: status === 'valid' ? params.p95Ms * 1.15 : null,
      frameTimeMinMs: status === 'valid' ? 12 : null,
      frameTimeMaxMs: status === 'valid' ? params.p95Ms * 1.3 : null,
      pctAbove16_67ms: status === 'valid' ? 20 : null,
      pctAbove33_33ms: status === 'valid' ? 0 : null,
      countAbove50ms: 0,
      simCpu: { avgMs: 0.4, p50Ms: 0.35, p95Ms: 0.8, p99Ms: 1.0, maxMs: 1.2 },
      renderPrepCpu: { avgMs: 2.1, p50Ms: 2.0, p95Ms: 3.1, p99Ms: 3.5, maxMs: 4.0 },
      jsHeap: null,
    },
    entityCounts: {
      requestedFormations: 16,
      requestedTroopMiniatures: params.load,
      simulatedSoldiers: { initial: 2000, avg: 2000, min: 2000, max: 2000, final: 2000 },
      activeFormations: { initial: 16, avg: 16, min: 16, max: 16, final: 16 },
      preparedTroopMiniatures: {
        initial: params.load,
        avg: params.load,
        min: params.load,
        max: params.load,
        final: params.load,
      },
      inCameraTroopMiniatures: {
        initial: params.load,
        avg: params.load,
        min: params.load,
        max: params.load,
        final: params.load,
      },
      officersDrawn: { initial: 12, avg: 12, min: 12, max: 12, final: 12 },
      bannersDrawn: { initial: 16, avg: 16, min: 16, max: 16, final: 16 },
      projectilesDrawn: { initial: 0, avg: 0, min: 0, max: 0, final: 0 },
      vfxActive: { initial: 0, avg: 0, min: 0, max: 0, final: 0 },
      visualScaleNote: '1.0x',
    },
    rawFrameIntervalsMs: status === 'valid' ? [16.5, 16.7, 16.8, 17.0] : [],
  };
}

describe('Laboratorio de Performance — estatisticas e percentis', () => {
  it('calcula FPS medio e percentis exatos ceil(p * N) 1-based', () => {
    const seq = Array.from({ length: 10 }, (_, i) => (i + 1) * 10); // 10..100, soma = 550
    const stats = computeFrameIntervalStats(seq);

    expect(stats.sampleCount).toBe(10);
    expect(stats.avgFps).toBeCloseTo((1000 * 10) / 550, 6);
    expect(percentileCeil(seq, 0.5)).toBe(50); // ceil(5) = 5 -> index 4
    expect(percentileCeil(seq, 0.95)).toBe(100); // ceil(9.5) = 10 -> index 9
    expect(percentileCeil(seq, 0.99)).toBe(100);
    expect(stats.p50Ms).toBe(50);
    expect(stats.p95Ms).toBe(100);
    expect(stats.p99Ms).toBe(100);
    expect(stats.onePercentLowFps).toBeCloseTo(1000 / 100, 6); // ceil(0.1)=1 mais lento -> 100ms
    expect(stats.pctAbove16_67ms).toBeCloseTo(90, 5);
    expect(stats.pctAbove33_33ms).toBeCloseTo(70, 5);
    expect(stats.countAbove50ms).toBe(5);
  });

  it('preserva picos longos no calculo de 1% low e contagem > 50 ms', () => {
    const intervals = [...Array(99).fill(16), 120];
    const stats = computeFrameIntervalStats(intervals);
    expect(stats.sampleCount).toBe(100);
    expect(stats.p95Ms).toBe(16);
    expect(stats.p99Ms).toBe(16);
    expect(stats.maxMs).toBe(120);
    expect(stats.countAbove50ms).toBe(1);
    expect(stats.onePercentLowFps).toBeCloseTo(1000 / 120, 6);
    expect(stats.avgFps).toBeCloseTo(100000 / (99 * 16 + 120), 6);
  });

  it('trata amostra vazia como indisponivel (null)', () => {
    const stats = computeFrameIntervalStats([]);
    expect(stats.sampleCount).toBe(0);
    expect(stats.avgFps).toBeNull();
    expect(stats.onePercentLowFps).toBeNull();
    expect(stats.p50Ms).toBeNull();
    expect(stats.p95Ms).toBeNull();
    expect(stats.p99Ms).toBeNull();
    expect(stats.pctAbove16_67ms).toBeNull();
    expect(stats.pctAbove33_33ms).toBeNull();
    expect(stats.countAbove50ms).toBe(0);

    const cpu = computeCpuStats([]);
    expect(cpu.avgMs).toBeNull();
    expect(cpu.p95Ms).toBeNull();
  });

  it('calcula medianas por carga ignorando amostras incompletas e divergentes', () => {
    const runs = [
      makeSyntheticRun({ id: 'r1', load: 500, rep: 1, avgFps: 50, p95Ms: 22 }),
      makeSyntheticRun({ id: 'r2', load: 500, rep: 2, avgFps: 60, p95Ms: 17 }),
      makeSyntheticRun({ id: 'r3', load: 500, rep: 3, avgFps: 55, p95Ms: 19 }),
      makeSyntheticRun({
        id: 'r4',
        load: 500,
        rep: 3,
        avgFps: 10,
        p95Ms: 150,
        status: 'incomplete',
        incompleteReason: 'tab_hidden',
      }),
      makeSyntheticRun({
        id: 'r5',
        load: 500,
        rep: 3,
        avgFps: 90,
        p95Ms: 11,
        targetLoadMatched: false,
      }),
    ];
    const medians = computeLoadMedians(runs);
    expect(medians).toHaveLength(1);
    expect(medians[0].validCount).toBe(3);
    expect(medians[0].incompleteCount).toBe(2);
    expect(medians[0].medianAvgFps).toBe(55);
    expect(medians[0].medianP95Ms).toBe(19);
  });
});

describe('Laboratorio de Performance — coletor e descarte de aquecimento', () => {
  it('descarta quadros de aquecimento e estabilizacao, iniciando no primeiro intervalo completo', () => {
    const col = new PerfSampleCollector();
    const dummyCounts = {
      simulatedSoldiers: 1000,
      activeFormations: 16,
      preparedTroopMiniatures: 500,
      inCameraTroopMiniatures: 500,
      officersDrawn: 12,
      bannersDrawn: 16,
      projectilesDrawn: 0,
      vfxActive: 0,
    };

    col.startWarmup();
    col.onPostRender(0);
    col.onPostRender(200);
    col.onPostRender(500);
    expect(col.getSampleCount()).toBe(0);

    col.startStabilizing();
    col.onPostRender(1000); // estabilizacao 1
    expect(col.getSampleCount()).toBe(0);
    col.onPostRender(1020); // estabilizacao 2 -> ancora measuring em 1020
    expect(col.getSampleCount()).toBe(0);

    col.recordSceneStep(1.5, 4.0, dummyCounts);
    col.onPostRender(1040); // primeiro intervalo completo: 20 ms
    col.recordSceneStep(2.0, 5.0, { ...dummyCounts, inCameraTroopMiniatures: 450 });
    col.onPostRender(1070); // segundo intervalo completo: 30 ms

    expect(col.getSampleCount()).toBe(2);
    const fin = col.finalize(50, 16, 500, '1.0x');
    expect(fin.rawFrameIntervalsMs).toEqual([20, 30]);
    expect(fin.metrics.avgFps).toBeCloseTo(2000 / 50, 6);
    expect(fin.metrics.simCpu.avgMs).toBeCloseTo(1.75, 6);
    expect(fin.metrics.renderPrepCpu.avgMs).toBeCloseTo(4.5, 6);
    expect(fin.entityCounts.inCameraTroopMiniatures.min).toBe(450);
    expect(fin.entityCounts.inCameraTroopMiniatures.max).toBe(500);
    expect(fin.entityCounts.inCameraTroopMiniatures.final).toBe(450);
  });

  it('detecta FPS < 10 por 3 segundos consecutivos para parada de escalada', () => {
    const col = new PerfSampleCollector();
    col.startStabilizing();
    col.onPostRender(0);
    col.onPostRender(16);
    let ts = 16;
    for (let i = 0; i < 40; i++) {
      ts += 150; // ~6.67 FPS
      col.onPostRender(ts);
    }
    expect(col.isLowFpsThresholdBreached()).toBe(true);
  });
});

describe('Laboratorio de Performance — cenarios, determinismo e regressao de Canas', () => {
  it('valida regressao da referencia Canas 216 a.C. (16 formacoes, 2050 soldados, 412 miniaturas)', () => {
    const summary = getCanasReferenceSummary();
    expect(summary.formations).toBe(16);
    expect(summary.simulatedSoldiers).toBe(2050);
    expect(summary.troopMiniatures).toBe(412);

    const a = buildPerfScenario(makeBaseConfig({ mode: 'canas_referencia' }));
    const b = buildPerfScenario(makeBaseConfig({ mode: 'canas_referencia' }));
    expect(a.battle.units).toHaveLength(16);
    expect(a.battle.units.reduce((s, u) => s + u.soldiers, 0)).toBe(2050);
    expect(a.battle.units.reduce((s, u) => s + u.visualSoldiers, 0)).toBe(412);
    expect(a.battle.units.map((u) => ({ id: u.id, x: u.x, y: u.y, p: u.animPhase }))).toEqual(
      b.battle.units.map((u) => ({ id: u.id, x: u.x, y: u.y, p: u.animPhase })),
    );
  });

  it('distribui exatamente 500 a 10.000 miniaturas em 16 formacoes sem perda de resto e sem baixas/IA', () => {
    expect(distributeInteger(500, 16).reduce((s, n) => s + n, 0)).toBe(500);
    for (const load of GRAPHICS_LOAD_PRESETS) {
      const built = buildPerfScenario(makeBaseConfig({ mode: 'carga_grafica', graphicsLoad: load, seed: 42 }));
      const totalVis = built.battle.units.reduce((s, u) => s + u.visualSoldiers, 0);
      const pCount = built.battle.units.filter((u) => u.side === 'player').length;
      const eCount = built.battle.units.filter((u) => u.side === 'enemy').length;
      const uniqueIds = new Set(built.battle.units.map((u) => u.id));

      expect(built.battle.units).toHaveLength(16);
      expect(pCount).toBe(8);
      expect(eCount).toBe(8);
      expect(uniqueIds.size).toBe(16);
      expect(totalVis).toBe(load);
      expect(built.marchAnchors).not.toBeNull();

      for (const u of built.battle.units) {
        expect(u.x).toBeGreaterThanOrEqual(40);
        expect(u.x).toBeLessThanOrEqual(built.battle.fieldWidth - 40);
        expect(u.y).toBeGreaterThanOrEqual(40);
        expect(u.y).toBeLessThanOrEqual(built.battle.fieldHeight - 40);
      }

      // Simular marcha ciclica sem IA e sem baixas
      const initialSoldiers = built.battle.units.reduce((s, u) => s + u.soldiers, 0);
      const startX0 = built.battle.units[0].x;
      for (let step = 0; step < 30; step++) {
        tickScriptedGraphicMarch(built.battle, built.marchAnchors!);
        stepBattleSimulation(built.battle, 0.04, { disableAI: true, disableCombat: true });
      }
      expect(built.battle.units[0].x).not.toBeCloseTo(startX0, 2);
      expect(built.battle.units.reduce((s, u) => s + u.soldiers, 0)).toBe(initialSoldiers);
      expect(built.battle.projectiles).toHaveLength(0);
    }

    // Semente 42 deterministica
    const s1 = buildPerfScenario(makeBaseConfig({ mode: 'carga_grafica', graphicsLoad: 2000, seed: 42 }));
    const s2 = buildPerfScenario(makeBaseConfig({ mode: 'carga_grafica', graphicsLoad: 2000, seed: 42 }));
    expect(s1.battle.units.map((u) => u.animPhase)).toEqual(s2.battle.units.map((u) => u.animPhase));
  });

  it('gera 12, 24, 48 e 96 formacoes com exatamente 960 miniaturas iniciais e combate real', () => {
    for (const formCount of TACTICAL_LOAD_PRESETS) {
      const built = buildPerfScenario(
        makeBaseConfig({ mode: 'carga_tatica', tacticalLoad: formCount, seed: 42 }),
      );
      const totalVis = built.battle.units.reduce((s, u) => s + u.visualSoldiers, 0);
      const pVis = built.battle.units
        .filter((u) => u.side === 'player')
        .reduce((s, u) => s + u.visualSoldiers, 0);
      const eVis = built.battle.units
        .filter((u) => u.side === 'enemy')
        .reduce((s, u) => s + u.visualSoldiers, 0);

      expect(built.battle.units).toHaveLength(formCount);
      expect(new Set(built.battle.units.map((u) => u.id)).size).toBe(formCount);
      expect(totalVis).toBe(TOTAL_TACTICAL_MINIATURES);
      expect(pVis).toBe(480);
      expect(eVis).toBe(480);

      stepBattleSimulation(built.battle, 0.04);
      expect(built.battle.elapsedTime).toBeGreaterThan(0);
    }
  });
});

describe('Laboratorio de Performance — classificacao, comparacao e exportacao/importacao', () => {
  it('classifica serie completa, maxima aprovada, nenhuma aprovada e serie incompleta', () => {
    const completeRuns: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        const fps = load <= 2000 ? 60 : load <= 5000 ? 34 : 18;
        const p95 = load <= 2000 ? 16.9 : load <= 5000 ? 31.2 : 58.0;
        completeRuns.push(makeSyntheticRun({ id: `c_${load}_${rep}`, load, rep, avgFps: fps, p95Ms: p95 }));
      }
    }
    const cls = classifyGraphicsSeries(completeRuns, DEFAULT_PERF_GOAL_CRITERIA);
    expect(cls.fps60.status).toBe('approved');
    expect(cls.fps60.maxApprovedLoad).toBe(2000);
    expect(cls.fps30.status).toBe('approved');
    expect(cls.fps30.maxApprovedLoad).toBe(5000);

    // Todas passam
    const allPassRuns: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        allPassRuns.push(makeSyntheticRun({ id: `p_${load}_${rep}`, load, rep, avgFps: 60, p95Ms: 16.8 }));
      }
    }
    const clsAllPass = classifyGraphicsSeries(allPassRuns, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsAllPass.fps60.status).toBe('at_least_max');
    expect(clsAllPass.fps60.message).toContain('Pelo menos 10.000 miniaturas');

    // Todas falham
    const allFailRuns: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        allFailRuns.push(makeSyntheticRun({ id: `f_${load}_${rep}`, load, rep, avgFps: 20, p95Ms: 52 }));
      }
    }
    const clsAllFail = classifyGraphicsSeries(allFailRuns, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsAllFail.fps60.status).toBe('none_approved');
    expect(clsAllFail.fps30.status).toBe('none_approved');

    // Serie incompleta (faltam cargas)
    const partial = completeRuns.filter((r) => r.config.graphicsLoad <= 1000);
    const clsPartial = classifyGraphicsSeries(partial, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsPartial.fps60.status).toBe('insufficient_data');
    expect(clsPartial.fps30.status).toBe('insufficient_data');

    // Serie interrompida por FPS < 10 em 2000 com 500 e 1000 completas
    const aborted = [
      ...completeRuns.filter((r) => r.config.graphicsLoad <= 1000),
      makeSyntheticRun({
        id: 'abort_2000',
        load: 2000,
        rep: 1,
        avgFps: 8,
        p95Ms: 130,
        status: 'incomplete',
        incompleteReason: 'low_fps_abort',
      }),
    ];
    const clsAborted = classifyGraphicsSeries(aborted, DEFAULT_PERF_GOAL_CRITERIA, {
      seriesAbortedReason: 'low_fps_abort',
    });
    expect(clsAborted.abortedAtLoad).toBe(2000);
    expect(clsAborted.fps60.status).toBe('approved');
    expect(clsAborted.fps60.maxApprovedLoad).toBe(1000);

    // Carga divergente excluida da classificacao
    const withMismatch = completeRuns.map((r) =>
      r.config.graphicsLoad === 2000 && r.repetition === 3
        ? { ...r, targetLoadMatched: false }
        : r,
    );
    const clsMismatch = classifyGraphicsSeries(withMismatch, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsMismatch.fps60.status).toBe('insufficient_data');
  });

  it('compara execucoes e alerta sobre diferencas de resolucao, cenario, sombras e renderizador', () => {
    const runA = makeSyntheticRun({ id: 'a', load: 2000, rep: 1, avgFps: 40, p95Ms: 28 });
    const runB = makeSyntheticRun({
      id: 'b',
      load: 2000,
      rep: 1,
      avgFps: 55,
      p95Ms: 19,
      configPatch: { environmentTheme: 'nile_delta', shadowsEnabled: false },
      envPatch: {
        effectiveDrawingBuffer: { width: 3440, height: 1440 },
        softwareRenderingDetected: true,
        gitRevision: 'abc1234',
      },
    });
    const cmp = compareRuns(runA, runB);
    expect(cmp.avgFps.abs).toBeCloseTo(15, 6);
    expect(cmp.p95Ms.abs).toBeCloseTo(-9, 6);
    expect(cmp.warnings.some((w) => w.includes('Resoluções efetivas'))).toBe(true);
    expect(cmp.warnings.some((w) => w.includes('Cenários regionais'))).toBe(true);
    expect(cmp.warnings.some((w) => w.includes('sombras'))).toBe(true);
    expect(cmp.warnings.some((w) => w.includes('Revisões Git'))).toBe(true);
    expect(cmp.warnings.some((w) => w.includes('software'))).toBe(true);
  });

  it('exporta CSV/JSON versionado, reimporta como referencia e rejeita arquivos incompativeis', () => {
    const runA = makeSyntheticRun({ id: 'exp_1', load: 500, rep: 1, avgFps: 60, p95Ms: 16.9 });
    const csv = exportRunsToCsv([runA]);
    const csvLines = csv.split('\n');
    expect(csvLines).toHaveLength(2);
    expect(csvLines[0]).toContain('fps_medio');
    expect(csvLines[1]).toContain('exp_1');
    expect(csvLines[1]).toContain('1920x1080');

    const payload = buildExportPayload({
      runs: [runA],
      criteria: DEFAULT_PERF_GOAL_CRITERIA,
      seriesClassification: classifyGraphicsSeries([runA], DEFAULT_PERF_GOAL_CRITERIA),
    });
    const json = exportReportToJson(payload);
    const parsed = parseAndValidateReportJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.format).toBe(PERF_EXPORT_FORMAT);
      expect(parsed.payload.schemaVersion).toBe(PERF_EXPORT_SCHEMA_VERSION);
      expect(parsed.payload.runs[0].source).toBe('imported');
      expect(parsed.payload.runs[0].rawFrameIntervalsMs).toEqual(runA.rawFrameIntervalsMs);
      expect(parsed.payload.runs[0].metrics.jsHeap).toBeNull();
    }

    expect(parseAndValidateReportJson('{ quebrado').ok).toBe(false);
    expect(parseAndValidateReportJson(JSON.stringify({ format: 'outro', schemaVersion: 1, runs: [] })).ok).toBe(false);
    expect(parseAndValidateReportJson(JSON.stringify({ format: PERF_EXPORT_FORMAT, schemaVersion: 99, runs: [] })).ok).toBe(false);
    expect(parseAndValidateReportJson(JSON.stringify({ format: PERF_EXPORT_FORMAT, schemaVersion: 1, runs: [{ id: 'bad' }] })).ok).toBe(false);
  });

  it('deduplica IDs ao reimportar execucoes com o mesmo ID da sessao atual', () => {
    const store = usePerfLabStore.getState();
    store.clearSessionRuns();
    store.clearImportedRuns();

    const run = makeSyntheticRun({ id: 'same_id_1', load: 500, rep: 1, avgFps: 55, p95Ms: 18 });
    store.appendRun(run);
    store.addImportedRuns([{ ...run, source: 'imported' }]);
    store.addImportedRuns([{ ...run, source: 'imported' }]);

    const state = usePerfLabStore.getState();
    expect(state.runs).toHaveLength(1);
    expect(state.importedRuns).toHaveLength(2);

    const allIds = [...state.importedRuns, ...state.runs].map((r) => r.id);
    expect(new Set(allIds).size).toBe(allIds.length);

    store.clearSessionRuns();
    store.clearImportedRuns();
  });
});

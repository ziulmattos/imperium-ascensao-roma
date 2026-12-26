import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { getAppVersion, getLabVersion } from '@/core/appVersion';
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
  buildConfigSignature,
  classifyGraphicsSeries,
  compareRuns,
  computeCpuStats,
  computeFrameIntervalStats,
  computeLoadMedians,
  evaluateRunEligibility,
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
  seriesId?: string | null;
  source?: PerfRunResult['source'];
}): PerfRunResult {
  const status = params.status ?? 'valid';
  const cfg = makeBaseConfig({ graphicsLoad: params.load, ...params.configPatch });
  return {
    id: params.id,
    label: `Grafico ${params.load} • Rep. ${params.rep}/3`,
    source: params.source ?? 'session',
    seriesId: params.seriesId === undefined ? 's1' : params.seriesId,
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

// Regressoes da revisao tecnica do laboratorio. Os numeros abaixo sao entradas
// sinteticas para validar a consolidacao do relatorio e NAO representam o
// desempenho de nenhum computador.
const RES_1920 = { width: 1920, height: 1080 };
const RES_3440 = { width: 3440, height: 1440 };

function envAt(res: { width: number; height: number }): Partial<PerfEnvironmentInfo> {
  return {
    requestedResolution: { ...res },
    effectiveDrawingBuffer: { ...res },
    canvasDisplayCss: { ...res },
    resolutionMismatch: false,
    resolutionMismatchNote: null,
  };
}

describe('Laboratorio de Performance — regressoes da revisao tecnica', () => {
  it('regressao 1: separa medianas de 1.000 miniaturas por resolucao efetiva (60 FPS em 1920x1080 e 30 FPS em 3440x1440)', () => {
    const runs = [
      makeSyntheticRun({
        id: 'fhd_1000',
        load: 1000,
        rep: 1,
        avgFps: 60,
        p95Ms: 16.8,
        seriesId: null,
        configPatch: { resolutionPreset: '1920x1080' },
        envPatch: envAt(RES_1920),
      }),
      makeSyntheticRun({
        id: 'uw_1000',
        load: 1000,
        rep: 1,
        avgFps: 30,
        p95Ms: 34,
        seriesId: null,
        configPatch: { resolutionPreset: '3440x1440' },
        envPatch: envAt(RES_3440),
      }),
    ];

    const medians = computeLoadMedians(runs);
    expect(medians).toHaveLength(2);
    const fhd = medians.find((m) => m.resolutionLabel === '1920×1080');
    const uw = medians.find((m) => m.resolutionLabel === '3440×1440');
    expect(fhd?.medianAvgFps).toBe(60);
    expect(uw?.medianAvgFps).toBe(30);
    expect(medians.some((m) => m.medianAvgFps === 45)).toBe(false);
  });

  it('regressao 2: nao combina repeticoes de series diferentes para aprovar uma carga', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      runs.push(
        makeSyntheticRun({ id: `A_${load}_1`, load, rep: 1, avgFps: 60, p95Ms: 16.8, seriesId: 'serie_A' }),
      );
    }
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (const rep of [1, 2]) {
        runs.push(
          makeSyntheticRun({ id: `B_${load}_${rep}`, load, rep, avgFps: 60, p95Ms: 16.8, seriesId: 'serie_B' }),
        );
      }
    }

    const byDefault = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    expect(byDefault.fps60.status).toBe('insufficient_data');
    expect(byDefault.fps30.status).toBe('insufficient_data');
    expect(byDefault.fps60.maxApprovedLoad).toBeNull();

    for (const seriesId of ['serie_A', 'serie_B']) {
      const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA, { seriesId });
      expect(cls.seriesId).toBe(seriesId);
      expect(cls.fps60.status).toBe('insufficient_data');
      expect(cls.fps30.status).toBe('insufficient_data');
    }
  });

  it('regressao 3: divergencia de resolucao (3440x1440 solicitado, 1920x1080 efetivo) impede aprovacao ultrawide', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({
            id: `mm_${load}_${rep}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.8,
            seriesId: 'serie_uw',
            configPatch: { resolutionPreset: '3440x1440' },
            envPatch: {
              requestedResolution: { ...RES_3440 },
              effectiveDrawingBuffer: { ...RES_1920 },
              canvasDisplayCss: { ...RES_1920 },
              resolutionMismatch: true,
              resolutionMismatchNote:
                'Resolução solicitada 3440×1440, mas buffer efetivo está em 1920×1080.',
            },
          }),
        );
      }
    }

    const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    expect(['approved', 'at_least_max']).not.toContain(cls.fps60.status);
    expect(['approved', 'at_least_max']).not.toContain(cls.fps30.status);
    expect(cls.fps60.maxApprovedLoad).toBeNull();
    expect(cls.fps30.maxApprovedLoad).toBeNull();
    expect(cls.loads.every((ls) => ls.excludedResolutionReps === 3)).toBe(true);
    const notes = cls.exclusionNotes.join(' ');
    expect(notes).toContain('3440×1440');
    expect(notes).toContain('1920×1080');
    // Registro bruto preservado para diagnostico
    expect(runs.every((r) => r.rawFrameIntervalsMs.length > 0)).toBe(true);
  });

  it('serie completa valida com seriesId unico e buffer correspondente e aprovada', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({
            id: `ok_${load}_${rep}`,
            load,
            rep,
            avgFps: load <= 2000 ? 60 : 32,
            p95Ms: load <= 2000 ? 16.5 : 31.0,
            seriesId: 'series_1_1000',
            configPatch: { resolutionPreset: '1920x1080' },
            envPatch: envAt(RES_1920),
          }),
        );
      }
    }

    const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    expect(cls.seriesId).toBe('series_1_1000');
    expect(cls.seriesLabel).toBe('Série #1');
    expect(cls.effectiveResolutionLabel).toBe('1920×1080');
    expect(cls.fps60.status).toBe('approved');
    expect(cls.fps60.maxApprovedLoad).toBe(2000);
    expect(cls.fps30.status).toBe('at_least_max');
    expect(cls.fps30.maxApprovedLoad).toBe(10000);
  });

  it('duas resolucoes na mesma sessao geram medianas e vereditos independentes', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({
            id: `s1_${load}_${rep}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.4,
            seriesId: 'series_1_1000',
            configPatch: { resolutionPreset: '1920x1080' },
            envPatch: envAt(RES_1920),
          }),
        );
      }
    }
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({
            id: `s2_${load}_${rep}`,
            load,
            rep,
            avgFps: load <= 1000 ? 60 : 28,
            p95Ms: load <= 1000 ? 17.0 : 38.0,
            seriesId: 'series_2_2000',
            configPatch: { resolutionPreset: '3440x1440' },
            envPatch: envAt(RES_3440),
          }),
        );
      }
    }

    const medians1000 = computeLoadMedians(runs).filter((m) => m.loadValue === 1000);
    expect(medians1000).toHaveLength(2);
    expect(medians1000.find((m) => m.seriesId === 'series_1_1000')?.resolutionLabel).toBe('1920×1080');
    expect(medians1000.find((m) => m.seriesId === 'series_2_2000')?.resolutionLabel).toBe('3440×1440');

    const latest = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    expect(latest.availableSeries).toHaveLength(2);
    expect(latest.seriesId).toBe('series_2_2000');
    expect(latest.fps60.maxApprovedLoad).toBe(1000);

    const first = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA, {
      seriesId: 'series_1_1000',
    });
    expect(first.seriesId).toBe('series_1_1000');
    expect(first.fps60.status).toBe('at_least_max');
  });

  it('trata resolucao nativa pelo tamanho efetivo do buffer em assinaturas e medianas', () => {
    const r1280 = makeSyntheticRun({
      id: 'nat_1280',
      load: 1000,
      rep: 1,
      avgFps: 60,
      p95Ms: 16.0,
      seriesId: null,
      configPatch: { resolutionPreset: 'native' },
      envPatch: {
        requestedResolution: null,
        effectiveDrawingBuffer: { width: 1280, height: 720 },
        canvasDisplayCss: { width: 1280, height: 720 },
        resolutionMismatch: false,
      },
    });
    const r1920 = makeSyntheticRun({
      id: 'nat_1920',
      load: 1000,
      rep: 1,
      avgFps: 45,
      p95Ms: 22.0,
      seriesId: null,
      configPatch: { resolutionPreset: 'native' },
      envPatch: {
        requestedResolution: null,
        effectiveDrawingBuffer: { ...RES_1920 },
        canvasDisplayCss: { ...RES_1920 },
        resolutionMismatch: false,
      },
    });

    expect(buildConfigSignature(r1280.config, r1280.environment)).not.toBe(
      buildConfigSignature(r1920.config, r1920.environment),
    );
    const medians = computeLoadMedians([r1280, r1920]);
    expect(medians).toHaveLength(2);
    expect(medians.find((m) => m.resolutionLabel === '1280×720')?.medianAvgFps).toBe(60);
    expect(medians.find((m) => m.resolutionLabel === '1920×1080')?.medianAvgFps).toBe(45);
  });

  it('buffer efetivo correto com exibicao CSS reduzida permanece elegivel', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({
            id: `css_scaled_${load}_${rep}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.5,
            seriesId: 'series_css_ok',
            configPatch: { resolutionPreset: '3440x1440' },
            envPatch: {
              requestedResolution: { ...RES_3440 },
              effectiveDrawingBuffer: { ...RES_3440 },
              canvasDisplayCss: { width: 1720, height: 720 },
              resolutionMismatch: false,
              resolutionMismatchNote:
                'Buffer real renderizado em 3440×1440 e exibido reduzido proporcionalmente em 1720×720 (não é ampliação CSS).',
            },
          }),
        );
      }
    }

    const elig = evaluateRunEligibility(runs[0]);
    expect(elig.resolutionMismatch).toBe(false);
    expect(elig.comparable).toBe(true);
    expect(elig.verdictEligible).toBe(true);

    const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    expect(cls.fps60.status).toBe('at_least_max');
    expect(cls.effectiveResolutionLabel).toBe('3440×1440');
  });

  it('repeticao duplicada nao preenche lacuna para completar 3 repeticoes distintas', () => {
    const runs: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      const reps = load === 1000 ? [1, 1, 2] : [1, 2, 3];
      reps.forEach((rep, idx) => {
        runs.push(
          makeSyntheticRun({
            id: `dup_${load}_${rep}_${idx}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.5,
            seriesId: 'series_dup',
          }),
        );
      });
    }

    const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA);
    const load1000 = cls.loads.find((l) => l.load === 1000);
    expect(load1000?.validReps).toBe(2);
    expect(load1000?.duplicateReps).toBe(1);
    expect(cls.fps60.status).toBe('insufficient_data');
    expect(cls.exclusionNotes.some((n) => n.includes('duplicada'))).toBe(true);
  });

  it('cancelamento nao aceita avulsas para completar serie, preserva comparacao manual e permite retomada em nova serie', () => {
    const cancelledSeries: PerfRunResult[] = [
      ...[1, 2, 3].map((rep) =>
        makeSyntheticRun({ id: `can_500_${rep}`, load: 500, rep, avgFps: 60, p95Ms: 16.5, seriesId: 'series_1_100' }),
      ),
      makeSyntheticRun({
        id: 'can_1000_1',
        load: 1000,
        rep: 1,
        avgFps: 0,
        p95Ms: 0,
        status: 'incomplete',
        incompleteReason: 'cancelled',
        seriesId: 'series_1_100',
      }),
    ];
    const avulsaA = makeSyntheticRun({
      id: 'avulsa_1000_a',
      load: 1000,
      rep: 1,
      avgFps: 60,
      p95Ms: 16.5,
      seriesId: null,
    });
    const avulsaB = makeSyntheticRun({
      id: 'avulsa_1000_b',
      load: 1000,
      rep: 2,
      avgFps: 58,
      p95Ms: 17.1,
      seriesId: null,
    });

    const afterCancel = classifyGraphicsSeries(
      [...cancelledSeries, avulsaA, avulsaB],
      DEFAULT_PERF_GOAL_CRITERIA,
      { seriesAbortedReason: 'cancelled' },
    );
    expect(afterCancel.seriesId).toBe('series_1_100');
    expect(afterCancel.fps60.status).toBe('insufficient_data');
    expect(afterCancel.abortedNote).toContain('cancelada');
    expect(afterCancel.exclusionNotes.some((n) => n.includes('avulsa'))).toBe(true);

    // Comparacao manual entre avulsas preservada
    const manualCmp = compareRuns(avulsaA, avulsaB);
    expect(manualCmp.avgFps.abs).toBeCloseTo(-2, 6);

    // Retomada em nova serie completa
    const resumedSeries: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        resumedSeries.push(
          makeSyntheticRun({
            id: `res_${load}_${rep}`,
            load,
            rep,
            avgFps: load <= 5000 ? 60 : 35,
            p95Ms: load <= 5000 ? 16.5 : 30.0,
            seriesId: 'series_2_200',
          }),
        );
      }
    }

    const afterResume = classifyGraphicsSeries(
      [...cancelledSeries, avulsaA, avulsaB, ...resumedSeries],
      DEFAULT_PERF_GOAL_CRITERIA,
    );
    expect(afterResume.seriesId).toBe('series_2_200');
    expect(afterResume.fps60.status).toBe('approved');
    expect(afterResume.fps60.maxApprovedLoad).toBe(5000);
  });

  it('serie anterior aprovada nao mascara nova serie incompleta', () => {
    const oldComplete: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        oldComplete.push(
          makeSyntheticRun({ id: `old_${load}_${rep}`, load, rep, avgFps: 60, p95Ms: 16.5, seriesId: 'series_1_old' }),
        );
      }
    }
    const newIncomplete = [
      makeSyntheticRun({ id: 'new_500_1', load: 500, rep: 1, avgFps: 60, p95Ms: 16.5, seriesId: 'series_2_new' }),
      makeSyntheticRun({ id: 'new_500_2', load: 500, rep: 2, avgFps: 60, p95Ms: 16.5, seriesId: 'series_2_new' }),
    ];
    const all = [...oldComplete, ...newIncomplete];

    const defaultCls = classifyGraphicsSeries(all, DEFAULT_PERF_GOAL_CRITERIA);
    expect(defaultCls.seriesId).toBe('series_2_new');
    expect(defaultCls.fps60.status).toBe('insufficient_data');
    expect(defaultCls.fps30.status).toBe('insufficient_data');

    const oldCls = classifyGraphicsSeries(all, DEFAULT_PERF_GOAL_CRITERIA, {
      seriesId: 'series_1_old',
    });
    expect(oldCls.seriesId).toBe('series_1_old');
    expect(oldCls.fps60.status).toBe('at_least_max');
  });

  it('parada por FPS baixo identifica interrupcao e lista separadamente cargas anteriores concluidas', () => {
    const runs: PerfRunResult[] = [];
    for (const load of [500, 1000] as const) {
      for (let rep = 1; rep <= 3; rep++) {
        runs.push(
          makeSyntheticRun({ id: `lf_${load}_${rep}`, load, rep, avgFps: 60, p95Ms: 16.5, seriesId: 'series_lf' }),
        );
      }
    }
    runs.push(
      makeSyntheticRun({
        id: 'lf_abort_2000',
        load: 2000,
        rep: 1,
        avgFps: 7,
        p95Ms: 140,
        status: 'incomplete',
        incompleteReason: 'low_fps_abort',
        seriesId: 'series_lf',
      }),
    );

    const cls = classifyGraphicsSeries(runs, DEFAULT_PERF_GOAL_CRITERIA, {
      seriesAbortedReason: 'low_fps_abort',
    });
    expect(cls.abortedAtLoad).toBe(2000);
    expect(cls.completedLoadsBeforeAbort).toEqual([500, 1000]);
    expect(cls.abortedNote).toContain('2.000');
    expect(cls.abortedNote).toContain('500, 1.000');
    expect(cls.fps60.status).toBe('approved');
    expect(cls.fps60.maxApprovedLoad).toBe(1000);
  });

  it('exclui execucoes importadas e de modo acelerado (perfTestFast) do veredito', () => {
    const importedComplete: PerfRunResult[] = [];
    const fastComplete: PerfRunResult[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let rep = 1; rep <= 3; rep++) {
        importedComplete.push(
          makeSyntheticRun({
            id: `imp_${load}_${rep}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.5,
            source: 'imported',
            seriesId: 'series_imp',
          }),
        );
        fastComplete.push(
          makeSyntheticRun({
            id: `fast_${load}_${rep}`,
            load,
            rep,
            avgFps: 60,
            p95Ms: 16.5,
            seriesId: 'series_fast',
            configPatch: { automatedFastTiming: true },
          }),
        );
      }
    }

    const clsImp = classifyGraphicsSeries(importedComplete, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsImp.fps60.status).toBe('insufficient_data');
    expect(clsImp.exclusionNotes.some((n) => n.includes('importada'))).toBe(true);

    const clsFast = classifyGraphicsSeries(fastComplete, DEFAULT_PERF_GOAL_CRITERIA);
    expect(clsFast.fps60.status).toBe('insufficient_data');
    expect(clsFast.exclusionNotes.some((n) => n.includes('acelerado'))).toBe(true);
  });

  it('exporta colunas de elegibilidade no CSV/JSON e importa arquivo legado com avisos sem descartar amostras', () => {
    const mismatchRun = makeSyntheticRun({
      id: 'mm_exp_1',
      load: 1000,
      rep: 1,
      avgFps: 60,
      p95Ms: 16.5,
      seriesId: 'series_mm',
      configPatch: { resolutionPreset: '3440x1440' },
      envPatch: {
        requestedResolution: { ...RES_3440 },
        effectiveDrawingBuffer: { ...RES_1920 },
        canvasDisplayCss: { ...RES_1920 },
        resolutionMismatch: true,
        resolutionMismatchNote: 'Resolução solicitada 3440×1440, mas buffer efetivo está em 1920×1080.',
      },
    });
    const csvLines = exportRunsToCsv([mismatchRun]).split('\n');
    expect(csvLines[0]).toContain('serie_id');
    expect(csvLines[0]).toContain('resolucao_solicitada');
    expect(csvLines[0]).toContain('divergencia_resolucao');
    expect(csvLines[0]).toContain('comparavel');
    expect(csvLines[0]).toContain('elegivel_veredito');
    expect(csvLines[0]).toContain('metadados_suficientes');
    expect(csvLines[0]).toContain('motivos_exclusao');
    expect(csvLines[1]).toContain('series_mm');
    expect(csvLines[1]).toContain('3440×1440');

    const payload = buildExportPayload({
      runs: [mismatchRun],
      criteria: DEFAULT_PERF_GOAL_CRITERIA,
      seriesClassification: classifyGraphicsSeries([mismatchRun], DEFAULT_PERF_GOAL_CRITERIA),
    });
    expect(payload.runEligibility).toHaveLength(1);
    expect(payload.runEligibility?.[0].resolutionMismatch).toBe(true);
    expect(payload.runEligibility?.[0].comparable).toBe(false);
    expect(payload.runEligibility?.[0].verdictEligible).toBe(false);

    // Arquivo legado sem seriesId, requestedResolution, resolutionMismatch e seed
    const baseLegacy = makeSyntheticRun({ id: 'legacy_1', load: 1000, rep: 1, avgFps: 50, p95Ms: 20 });
    const legacyRawObj = {
      format: PERF_EXPORT_FORMAT,
      schemaVersion: PERF_EXPORT_SCHEMA_VERSION,
      exportedAtIso: '2026-12-26T15:00:00.000Z',
      labVersion: '0.9.6',
      appVersion: '0.10.0',
      criteria: DEFAULT_PERF_GOAL_CRITERIA,
      seriesClassification: classifyGraphicsSeries([baseLegacy], DEFAULT_PERF_GOAL_CRITERIA),
      runs: [
        {
          ...baseLegacy,
          seriesId: undefined,
          config: { ...baseLegacy.config, seed: undefined },
          environment: {
            ...baseLegacy.environment,
            requestedResolution: undefined,
            resolutionMismatch: undefined,
          },
          rawFrameIntervalsMs: [16.5, 22.1, 19.8],
        },
      ],
    };

    const parsed = parseAndValidateReportJson(JSON.stringify(legacyRawObj));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const imp = parsed.payload.runs[0];
      expect(imp.seriesId).toBeNull();
      expect(imp.rawFrameIntervalsMs).toEqual([16.5, 22.1, 19.8]);
      expect(imp.metadataWarnings?.length).toBeGreaterThanOrEqual(3);
      const elig = evaluateRunEligibility(imp);
      expect(elig.metadataSufficient).toBe(false);
      expect(elig.comparable).toBe(false);
      expect(elig.verdictEligible).toBe(false);

      const cmp = compareRuns(imp, mismatchRun);
      expect(cmp.warnings.some((w) => w.includes('metadados insuficientes'))).toBe(true);
      expect(cmp.warnings.some((w) => w.includes('3440×1440') && w.includes('1920×1080'))).toBe(true);
    }
  });

  it('sincroniza appVersion com package.json (0.11.0), separa labVersion/schemaVersion e preserva leitura de relatorios 0.10.0', () => {
    expect(pkg.version).toBe('0.11.0');
    expect(getAppVersion()).toBe(pkg.version);
    expect(getLabVersion()).toBe('0.9.6');

    const run = makeSyntheticRun({
      id: 'ver_1',
      load: 1000,
      rep: 1,
      avgFps: 60,
      p95Ms: 16.5,
      envPatch: { appVersion: getAppVersion(), labVersion: getLabVersion() },
    });
    const payload = buildExportPayload({
      runs: [run],
      criteria: DEFAULT_PERF_GOAL_CRITERIA,
      seriesClassification: classifyGraphicsSeries([run], DEFAULT_PERF_GOAL_CRITERIA),
    });
    expect(payload.appVersion).toBe('0.11.0');
    expect(payload.labVersion).toBe('0.9.6');
    expect(payload.schemaVersion).toBe(1);

    // Relatorio anterior gerado na v0.10.0 continua valido para importacao
    const oldPayload = {
      ...payload,
      appVersion: '0.10.0',
      runs: [{ ...run, environment: { ...run.environment, appVersion: '0.10.0' } }],
    };
    const parsedOld = parseAndValidateReportJson(JSON.stringify(oldPayload));
    expect(parsedOld.ok).toBe(true);
    if (parsedOld.ok) {
      expect(parsedOld.payload.appVersion).toBe('0.10.0');
      expect(parsedOld.payload.runs[0].source).toBe('imported');
      expect(parsedOld.payload.runs[0].rawFrameIntervalsMs).toEqual(run.rawFrameIntervalsMs);
    }
  });
});

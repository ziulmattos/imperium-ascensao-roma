import {
  GRAPHICS_LOAD_PRESETS,
  type PerfComparisonDelta,
  type PerfComparisonResult,
  type PerfCpuBreakdownStats,
  type PerfGoalCriteria,
  type PerfGoalThreshold,
  type PerfIncompleteReason,
  type PerfLoadMedianSummary,
  type PerfRunResult,
  type PerfSeriesClassification,
  type PerfSeriesLoadStatus,
  type PerfTestConfig,
  type PerfTierVerdict,
} from './types';

export interface FrameIntervalStats {
  sampleCount: number;
  sumMs: number;
  avgFps: number | null;
  onePercentLowFps: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
  p99Ms: number | null;
  minMs: number | null;
  maxMs: number | null;
  pctAbove16_67ms: number | null;
  pctAbove33_33ms: number | null;
  countAbove50ms: number;
}

/**
 * Percentil usando posicao 1-based ceil(p * N) na lista ordenada crescente.
 */
export function percentileCeil(sortedAsc: readonly number[], p: number): number | null {
  const n = sortedAsc.length;
  if (n === 0) return null;
  const rank = Math.ceil(p * n);
  const idx = Math.max(0, Math.min(n - 1, rank - 1));
  const value = sortedAsc[idx];
  return Number.isFinite(value) ? value : null;
}

/**
 * Calcula estatisticas de intervalos entre quadros reais (sem clamping nem suavizacao).
 * Deve ser chamada fora do trecho medido para evitar custo de ordenacao durante a coleta.
 */
export function computeFrameIntervalStats(intervalsMs: readonly number[]): FrameIntervalStats {
  const valid: number[] = [];
  let sumMs = 0;
  let above16 = 0;
  let above33 = 0;
  let above50 = 0;

  for (let i = 0; i < intervalsMs.length; i++) {
    const v = intervalsMs[i];
    if (!Number.isFinite(v) || v <= 0) continue;
    valid.push(v);
    sumMs += v;
    if (v > 16.67) above16++;
    if (v > 33.33) above33++;
    if (v > 50) above50++;
  }

  const n = valid.length;
  if (n === 0 || sumMs <= 0) {
    return {
      sampleCount: 0,
      sumMs: 0,
      avgFps: null,
      onePercentLowFps: null,
      p50Ms: null,
      p95Ms: null,
      p99Ms: null,
      minMs: null,
      maxMs: null,
      pctAbove16_67ms: null,
      pctAbove33_33ms: null,
      countAbove50ms: 0,
    };
  }

  valid.sort((a, b) => a - b);

  const slowCount = Math.max(1, Math.ceil(0.01 * n));
  let slowSum = 0;
  for (let i = n - slowCount; i < n; i++) {
    slowSum += valid[i];
  }
  const slowMean = slowSum / slowCount;

  return {
    sampleCount: n,
    sumMs,
    avgFps: (1000 * n) / sumMs,
    onePercentLowFps: slowMean > 0 ? 1000 / slowMean : null,
    p50Ms: percentileCeil(valid, 0.5),
    p95Ms: percentileCeil(valid, 0.95),
    p99Ms: percentileCeil(valid, 0.99),
    minMs: valid[0],
    maxMs: valid[n - 1],
    pctAbove16_67ms: (above16 / n) * 100,
    pctAbove33_33ms: (above33 / n) * 100,
    countAbove50ms: above50,
  };
}

export function computeCpuStats(samplesMs: readonly number[]): PerfCpuBreakdownStats {
  const valid: number[] = [];
  let sum = 0;
  for (let i = 0; i < samplesMs.length; i++) {
    const v = samplesMs[i];
    if (!Number.isFinite(v) || v < 0) continue;
    valid.push(v);
    sum += v;
  }

  const n = valid.length;
  if (n === 0) {
    return {
      avgMs: null,
      p50Ms: null,
      p95Ms: null,
      p99Ms: null,
      maxMs: null,
    };
  }

  valid.sort((a, b) => a - b);
  return {
    avgMs: sum / n,
    p50Ms: percentileCeil(valid, 0.5),
    p95Ms: percentileCeil(valid, 0.95),
    p99Ms: percentileCeil(valid, 0.99),
    maxMs: valid[n - 1],
  };
}

/**
 * FPS corrente em janela deslizante de 1 segundo sobre buffer Float64Array pre-alocado.
 */
export function computeRollingWindowFps(
  intervalsMs: Float64Array,
  count: number,
  windowMs = 1000,
): number | null {
  if (count <= 0) return null;
  let acc = 0;
  let frames = 0;
  for (let i = count - 1; i >= 0; i--) {
    const v = intervalsMs[i];
    if (!Number.isFinite(v) || v <= 0) continue;
    acc += v;
    frames++;
    if (acc >= windowMs) break;
  }
  return acc > 0 && frames > 0 ? (1000 * frames) / acc : null;
}

export function computeMedian(values: readonly number[]): number | null {
  const valid = values.filter((v) => Number.isFinite(v));
  const n = valid.length;
  if (n === 0) return null;
  valid.sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) return valid[mid];
  return (valid[mid - 1] + valid[mid]) / 2;
}

function getLoadValueForRun(run: PerfRunResult): number {
  if (run.config.mode === 'carga_grafica') return run.config.graphicsLoad;
  if (run.config.mode === 'carga_tatica') return run.config.tacticalLoad;
  return run.entityCounts.requestedTroopMiniatures;
}

function formatPtInt(n: number): string {
  return n.toLocaleString('pt-BR');
}

export function computeLoadMedians(runs: readonly PerfRunResult[]): PerfLoadMedianSummary[] {
  const groups = new Map<
    string,
    {
      mode: PerfRunResult['config']['mode'];
      loadValue: number;
      loadLabel: string;
      valid: PerfRunResult[];
      incompleteCount: number;
    }
  >();

  for (const run of runs) {
    const loadValue = getLoadValueForRun(run);
    const key = `${run.config.mode}:${loadValue}`;
    const loadLabel =
      run.config.mode === 'canas_referencia'
        ? `Canas (${formatPtInt(loadValue)} min.)`
        : run.config.mode === 'carga_grafica'
          ? `${formatPtInt(loadValue)} miniaturas`
          : `${loadValue} formações`;

    let grp = groups.get(key);
    if (!grp) {
      grp = { mode: run.config.mode, loadValue, loadLabel, valid: [], incompleteCount: 0 };
      groups.set(key, grp);
    }

    if (run.status === 'valid' && run.targetLoadMatched) {
      grp.valid.push(run);
    } else {
      grp.incompleteCount++;
    }
  }

  const summaries: PerfLoadMedianSummary[] = [];
  for (const [key, grp] of groups.entries()) {
    const pick = (fn: (r: PerfRunResult) => number | null): number | null => {
      const vals: number[] = [];
      for (const r of grp.valid) {
        const v = fn(r);
        if (v != null && Number.isFinite(v)) vals.push(v);
      }
      return computeMedian(vals);
    };

    summaries.push({
      key,
      mode: grp.mode,
      loadValue: grp.loadValue,
      loadLabel: grp.loadLabel,
      validCount: grp.valid.length,
      incompleteCount: grp.incompleteCount,
      medianAvgFps: pick((r) => r.metrics.avgFps),
      medianOnePercentLowFps: pick((r) => r.metrics.onePercentLowFps),
      medianP50Ms: pick((r) => r.metrics.frameTimeP50Ms),
      medianP95Ms: pick((r) => r.metrics.frameTimeP95Ms),
      medianP99Ms: pick((r) => r.metrics.frameTimeP99Ms),
      medianSimCpuMs: pick((r) => r.metrics.simCpu.avgMs),
      medianRenderPrepCpuMs: pick((r) => r.metrics.renderPrepCpu.avgMs),
    });
  }

  const modeOrder: Record<PerfRunResult['config']['mode'], number> = {
    canas_referencia: 0,
    carga_grafica: 1,
    carga_tatica: 2,
  };
  summaries.sort((a, b) => {
    const mo = modeOrder[a.mode] - modeOrder[b.mode];
    if (mo !== 0) return mo;
    return a.loadValue - b.loadValue;
  });

  return summaries;
}

export function buildConfigSignature(config: PerfTestConfig): string {
  return [
    config.environmentTheme,
    config.formation,
    config.atmosphereEnabled ? 'atm1' : 'atm0',
    config.shadowsEnabled ? 'shd1' : 'shd0',
    config.resolutionPreset,
    config.durationMode,
    `seed:${config.seed}`,
    config.automatedFastTiming ? 'fast1' : 'fast0',
  ].join('|');
}

function summarizeConfigForClassification(config: PerfTestConfig): string {
  const res = config.resolutionPreset === 'native' ? 'Nativa' : config.resolutionPreset.replace('x', '×');
  const dur = config.durationMode === 'standard_30s' ? '30 s' : '10 s';
  return `${config.environmentTheme} • ${config.formation} • ${res} • ${dur} • atm:${config.atmosphereEnabled ? 'sim' : 'não'} • sombras:${config.shadowsEnabled ? 'sim' : 'não'} • semente ${config.seed}`;
}

function runPassesGoal(run: PerfRunResult, goal: PerfGoalThreshold): boolean {
  return (
    run.status === 'valid' &&
    run.targetLoadMatched &&
    run.metrics.avgFps != null &&
    run.metrics.frameTimeP95Ms != null &&
    run.metrics.avgFps >= goal.minAvgFps &&
    run.metrics.frameTimeP95Ms <= goal.maxP95Ms
  );
}

function buildTierVerdict(
  maxApprovedLoad: number | null,
  maxCatalogLoad: number,
  isComplete: boolean,
): PerfTierVerdict {
  if (!isComplete) {
    return {
      status: 'insufficient_data',
      maxApprovedLoad: null,
      message:
        'Dados insuficientes (série incompleta — requer 3 repetições válidas por carga sob a mesma configuração).',
    };
  }
  if (maxApprovedLoad == null) {
    return {
      status: 'none_approved',
      maxApprovedLoad: null,
      message: 'Nenhuma carga aprovada nas condições testadas.',
    };
  }
  if (maxApprovedLoad >= maxCatalogLoad) {
    return {
      status: 'at_least_max',
      maxApprovedLoad,
      message: `Pelo menos ${formatPtInt(maxApprovedLoad)} miniaturas nas condições testadas.`,
    };
  }
  return {
    status: 'approved',
    maxApprovedLoad,
    message: `Até ${formatPtInt(maxApprovedLoad)} miniaturas nas condições testadas.`,
  };
}

export function classifyGraphicsSeries(
  runs: readonly PerfRunResult[],
  criteria: PerfGoalCriteria,
  options?: {
    seriesAbortedReason?: PerfIncompleteReason | null;
    expectedLoads?: readonly number[];
  },
): PerfSeriesClassification {
  const expectedLoads = options?.expectedLoads ?? GRAPHICS_LOAD_PRESETS;
  const maxCatalogLoad = expectedLoads[expectedLoads.length - 1] ?? 10000;
  const caveat =
    'Resultado válido exclusivamente para as condições medidas acima. Não extrapole para cargas não medidas, outras máquinas ou combates com IA.';

  const graphicRuns = runs.filter((r) => r.config.mode === 'carga_grafica');
  if (graphicRuns.length === 0) {
    return {
      criteria,
      configSignature: null,
      configSummary: null,
      totalExpectedLoads: expectedLoads.length,
      loads: expectedLoads.map((load) => ({
        load,
        validReps: 0,
        incompleteReps: 0,
        excludedMismatchReps: 0,
        lowFpsAborted: false,
        passes60: false,
        passes30: false,
      })),
      fps60: buildTierVerdict(null, maxCatalogLoad, false),
      fps30: buildTierVerdict(null, maxCatalogLoad, false),
      abortedAtLoad: null,
      abortedNote: null,
      caveat,
    };
  }

  // Priorizar a configuracao da serie mais recente (ou com mais repeticoes validas)
  const bySignature = new Map<string, PerfRunResult[]>();
  for (const r of graphicRuns) {
    const sig = buildConfigSignature(r.config);
    const arr = bySignature.get(sig);
    if (arr) arr.push(r);
    else bySignature.set(sig, [r]);
  }

  let selectedSig = '';
  let selectedRuns: PerfRunResult[] = [];
  for (const [sig, arr] of bySignature.entries()) {
    if (arr.length >= selectedRuns.length) {
      selectedSig = sig;
      selectedRuns = arr;
    }
  }

  const refConfig = selectedRuns[0].config;
  const loadsStatus: PerfSeriesLoadStatus[] = [];
  let abortedAtLoad: number | null = null;

  for (const load of expectedLoads) {
    const atLoad = selectedRuns.filter((r) => r.config.graphicsLoad === load);
    const valid = atLoad.filter((r) => r.status === 'valid' && r.targetLoadMatched);
    const mismatch = atLoad.filter((r) => r.status === 'valid' && !r.targetLoadMatched);
    const incomplete = atLoad.filter((r) => r.status !== 'valid');
    const lowFpsAborted = atLoad.some((r) => r.incompleteReason === 'low_fps_abort');
    if (lowFpsAborted && abortedAtLoad == null) {
      abortedAtLoad = load;
    }

    const recentThree = valid.slice(-3);
    const hasThree = recentThree.length === 3;
    const passes60 = hasThree && recentThree.every((r) => runPassesGoal(r, criteria.fps60));
    const passes30 = hasThree && recentThree.every((r) => runPassesGoal(r, criteria.fps30));

    loadsStatus.push({
      load,
      validReps: valid.length,
      incompleteReps: incomplete.length,
      excludedMismatchReps: mismatch.length,
      lowFpsAborted,
      passes60,
      passes30,
    });
  }

  // Serie completa: todas as cargas com >= 3 repeticoes validas,
  // OU escalada interrompida por FPS < 10 por 3s em `abortedAtLoad` com todas as cargas menores completas.
  const allLoadsComplete = loadsStatus.every((ls) => ls.validReps >= 3);
  const abortedWithPriorComplete =
    abortedAtLoad != null &&
    loadsStatus
      .filter((ls) => ls.load < abortedAtLoad!)
      .every((ls) => ls.validReps >= 3);

  const isComplete = allLoadsComplete || abortedWithPriorComplete;

  let max60: number | null = null;
  let max30: number | null = null;
  if (isComplete) {
    for (const ls of loadsStatus) {
      if (abortedAtLoad != null && ls.load >= abortedAtLoad) break;
      if (ls.passes60) max60 = ls.load;
      if (ls.passes30) max30 = ls.load;
    }
  }

  const abortedNote =
    abortedAtLoad != null
      ? `Escalada interrompida em ${formatPtInt(abortedAtLoad)} miniaturas (FPS abaixo de 10 por 3 segundos consecutivos). Cargas anteriores foram preservadas.`
      : options?.seriesAbortedReason === 'cancelled'
        ? 'Série cancelada manualmente antes do término de todas as cargas.'
        : null;

  return {
    criteria,
    configSignature: selectedSig,
    configSummary: summarizeConfigForClassification(refConfig),
    totalExpectedLoads: expectedLoads.length,
    loads: loadsStatus,
    fps60: buildTierVerdict(max60, maxCatalogLoad, isComplete),
    fps30: buildTierVerdict(max30, maxCatalogLoad, isComplete),
    abortedAtLoad,
    abortedNote,
    caveat,
  };
}

function calcDelta(a: number | null, b: number | null): PerfComparisonDelta {
  if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b)) {
    return { abs: null, pct: null };
  }
  const abs = b - a;
  const pct = a !== 0 ? (abs / a) * 100 : null;
  return { abs, pct };
}

export function compareRuns(runA: PerfRunResult, runB: PerfRunResult): PerfComparisonResult {
  const warnings: string[] = [];

  if (runA.status !== 'valid' || runB.status !== 'valid') {
    warnings.push('Uma ou ambas as execuções estão marcadas como incompletas.');
  }
  if (!runA.targetLoadMatched || !runB.targetLoadMatched) {
    warnings.push('Em pelo menos uma execução a carga solicitada não foi atingida integralmente.');
  }
  if (runA.config.mode !== runB.config.mode) {
    warnings.push(`Modos diferentes: "${runA.config.mode}" vs "${runB.config.mode}".`);
  }
  const loadA = getLoadValueForRun(runA);
  const loadB = getLoadValueForRun(runB);
  if (loadA !== loadB) {
    warnings.push(`Cargas diferentes: ${formatPtInt(loadA)} vs ${formatPtInt(loadB)}.`);
  }
  if (
    runA.environment.effectiveDrawingBuffer.width !== runB.environment.effectiveDrawingBuffer.width ||
    runA.environment.effectiveDrawingBuffer.height !== runB.environment.effectiveDrawingBuffer.height
  ) {
    warnings.push(
      `Resoluções efetivas diferentes: ${runA.environment.effectiveDrawingBuffer.width}×${runA.environment.effectiveDrawingBuffer.height} vs ${runB.environment.effectiveDrawingBuffer.width}×${runB.environment.effectiveDrawingBuffer.height}.`,
    );
  }
  if (
    runA.environment.viewportCss.width !== runB.environment.viewportCss.width ||
    runA.environment.viewportCss.height !== runB.environment.viewportCss.height ||
    Math.abs(runA.environment.dpr - runB.environment.dpr) > 0.01
  ) {
    warnings.push(
      `Viewport CSS ou DPR diferente: ${runA.environment.viewportCss.width}×${runA.environment.viewportCss.height} (DPR ${runA.environment.dpr}) vs ${runB.environment.viewportCss.width}×${runB.environment.viewportCss.height} (DPR ${runB.environment.dpr}).`,
    );
  }
  if (runA.config.environmentTheme !== runB.config.environmentTheme) {
    warnings.push(
      `Cenários regionais diferentes: ${runA.config.environmentTheme} vs ${runB.config.environmentTheme}.`,
    );
  }
  if (runA.config.formation !== runB.config.formation) {
    warnings.push(`Formações diferentes: ${runA.config.formation} vs ${runB.config.formation}.`);
  }
  if (runA.config.atmosphereEnabled !== runB.config.atmosphereEnabled) {
    warnings.push('Opção de atmosfera diferente entre as execuções.');
  }
  if (runA.config.shadowsEnabled !== runB.config.shadowsEnabled) {
    warnings.push('Opção de sombras diferente entre as execuções.');
  }
  if (runA.config.seed !== runB.config.seed) {
    warnings.push(`Sementes diferentes: ${runA.config.seed} vs ${runB.config.seed}.`);
  }
  if (runA.config.durationMode !== runB.config.durationMode) {
    warnings.push(
      `Durações diferentes: ${runA.config.durationMode} vs ${runB.config.durationMode}.`,
    );
  }
  if (Boolean(runA.config.automatedFastTiming) !== Boolean(runB.config.automatedFastTiming)) {
    warnings.push('Uma execução usou modo acelerado de teste automatizado e a outra não.');
  }
  if (runA.environment.buildMode !== runB.environment.buildMode) {
    warnings.push(
      `Modos de build diferentes: ${runA.environment.buildMode} vs ${runB.environment.buildMode}.`,
    );
  }
  if (runA.environment.gitRevision !== runB.environment.gitRevision) {
    warnings.push(
      `Revisões Git diferentes: ${runA.environment.gitRevision ?? 'N/D'} vs ${runB.environment.gitRevision ?? 'N/D'}.`,
    );
  }
  if (runA.environment.rendererType !== runB.environment.rendererType) {
    warnings.push(
      `Renderizadores diferentes: ${runA.environment.rendererType} vs ${runB.environment.rendererType}.`,
    );
  }
  if (runA.environment.webglRenderer !== runB.environment.webglRenderer) {
    warnings.push(
      `Dispositivo WebGL diferente: "${runA.environment.webglRenderer ?? 'N/D'}" vs "${runB.environment.webglRenderer ?? 'N/D'}".`,
    );
  }
  if (runA.environment.softwareRenderingDetected !== runB.environment.softwareRenderingDetected) {
    warnings.push('Detecção de renderização por software difere entre as execuções.');
  }
  if (runA.environment.browserLabel !== runB.environment.browserLabel) {
    warnings.push(
      `Navegadores diferentes: ${runA.environment.browserLabel} vs ${runB.environment.browserLabel}.`,
    );
  }

  return {
    runA,
    runB,
    avgFps: calcDelta(runA.metrics.avgFps, runB.metrics.avgFps),
    onePercentLowFps: calcDelta(runA.metrics.onePercentLowFps, runB.metrics.onePercentLowFps),
    p50Ms: calcDelta(runA.metrics.frameTimeP50Ms, runB.metrics.frameTimeP50Ms),
    p95Ms: calcDelta(runA.metrics.frameTimeP95Ms, runB.metrics.frameTimeP95Ms),
    p99Ms: calcDelta(runA.metrics.frameTimeP99Ms, runB.metrics.frameTimeP99Ms),
    simCpuMs: calcDelta(runA.metrics.simCpu.avgMs, runB.metrics.simCpu.avgMs),
    renderPrepCpuMs: calcDelta(runA.metrics.renderPrepCpu.avgMs, runB.metrics.renderPrepCpu.avgMs),
    warnings,
  };
}

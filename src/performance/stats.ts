import {
  GRAPHICS_LOAD_PRESETS,
  type PerfComparisonDelta,
  type PerfComparisonResult,
  type PerfCpuBreakdownStats,
  type PerfDimensions,
  type PerfEnvironmentInfo,
  type PerfGoalCriteria,
  type PerfGoalThreshold,
  type PerfIncompleteReason,
  type PerfLoadMedianSummary,
  type PerfRunEligibility,
  type PerfRunResult,
  type PerfSeriesClassification,
  type PerfSeriesLoadStatus,
  type PerfSeriesOption,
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

function hasValidPositiveDims(dims: PerfDimensions | null | undefined): dims is PerfDimensions {
  return (
    dims != null &&
    typeof dims.width === 'number' &&
    typeof dims.height === 'number' &&
    Number.isFinite(dims.width) &&
    Number.isFinite(dims.height) &&
    dims.width > 0 &&
    dims.height > 0
  );
}

export function formatDims(dims: PerfDimensions | null | undefined): string {
  if (!hasValidPositiveDims(dims)) return 'N/D';
  return `${Math.round(dims.width)}×${Math.round(dims.height)}`;
}

export function parsePresetDims(
  preset: PerfTestConfig['resolutionPreset'] | undefined,
): PerfDimensions | null {
  if (!preset || preset === 'native') return null;
  const match = /^(\d+)x(\d+)$/.exec(preset);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }
  return { width, height };
}

function getRequestedDims(run: PerfRunResult): PerfDimensions | null {
  const req = run.environment?.requestedResolution;
  if (hasValidPositiveDims(req)) return req;
  return parsePresetDims(run.config?.resolutionPreset);
}

export function isResolutionMismatch(run: PerfRunResult): boolean {
  if (run.environment?.resolutionMismatch === true) return true;
  const req = getRequestedDims(run);
  const eff = run.environment?.effectiveDrawingBuffer;
  if (!req || !hasValidPositiveDims(eff)) return false;
  return Math.round(eff.width) !== Math.round(req.width) || Math.round(eff.height) !== Math.round(req.height);
}

export function describeResolutionMismatch(run: PerfRunResult): string {
  const req = getRequestedDims(run);
  const eff = run.environment?.effectiveDrawingBuffer;
  if (req) {
    return `Resolução solicitada ${formatDims(req)}, mas buffer efetivo em ${formatDims(eff)} (execução excluída da aprovação para a resolução solicitada).`;
  }
  return (
    run.environment?.resolutionMismatchNote ??
    `Divergência de resolução (buffer efetivo em ${formatDims(eff)}).`
  );
}

function pushUnique(target: string[], item: string): void {
  if (item && !target.includes(item)) {
    target.push(item);
  }
}

export function getMissingMetadataReasons(run: PerfRunResult): string[] {
  const missing: string[] = [];
  const env = run.environment;
  const cfg = run.config;

  if (!hasValidPositiveDims(env?.effectiveDrawingBuffer)) {
    pushUnique(missing, 'Metadados insuficientes: dimensão do buffer efetivo ausente ou inválida.');
  }
  if (!cfg || typeof cfg.environmentTheme !== 'string' || cfg.environmentTheme.trim().length === 0) {
    pushUnique(missing, 'Metadados insuficientes: cenário regional ausente.');
  }
  if (!cfg || typeof cfg.formation !== 'string' || cfg.formation.trim().length === 0) {
    pushUnique(missing, 'Metadados insuficientes: formação ausente.');
  }
  if (!cfg || typeof cfg.atmosphereEnabled !== 'boolean') {
    pushUnique(missing, 'Metadados insuficientes: flag de atmosfera ausente.');
  }
  if (!cfg || typeof cfg.shadowsEnabled !== 'boolean') {
    pushUnique(missing, 'Metadados insuficientes: flag de sombras ausente.');
  }
  if (!cfg || (cfg.durationMode !== 'standard_30s' && cfg.durationMode !== 'quick_10s')) {
    pushUnique(missing, 'Metadados insuficientes: modo de duração ausente.');
  }
  if (!cfg || typeof cfg.seed !== 'number' || !Number.isFinite(cfg.seed)) {
    pushUnique(missing, 'Metadados insuficientes: semente determinística ausente.');
  }
  if (!env || (env.rendererType !== 'WebGL' && env.rendererType !== 'Canvas')) {
    pushUnique(missing, 'Metadados insuficientes: tipo de renderizador ausente ou desconhecido.');
  }
  if (!env || typeof env.resolutionMismatch !== 'boolean') {
    pushUnique(missing, 'Metadados insuficientes: indicador resolutionMismatch ausente.');
  }
  if (typeof run.targetLoadMatched !== 'boolean') {
    pushUnique(missing, 'Metadados insuficientes: indicador targetLoadMatched ausente.');
  }
  if (Array.isArray(run.metadataWarnings)) {
    for (const w of run.metadataWarnings) {
      if (typeof w === 'string' && w.trim().length > 0) {
        pushUnique(missing, w.trim());
      }
    }
  }

  return missing;
}

/**
 * Regra comum de elegibilidade:
 * - comparable: permite entrar em medianas e comparacoes como medicao valida/comparavel.
 * - verdictEligible: permite participar do veredito de capacidade de uma serie grafica.
 */
export function evaluateRunEligibility(run: PerfRunResult): PerfRunEligibility {
  const resolutionMismatch = isResolutionMismatch(run);
  const missingMeta = getMissingMetadataReasons(run);
  const metadataSufficient = missingMeta.length === 0;

  const comparableReasons: string[] = [];
  if (run.status !== 'valid') {
    pushUnique(
      comparableReasons,
      run.incompleteMessage
        ? `Execução incompleta: ${run.incompleteMessage}`
        : 'Execução incompleta.',
    );
  }
  if (run.targetLoadMatched !== true) {
    pushUnique(
      comparableReasons,
      run.targetLoadNote ?? 'Carga solicitada não foi atingida integralmente.',
    );
  }
  if (resolutionMismatch) {
    pushUnique(comparableReasons, describeResolutionMismatch(run));
  }
  if (
    run.metrics?.avgFps == null ||
    !Number.isFinite(run.metrics.avgFps) ||
    run.metrics?.frameTimeP95Ms == null ||
    !Number.isFinite(run.metrics.frameTimeP95Ms)
  ) {
    pushUnique(
      comparableReasons,
      'Métricas essenciais ausentes (FPS médio ou frame time p95).',
    );
  }
  if (!metadataSufficient) {
    for (const m of missingMeta) {
      pushUnique(comparableReasons, m);
    }
  }

  const comparable = comparableReasons.length === 0;

  const verdictReasons = [...comparableReasons];
  if (run.source !== 'session') {
    pushUnique(
      verdictReasons,
      'Execução importada (somente referência; não participa do veredito).',
    );
  }
  if (!run.seriesId || run.seriesId.trim().length === 0) {
    pushUnique(
      verdictReasons,
      'Execução avulsa sem série (seriesId ausente; não participa do veredito).',
    );
  }
  if (run.config?.automatedFastTiming === true) {
    pushUnique(
      verdictReasons,
      'Execução em modo acelerado de teste automatizado (perfTestFast); não participa do veredito.',
    );
  }

  const verdictEligible = verdictReasons.length === 0;

  return {
    comparable,
    verdictEligible,
    resolutionMismatch,
    metadataSufficient,
    reasons: verdictReasons,
  };
}

export function isRunComparable(run: PerfRunResult): boolean {
  return evaluateRunEligibility(run).comparable;
}

export function isRunVerdictEligible(run: PerfRunResult): boolean {
  return evaluateRunEligibility(run).verdictEligible;
}

function shortSeriesToken(seriesId: string): string {
  const m = /^series_(\d+)_\d+$/.exec(seriesId);
  return m ? `Série #${m[1]}` : seriesId;
}

export function formatSeriesLabel(
  seriesId: string | null,
  source: PerfRunResult['source'],
): string {
  const normalized = typeof seriesId === 'string' ? seriesId.trim() : '';
  if (source === 'imported') {
    return normalized ? `Importada (${shortSeriesToken(normalized)})` : 'Importada (avulsa)';
  }
  if (!normalized) return 'Avulsa';
  return shortSeriesToken(normalized);
}

export function formatEffectiveResolution(run: PerfRunResult): string {
  const eff = formatDims(run.environment?.effectiveDrawingBuffer);
  if (isResolutionMismatch(run)) {
    const req = getRequestedDims(run);
    if (req) return `${eff} (solic. ${formatDims(req)})`;
  }
  return eff;
}

export function buildConfigSignature(
  config: PerfTestConfig,
  env?: Pick<
    PerfEnvironmentInfo,
    'effectiveDrawingBuffer' | 'rendererType' | 'webglRenderer' | 'softwareRenderingDetected'
  > | null,
): string {
  const buf = hasValidPositiveDims(env?.effectiveDrawingBuffer)
    ? formatDims(env!.effectiveDrawingBuffer).replace('×', 'x')
    : 'nd';
  const rendererType = env?.rendererType ?? 'nd';
  const webglRenderer = (env?.webglRenderer ?? 'none').trim();
  const sw =
    env?.softwareRenderingDetected == null
      ? 'sw?'
      : env.softwareRenderingDetected
        ? 'sw1'
        : 'sw0';
  return [
    config.environmentTheme,
    config.formation,
    config.atmosphereEnabled ? 'atm1' : 'atm0',
    config.shadowsEnabled ? 'shd1' : 'shd0',
    `preset:${config.resolutionPreset}`,
    `buf:${buf}`,
    config.durationMode,
    `seed:${config.seed}`,
    config.automatedFastTiming ? 'fast1' : 'fast0',
    `rend:${rendererType}:${webglRenderer}:${sw}`,
  ].join('|');
}

export function computeLoadMedians(runs: readonly PerfRunResult[]): PerfLoadMedianSummary[] {
  const groups = new Map<
    string,
    {
      mode: PerfRunResult['config']['mode'];
      loadValue: number;
      loadLabel: string;
      seriesId: string | null;
      seriesLabel: string;
      resolutionLabel: string;
      conditionSignature: string;
      valid: PerfRunResult[];
      incompleteCount: number;
      excludedResolutionCount: number;
    }
  >();

  for (const run of runs) {
    const loadValue = getLoadValueForRun(run);
    const seriesId =
      typeof run.seriesId === 'string' && run.seriesId.trim().length > 0
        ? run.seriesId.trim()
        : null;
    const seriesLabel = formatSeriesLabel(seriesId, run.source);
    const resolutionLabel = formatEffectiveResolution(run);
    const conditionSignature = `${run.config.mode}|${buildConfigSignature(run.config, run.environment)}`;
    const key = `${run.source}::${seriesId ?? '__avulsa__'}::${run.config.mode}:${loadValue}::${conditionSignature}`;
    const loadLabel =
      run.config.mode === 'canas_referencia'
        ? `Canas (${formatPtInt(loadValue)} min.)`
        : run.config.mode === 'carga_grafica'
          ? `${formatPtInt(loadValue)} miniaturas`
          : `${loadValue} formações`;

    let grp = groups.get(key);
    if (!grp) {
      grp = {
        mode: run.config.mode,
        loadValue,
        loadLabel,
        seriesId,
        seriesLabel,
        resolutionLabel,
        conditionSignature,
        valid: [],
        incompleteCount: 0,
        excludedResolutionCount: 0,
      };
      groups.set(key, grp);
    }

    const elig = evaluateRunEligibility(run);
    if (elig.comparable) {
      grp.valid.push(run);
    } else {
      grp.incompleteCount++;
      if (elig.resolutionMismatch) {
        grp.excludedResolutionCount++;
      }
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
      seriesId: grp.seriesId,
      seriesLabel: grp.seriesLabel,
      resolutionLabel: grp.resolutionLabel,
      conditionSignature: grp.conditionSignature,
      validCount: grp.valid.length,
      incompleteCount: grp.incompleteCount,
      excludedResolutionCount: grp.excludedResolutionCount,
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
    if (a.loadValue !== b.loadValue) return a.loadValue - b.loadValue;
    const ro = a.resolutionLabel.localeCompare(b.resolutionLabel, 'pt-BR');
    if (ro !== 0) return ro;
    const so = a.seriesLabel.localeCompare(b.seriesLabel, 'pt-BR');
    if (so !== 0) return so;
    return a.conditionSignature.localeCompare(b.conditionSignature);
  });

  return summaries;
}

function summarizeConfigForClassification(run: PerfRunResult): string {
  const { config, environment } = run;
  const eff = formatDims(environment?.effectiveDrawingBuffer);
  const res =
    config.resolutionPreset === 'native'
      ? `${eff} (nativa)`
      : isResolutionMismatch(run)
        ? `${formatDims(getRequestedDims(run))} (buffer efetivo: ${eff})`
        : eff;
  const dur = config.durationMode === 'standard_30s' ? '30 s' : '10 s';
  const rend = environment?.webglRenderer
    ? `${environment.rendererType} (${environment.webglRenderer})`
    : environment?.rendererType ?? 'N/D';
  return `${config.environmentTheme} • ${config.formation} • ${res} • ${dur} • atm:${config.atmosphereEnabled ? 'sim' : 'não'} • sombras:${config.shadowsEnabled ? 'sim' : 'não'} • semente ${config.seed} • ${rend}`;
}

function runPassesGoal(run: PerfRunResult, goal: PerfGoalThreshold): boolean {
  const elig = evaluateRunEligibility(run);
  return (
    elig.verdictEligible &&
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
  customInsufficientMessage?: string,
): PerfTierVerdict {
  if (!isComplete) {
    return {
      status: 'insufficient_data',
      maxApprovedLoad: null,
      message:
        customInsufficientMessage ??
        'Dados insuficientes (série incompleta — requer 3 repetições válidas distintas por carga da mesma série e configuração).',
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

function buildEmptyLoads(expectedLoads: readonly number[]): PerfSeriesLoadStatus[] {
  return expectedLoads.map((load) => ({
    load,
    validReps: 0,
    incompleteReps: 0,
    excludedMismatchReps: 0,
    excludedResolutionReps: 0,
    excludedOtherReps: 0,
    duplicateReps: 0,
    lowFpsAborted: false,
    passes60: false,
    passes30: false,
  }));
}

export function classifyGraphicsSeries(
  runs: readonly PerfRunResult[],
  criteria: PerfGoalCriteria,
  options?: {
    seriesAbortedReason?: PerfIncompleteReason | null;
    expectedLoads?: readonly number[];
    seriesId?: string | null;
  },
): PerfSeriesClassification {
  const expectedLoads = options?.expectedLoads ?? GRAPHICS_LOAD_PRESETS;
  const maxCatalogLoad = expectedLoads[expectedLoads.length - 1] ?? 10000;
  const caveat =
    'Resultado válido exclusivamente para as condições medidas acima. Não extrapole para cargas não medidas, outras máquinas ou combates com IA.';

  const exclusionNotes: string[] = [];
  let avulsaCount = 0;
  let importedCount = 0;

  const bySeries = new Map<string, { runs: PerfRunResult[]; lastIndex: number }>();
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i];
    if (r.config.mode !== 'carga_grafica') continue;
    if (r.source !== 'session') {
      importedCount++;
      continue;
    }
    const sid = typeof r.seriesId === 'string' ? r.seriesId.trim() : '';
    if (!sid) {
      avulsaCount++;
      continue;
    }
    const entry = bySeries.get(sid);
    if (entry) {
      entry.runs.push(r);
      entry.lastIndex = i;
    } else {
      bySeries.set(sid, { runs: [r], lastIndex: i });
    }
  }

  if (avulsaCount > 0) {
    pushUnique(
      exclusionNotes,
      `${avulsaCount} execução(ões) avulsa(s) da sessão sem série foram excluídas do veredito (disponíveis para comparação manual).`,
    );
  }
  if (importedCount > 0) {
    pushUnique(
      exclusionNotes,
      `${importedCount} execução(ões) importada(s) são apenas referência e não participam do veredito.`,
    );
  }

  // Ordem decrescente pelo ultimo indice no array para selecionar a serie mais recente
  const orderedSeries = Array.from(bySeries.entries()).sort(
    (a, b) => b[1].lastIndex - a[1].lastIndex,
  );
  const availableSeries: PerfSeriesOption[] = orderedSeries.map(([seriesId, entry]) => {
    const firstValid = entry.runs.find((r) => evaluateRunEligibility(r).verdictEligible) ?? entry.runs[0];
    const resLabel = firstValid ? formatEffectiveResolution(firstValid) : 'N/D';
    return {
      seriesId,
      label: `${formatSeriesLabel(seriesId, 'session')} • ${resLabel} (${entry.runs.length} exec.)`,
      runCount: entry.runs.length,
    };
  });

  const latestSeriesId = availableSeries[0]?.seriesId ?? null;
  const requestedSeriesId =
    typeof options?.seriesId === 'string' && options.seriesId.trim().length > 0
      ? options.seriesId.trim()
      : null;
  const selectedSeriesId = requestedSeriesId ?? latestSeriesId;
  const selectedEntry = selectedSeriesId ? bySeries.get(selectedSeriesId) : undefined;

  if (!selectedSeriesId || !selectedEntry || selectedEntry.runs.length === 0) {
    if (requestedSeriesId && !selectedEntry) {
      pushUnique(
        exclusionNotes,
        `Série selecionada "${requestedSeriesId}" não encontrada nas execuções da sessão.`,
      );
    }
    return {
      criteria,
      seriesId: null,
      seriesLabel: null,
      effectiveResolutionLabel: null,
      availableSeries,
      configSignature: null,
      configSummary: null,
      totalExpectedLoads: expectedLoads.length,
      loads: buildEmptyLoads(expectedLoads),
      fps60: buildTierVerdict(null, maxCatalogLoad, false),
      fps30: buildTierVerdict(null, maxCatalogLoad, false),
      abortedAtLoad: null,
      abortedNote: null,
      completedLoadsBeforeAbort: [],
      exclusionNotes,
      caveat,
    };
  }

  const seriesRuns = selectedEntry.runs;
  const refRun = seriesRuns.find((r) => evaluateRunEligibility(r).verdictEligible) ?? seriesRuns[0];
  const refSig = buildConfigSignature(refRun.config, refRun.environment);
  const effectiveResolutionLabel = formatEffectiveResolution(refRun);
  const isLatestSelected = selectedSeriesId === latestSeriesId;

  const loadsStatus: PerfSeriesLoadStatus[] = [];
  let abortedAtLoad: number | null = null;
  let totalExcludedResolution = 0;
  let totalDuplicateReps = 0;
  let totalExcludedMismatch = 0;
  let totalExcludedOther = 0;
  let hasFastTimingExclusion = false;
  let hasMetadataExclusion = false;
  let hasConditionDriftExclusion = false;
  let hasInvalidRepNumber = false;
  let firstResolutionMismatchRun: PerfRunResult | null = null;

  for (const load of expectedLoads) {
    const atLoad = seriesRuns.filter((r) => r.config.graphicsLoad === load);
    const lowFpsAborted = atLoad.some((r) => r.incompleteReason === 'low_fps_abort');
    if (lowFpsAborted && abortedAtLoad == null) {
      abortedAtLoad = load;
    }

    let incompleteReps = 0;
    let excludedResolutionReps = 0;
    let excludedMismatchReps = 0;
    let excludedOtherReps = 0;
    let duplicateReps = 0;

    const distinctByRep = new Map<number, PerfRunResult>();
    const seenIds = new Set<string>();

    for (const r of atLoad) {
      if (r.status !== 'valid') {
        incompleteReps++;
        continue;
      }

      const elig = evaluateRunEligibility(r);
      if (elig.resolutionMismatch) {
        excludedResolutionReps++;
        totalExcludedResolution++;
        if (!firstResolutionMismatchRun) firstResolutionMismatchRun = r;
        pushUnique(exclusionNotes, describeResolutionMismatch(r));
        continue;
      }

      if (r.targetLoadMatched !== true) {
        excludedMismatchReps++;
        totalExcludedMismatch++;
        continue;
      }

      if (!elig.verdictEligible) {
        excludedOtherReps++;
        totalExcludedOther++;
        if (r.config.automatedFastTiming === true) hasFastTimingExclusion = true;
        if (!elig.metadataSufficient) hasMetadataExclusion = true;
        continue;
      }

      const sig = buildConfigSignature(r.config, r.environment);
      if (sig !== refSig) {
        excludedOtherReps++;
        totalExcludedOther++;
        hasConditionDriftExclusion = true;
        continue;
      }

      if (!Number.isInteger(r.repetition) || r.repetition < 1) {
        excludedOtherReps++;
        totalExcludedOther++;
        hasInvalidRepNumber = true;
        continue;
      }

      if (seenIds.has(r.id) || distinctByRep.has(r.repetition)) {
        duplicateReps++;
        totalDuplicateReps++;
        continue;
      }

      seenIds.add(r.id);
      distinctByRep.set(r.repetition, r);
    }

    const distinctRuns = Array.from(distinctByRep.values());
    const validReps = distinctRuns.length;
    const hasThree = validReps >= 3;
    const chosen = distinctRuns.slice(0, 3);
    const passes60 = hasThree && chosen.every((r) => runPassesGoal(r, criteria.fps60));
    const passes30 = hasThree && chosen.every((r) => runPassesGoal(r, criteria.fps30));

    loadsStatus.push({
      load,
      validReps,
      incompleteReps,
      excludedMismatchReps,
      excludedResolutionReps,
      excludedOtherReps,
      duplicateReps,
      lowFpsAborted,
      passes60,
      passes30,
    });
  }

  if (totalExcludedMismatch > 0) {
    pushUnique(
      exclusionNotes,
      `${totalExcludedMismatch} repetição(ões) excluída(s) por divergência na carga de miniaturas.`,
    );
  }
  if (hasFastTimingExclusion) {
    pushUnique(
      exclusionNotes,
      'Execuções em modo acelerado (perfTestFast) não participam do veredito.',
    );
  }
  if (hasMetadataExclusion) {
    pushUnique(
      exclusionNotes,
      'Execuções com metadados insuficientes não participam do veredito.',
    );
  }
  if (hasConditionDriftExclusion) {
    pushUnique(
      exclusionNotes,
      'Execuções com condições efetivas diferentes da referência da série foram excluídas.',
    );
  }
  if (hasInvalidRepNumber) {
    pushUnique(
      exclusionNotes,
      'Execuções sem número de repetição válido foram excluídas.',
    );
  }
  if (totalDuplicateReps > 0) {
    pushUnique(
      exclusionNotes,
      `${totalDuplicateReps} repetição(ões) duplicada(s) ignorada(s) (exigem-se 3 repetições distintas por carga).`,
    );
  }

  const completedLoadsBeforeAbort =
    abortedAtLoad != null
      ? loadsStatus
          .filter((ls) => ls.load < abortedAtLoad! && ls.validReps >= 3)
          .map((ls) => ls.load)
      : [];

  // Serie completa: todas as cargas com >= 3 repeticoes validas distintas,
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

  const seriesCancelled =
    seriesRuns.some((r) => r.incompleteReason === 'cancelled') ||
    (isLatestSelected && options?.seriesAbortedReason === 'cancelled');

  const abortedNote =
    abortedAtLoad != null
      ? completedLoadsBeforeAbort.length > 0
        ? `Escalada interrompida em ${formatPtInt(abortedAtLoad)} miniaturas (FPS abaixo de 10 por 3 segundos consecutivos). Cargas anteriores concluídas: ${completedLoadsBeforeAbort.map(formatPtInt).join(', ')} miniaturas.`
        : `Escalada interrompida em ${formatPtInt(abortedAtLoad)} miniaturas (FPS abaixo de 10 por 3 segundos consecutivos). Nenhuma carga anterior foi concluída.`
      : seriesCancelled
        ? 'Série cancelada manualmente antes do término de todas as cargas.'
        : null;

  const onlyExcludedByResolution =
    !isComplete &&
    totalExcludedResolution > 0 &&
    loadsStatus.every((ls) => ls.validReps === 0);

  const customInsufficientMessage = onlyExcludedByResolution && firstResolutionMismatchRun
    ? `Sem aprovação para ${formatDims(getRequestedDims(firstResolutionMismatchRun))}: execuções excluídas por divergência de resolução (buffer efetivo em ${formatDims(firstResolutionMismatchRun.environment.effectiveDrawingBuffer)}).`
    : undefined;

  return {
    criteria,
    seriesId: selectedSeriesId,
    seriesLabel: formatSeriesLabel(selectedSeriesId, 'session'),
    effectiveResolutionLabel,
    availableSeries,
    configSignature: refSig,
    configSummary: summarizeConfigForClassification(refRun),
    totalExpectedLoads: expectedLoads.length,
    loads: loadsStatus,
    fps60: buildTierVerdict(max60, maxCatalogLoad, isComplete, customInsufficientMessage),
    fps30: buildTierVerdict(max30, maxCatalogLoad, isComplete, customInsufficientMessage),
    abortedAtLoad,
    abortedNote,
    completedLoadsBeforeAbort,
    exclusionNotes,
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
  const eligA = evaluateRunEligibility(runA);
  const eligB = evaluateRunEligibility(runB);

  if (runA.status !== 'valid' || runB.status !== 'valid') {
    warnings.push('Uma ou ambas as execuções estão marcadas como incompletas.');
  }
  if (eligA.resolutionMismatch) {
    warnings.push(`Execução A: ${describeResolutionMismatch(runA)}`);
  }
  if (eligB.resolutionMismatch) {
    warnings.push(`Execução B: ${describeResolutionMismatch(runB)}`);
  }
  if (!eligA.metadataSufficient) {
    warnings.push('Execução A possui metadados insuficientes (comparação apenas informativa).');
  }
  if (!eligB.metadataSufficient) {
    warnings.push('Execução B possui metadados insuficientes (comparação apenas informativa).');
  }
  if (runA.targetLoadMatched !== true || runB.targetLoadMatched !== true) {
    warnings.push('Em pelo menos uma execução a carga solicitada não foi atingida integralmente.');
  }
  if ((runA.seriesId ?? null) !== (runB.seriesId ?? null)) {
    warnings.push(
      `Séries diferentes: ${formatSeriesLabel(runA.seriesId ?? null, runA.source)} vs ${formatSeriesLabel(runB.seriesId ?? null, runB.source)}.`,
    );
  }
  if (runA.config.mode !== runB.config.mode) {
    warnings.push(`Modos diferentes: "${runA.config.mode}" vs "${runB.config.mode}".`);
  }
  const loadA = getLoadValueForRun(runA);
  const loadB = getLoadValueForRun(runB);
  if (loadA !== loadB) {
    warnings.push(`Cargas diferentes: ${formatPtInt(loadA)} vs ${formatPtInt(loadB)}.`);
  }
  if (runA.config.resolutionPreset !== runB.config.resolutionPreset) {
    warnings.push(
      `Presets de resolução solicitada diferentes: ${runA.config.resolutionPreset} vs ${runB.config.resolutionPreset}.`,
    );
  }
  if (
    runA.environment.effectiveDrawingBuffer.width !== runB.environment.effectiveDrawingBuffer.width ||
    runA.environment.effectiveDrawingBuffer.height !== runB.environment.effectiveDrawingBuffer.height
  ) {
    warnings.push(
      `Resoluções efetivas diferentes: ${formatDims(runA.environment.effectiveDrawingBuffer)} vs ${formatDims(runB.environment.effectiveDrawingBuffer)}.`,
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

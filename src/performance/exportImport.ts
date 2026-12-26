import { getAppVersion, getLabVersion } from '@/core/appVersion';
import { evaluateRunEligibility, formatDims, parsePresetDims } from './stats';
import {
  PERF_EXPORT_FORMAT,
  PERF_EXPORT_SCHEMA_VERSION,
  type PerfDimensions,
  type PerfGoalCriteria,
  type PerfLabExportPayload,
  type PerfResolutionPresetId,
  type PerfRunResult,
  type PerfSeriesClassification,
  type PerfTestMode,
} from './types';

const VALID_MODES = new Set<PerfTestMode>(['canas_referencia', 'carga_grafica', 'carga_tatica']);
const VALID_PRESETS = new Set<PerfResolutionPresetId>(['native', '1920x1080', '2560x1440', '3440x1440']);
const MAX_IMPORTED_RUNS = 250;
const MAX_IMPORTED_INTERVALS = 100_000;

function csvEscape(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function fmtNum(val: number | null | undefined, digits = 2): string {
  if (val == null || !Number.isFinite(val)) return '';
  return val.toFixed(digits);
}

export function exportRunsToCsv(runs: readonly PerfRunResult[]): string {
  const headers = [
    'id',
    'origem',
    'data_iso',
    'versao_app',
    'versao_lab',
    'revisao_git',
    'modo_build',
    'modo',
    'carga_solicitada_miniaturas',
    'formacoes_solicitadas',
    'repeticao',
    'total_repeticoes',
    'status',
    'motivo_incompleto',
    'carga_atingida',
    'cenario',
    'formacao',
    'atmosfera',
    'sombras',
    'semente',
    'duracao_modo',
    'modo_rapido_teste_auto',
    'duracao_efetiva_ms',
    'navegador',
    'renderizador',
    'webgl_renderer',
    'software_rendering',
    'viewport_css',
    'dpr',
    'resolucao_preset',
    'buffer_efetivo',
    'amostras',
    'fps_medio',
    'fps_1pct_low',
    'ft_p50_ms',
    'ft_p95_ms',
    'ft_p99_ms',
    'ft_max_ms',
    'pct_acima_16_67ms',
    'pct_acima_33_33ms',
    'qtd_acima_50ms',
    'cpu_sim_medio_ms',
    'cpu_sim_p95_ms',
    'cpu_render_prep_medio_ms',
    'cpu_render_prep_p95_ms',
    'soldados_sim_ini',
    'soldados_sim_med',
    'soldados_sim_fim',
    'formacoes_ativas_med',
    'miniaturas_tropa_prep_ini',
    'miniaturas_tropa_prep_med',
    'miniaturas_tropa_prep_fim',
    'miniaturas_em_camera_med',
    'oficiais_med',
    'estandartes_med',
    'projeteis_med',
    'vfx_ativos_med',
    'heap_js_pico_mb',
    'serie_id',
    'resolucao_solicitada',
    'divergencia_resolucao',
    'comparavel',
    'elegivel_veredito',
    'metadados_suficientes',
    'motivos_exclusao',
  ];

  const lines = [headers.join(',')];
  for (const r of runs) {
    const elig = evaluateRunEligibility(r);
    const reqDims = r.environment?.requestedResolution ?? parsePresetDims(r.config?.resolutionPreset);
    const row = [
      r.id,
      r.source,
      r.environment.timestampIso,
      r.environment.appVersion,
      r.environment.labVersion,
      r.environment.gitRevision ?? '',
      r.environment.buildMode,
      r.config.mode,
      r.entityCounts.requestedTroopMiniatures,
      r.entityCounts.requestedFormations,
      r.repetition,
      r.totalRepetitions,
      r.status,
      r.incompleteReason ?? '',
      r.targetLoadMatched ? 'sim' : 'nao',
      r.config.environmentTheme,
      r.config.formation,
      r.config.atmosphereEnabled ? 'sim' : 'nao',
      r.config.shadowsEnabled ? 'sim' : 'nao',
      r.config.seed,
      r.config.durationMode,
      r.config.automatedFastTiming ? 'sim' : 'nao',
      fmtNum(r.metrics.durationActualMs, 1),
      r.environment.browserLabel,
      r.environment.rendererType,
      r.environment.webglRenderer ?? '',
      r.environment.softwareRenderingDetected == null
        ? ''
        : r.environment.softwareRenderingDetected
          ? 'sim'
          : 'nao',
      `${r.environment.viewportCss.width}x${r.environment.viewportCss.height}`,
      fmtNum(r.environment.dpr, 2),
      r.config.resolutionPreset,
      `${r.environment.effectiveDrawingBuffer.width}x${r.environment.effectiveDrawingBuffer.height}`,
      r.metrics.sampleCount,
      fmtNum(r.metrics.avgFps, 2),
      fmtNum(r.metrics.onePercentLowFps, 2),
      fmtNum(r.metrics.frameTimeP50Ms, 2),
      fmtNum(r.metrics.frameTimeP95Ms, 2),
      fmtNum(r.metrics.frameTimeP99Ms, 2),
      fmtNum(r.metrics.frameTimeMaxMs, 2),
      fmtNum(r.metrics.pctAbove16_67ms, 2),
      fmtNum(r.metrics.pctAbove33_33ms, 2),
      r.metrics.countAbove50ms,
      fmtNum(r.metrics.simCpu.avgMs, 3),
      fmtNum(r.metrics.simCpu.p95Ms, 3),
      fmtNum(r.metrics.renderPrepCpu.avgMs, 3),
      fmtNum(r.metrics.renderPrepCpu.p95Ms, 3),
      r.entityCounts.simulatedSoldiers.initial,
      fmtNum(r.entityCounts.simulatedSoldiers.avg, 1),
      r.entityCounts.simulatedSoldiers.final,
      fmtNum(r.entityCounts.activeFormations.avg, 1),
      r.entityCounts.preparedTroopMiniatures.initial,
      fmtNum(r.entityCounts.preparedTroopMiniatures.avg, 1),
      r.entityCounts.preparedTroopMiniatures.final,
      fmtNum(r.entityCounts.inCameraTroopMiniatures.avg, 1),
      fmtNum(r.entityCounts.officersDrawn.avg, 1),
      fmtNum(r.entityCounts.bannersDrawn.avg, 1),
      fmtNum(r.entityCounts.projectilesDrawn.avg, 1),
      fmtNum(r.entityCounts.vfxActive.avg, 1),
      fmtNum(r.metrics.jsHeap?.peakMb ?? null, 2),
      r.seriesId ?? '',
      reqDims ? formatDims(reqDims) : 'nativa',
      elig.resolutionMismatch ? 'sim' : 'nao',
      elig.comparable ? 'sim' : 'nao',
      elig.verdictEligible ? 'sim' : 'nao',
      elig.metadataSufficient ? 'sim' : 'nao',
      elig.reasons.join('; '),
    ];
    lines.push(row.map(csvEscape).join(','));
  }

  return lines.join('\n');
}

export function buildExportPayload(params: {
  runs: readonly PerfRunResult[];
  criteria: PerfGoalCriteria;
  seriesClassification: PerfSeriesClassification;
  labVersion?: string;
  appVersion?: string;
}): PerfLabExportPayload {
  return {
    format: PERF_EXPORT_FORMAT,
    schemaVersion: PERF_EXPORT_SCHEMA_VERSION,
    exportedAtIso: new Date().toISOString(),
    labVersion: params.labVersion ?? getLabVersion(),
    appVersion: params.appVersion ?? getAppVersion(),
    criteria: params.criteria,
    seriesClassification: params.seriesClassification,
    runEligibility: params.runs.map((r) => ({
      id: r.id,
      ...evaluateRunEligibility(r),
    })),
    runs: params.runs.map((r) => ({
      ...r,
      rawFrameIntervalsMs: [...r.rawFrameIntervalsMs],
    })),
  };
}

export function exportReportToJson(payload: PerfLabExportPayload): string {
  return JSON.stringify(
    payload,
    (_key, value) => (typeof value === 'number' && !Number.isFinite(value) ? null : value),
    2,
  );
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNullableFinite(v: unknown): boolean {
  return v === null || (typeof v === 'number' && Number.isFinite(v));
}

function isPositiveDims(v: unknown): v is PerfDimensions {
  return (
    isObject(v) &&
    typeof v.width === 'number' &&
    typeof v.height === 'number' &&
    Number.isFinite(v.width) &&
    Number.isFinite(v.height) &&
    v.width > 0 &&
    v.height > 0
  );
}

function pushWarning(warnings: string[], msg: string): void {
  if (msg && !warnings.includes(msg)) warnings.push(msg);
}

function validateRunObject(raw: unknown, index: number): { ok: true; run: PerfRunResult } | { ok: false; error: string } {
  if (!isObject(raw)) {
    return { ok: false, error: `Execução #${index + 1} não é um objeto válido.` };
  }
  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    return { ok: false, error: `Execução #${index + 1} não possui identificador válido.` };
  }
  if (raw.status !== 'valid' && raw.status !== 'incomplete') {
    return { ok: false, error: `Execução #${index + 1} possui status inválido.` };
  }
  if (!isObject(raw.config) || !VALID_MODES.has(raw.config.mode as PerfTestMode)) {
    return { ok: false, error: `Execução #${index + 1} possui modo ou configuração incompatível.` };
  }
  if (!isObject(raw.environment) || !isObject(raw.environment.effectiveDrawingBuffer) || !isObject(raw.environment.viewportCss)) {
    return { ok: false, error: `Execução #${index + 1} não contém metadados de ambiente completos.` };
  }
  if (!isObject(raw.metrics) || !isNullableFinite(raw.metrics.avgFps) || !isNullableFinite(raw.metrics.frameTimeP95Ms)) {
    return { ok: false, error: `Execução #${index + 1} possui métricas inválidas.` };
  }
  if (!isObject(raw.entityCounts) || typeof raw.entityCounts.requestedTroopMiniatures !== 'number') {
    return { ok: false, error: `Execução #${index + 1} não possui contagem de entidades válida.` };
  }
  if (!Array.isArray(raw.rawFrameIntervalsMs) || raw.rawFrameIntervalsMs.length > MAX_IMPORTED_INTERVALS) {
    return { ok: false, error: `Execução #${index + 1} possui lista de intervalos brutos inválida ou acima do limite.` };
  }
  for (let i = 0; i < raw.rawFrameIntervalsMs.length; i++) {
    const sample = raw.rawFrameIntervalsMs[i];
    if (typeof sample !== 'number' || !Number.isFinite(sample) || sample < 0) {
      return { ok: false, error: `Execução #${index + 1} contém intervalo bruto inválido na posição ${i}.` };
    }
  }

  const warnings: string[] = [];
  if (Array.isArray(raw.metadataWarnings)) {
    for (const w of raw.metadataWarnings) {
      if (typeof w === 'string' && w.trim().length > 0) pushWarning(warnings, w.trim());
    }
  }

  const rawCfg = raw.config;
  const rawEnv = raw.environment;

  // Normalizacao retrocompativel preservando todas as amostras originais
  const normalizedSeriesId =
    raw.seriesId === undefined
      ? (pushWarning(warnings, 'Metadado ausente no arquivo importado: seriesId (tratada como avulsa).'), null)
      : raw.seriesId === null || typeof raw.seriesId === 'string'
        ? raw.seriesId
        : (pushWarning(warnings, 'Metadado inválido no arquivo importado: seriesId (tratada como avulsa).'), null);

  const normalizedTargetLoadMatched =
    typeof raw.targetLoadMatched === 'boolean'
      ? raw.targetLoadMatched
      : (pushWarning(warnings, 'Metadado ausente no arquivo importado: targetLoadMatched.'), false);

  let normalizedPreset: PerfResolutionPresetId;
  if (typeof rawCfg.resolutionPreset === 'string' && VALID_PRESETS.has(rawCfg.resolutionPreset as PerfResolutionPresetId)) {
    normalizedPreset = rawCfg.resolutionPreset as PerfResolutionPresetId;
  } else {
    normalizedPreset = 'native';
    pushWarning(warnings, 'Metadado ausente no arquivo importado: resolutionPreset.');
  }

  if (typeof rawCfg.environmentTheme !== 'string' || rawCfg.environmentTheme.trim().length === 0) {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: environmentTheme.');
  }
  if (typeof rawCfg.formation !== 'string' || rawCfg.formation.trim().length === 0) {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: formation.');
  }
  if (typeof rawCfg.atmosphereEnabled !== 'boolean') {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: atmosphereEnabled.');
  }
  if (typeof rawCfg.shadowsEnabled !== 'boolean') {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: shadowsEnabled.');
  }
  if (rawCfg.durationMode !== 'standard_30s' && rawCfg.durationMode !== 'quick_10s') {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: durationMode.');
  }
  if (typeof rawCfg.seed !== 'number' || !Number.isFinite(rawCfg.seed)) {
    pushWarning(warnings, 'Metadado ausente no arquivo importado: seed.');
  }

  const normalizedRendererType: PerfRunResult['environment']['rendererType'] =
    rawEnv.rendererType === 'WebGL' || rawEnv.rendererType === 'Canvas'
      ? rawEnv.rendererType
      : (pushWarning(warnings, 'Metadado ausente no arquivo importado: rendererType.'), 'Desconhecido');

  const effBuf = rawEnv.effectiveDrawingBuffer;
  if (!isPositiveDims(effBuf)) {
    pushWarning(warnings, 'Metadado inválido no arquivo importado: effectiveDrawingBuffer.');
  }

  let normalizedRequestedResolution: PerfDimensions | null;
  if (rawEnv.requestedResolution === undefined) {
    normalizedRequestedResolution = parsePresetDims(normalizedPreset);
    pushWarning(warnings, 'Metadado ausente no arquivo importado: requestedResolution.');
  } else if (rawEnv.requestedResolution === null || isPositiveDims(rawEnv.requestedResolution)) {
    normalizedRequestedResolution = rawEnv.requestedResolution;
  } else {
    normalizedRequestedResolution = parsePresetDims(normalizedPreset);
    pushWarning(warnings, 'Metadado inválido no arquivo importado: requestedResolution.');
  }

  let normalizedResolutionMismatch: boolean;
  if (typeof rawEnv.resolutionMismatch === 'boolean') {
    normalizedResolutionMismatch = rawEnv.resolutionMismatch;
  } else {
    normalizedResolutionMismatch =
      normalizedRequestedResolution != null && isPositiveDims(effBuf)
        ? Math.round(effBuf.width) !== Math.round(normalizedRequestedResolution.width) ||
          Math.round(effBuf.height) !== Math.round(normalizedRequestedResolution.height)
        : false;
    pushWarning(warnings, 'Metadado ausente no arquivo importado: resolutionMismatch.');
  }

  const base = raw as unknown as PerfRunResult;
  const imported: PerfRunResult = {
    ...base,
    source: 'imported',
    seriesId: normalizedSeriesId,
    targetLoadMatched: normalizedTargetLoadMatched,
    config: {
      ...base.config,
      resolutionPreset: normalizedPreset,
    },
    environment: {
      ...base.environment,
      rendererType: normalizedRendererType,
      requestedResolution: normalizedRequestedResolution,
      resolutionMismatch: normalizedResolutionMismatch,
    },
    rawFrameIntervalsMs: [...raw.rawFrameIntervalsMs],
    ...(warnings.length > 0 ? { metadataWarnings: warnings } : {}),
  };
  return { ok: true, run: imported };
}

export function parseAndValidateReportJson(
  rawText: string,
): { ok: true; payload: PerfLabExportPayload } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Arquivo inválido: não é um JSON bem formado.' };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: 'Arquivo incompatível: o conteúdo raiz deve ser um objeto JSON.' };
  }
  if (parsed.format !== PERF_EXPORT_FORMAT) {
    return {
      ok: false,
      error: `Formato incompatível: esperado "${PERF_EXPORT_FORMAT}".`,
    };
  }
  if (parsed.schemaVersion !== PERF_EXPORT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versão de esquema incompatível: esperado ${PERF_EXPORT_SCHEMA_VERSION}, recebido ${String(parsed.schemaVersion)}.`,
    };
  }
  if (!Array.isArray(parsed.runs)) {
    return { ok: false, error: 'Arquivo incompatível: campo "runs" ausente ou inválido.' };
  }
  if (parsed.runs.length > MAX_IMPORTED_RUNS) {
    return { ok: false, error: `Arquivo excede o limite de ${MAX_IMPORTED_RUNS} execuções.` };
  }

  const validatedRuns: PerfRunResult[] = [];
  for (let i = 0; i < parsed.runs.length; i++) {
    const res = validateRunObject(parsed.runs[i], i);
    if (!res.ok) return res;
    validatedRuns.push(res.run);
  }

  const payload = parsed as unknown as PerfLabExportPayload;
  return {
    ok: true,
    payload: {
      ...payload,
      runs: validatedRuns,
    },
  };
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import type { BattleEnvironmentThemeId, FormationId } from '@/core/types';

export type PerfTestMode = 'canas_referencia' | 'carga_grafica' | 'carga_tatica';

export const GRAPHICS_LOAD_PRESETS = [500, 1000, 2000, 5000, 10000] as const;
export type PerfGraphicsLoad = (typeof GRAPHICS_LOAD_PRESETS)[number];

export const TACTICAL_LOAD_PRESETS = [12, 24, 48, 96] as const;
export type PerfTacticalLoad = (typeof TACTICAL_LOAD_PRESETS)[number];

export const TOTAL_TACTICAL_MINIATURES = 960;

export type PerfResolutionPresetId = 'native' | '1920x1080' | '2560x1440' | '3440x1440';
export type PerfDurationMode = 'standard_30s' | 'quick_10s';

export type PerfRunPhase =
  | 'idle'
  | 'loading'
  | 'warmup'
  | 'stabilizing'
  | 'measuring'
  | 'completed'
  | 'cancelled'
  | 'interrupted';

export type PerfRunStatus = 'valid' | 'incomplete';

export type PerfIncompleteReason =
  | 'tab_hidden'
  | 'resolution_changed'
  | 'context_lost'
  | 'cancelled'
  | 'early_combat_end'
  | 'low_fps_abort'
  | 'error';

export interface PerfTestConfig {
  mode: PerfTestMode;
  graphicsLoad: PerfGraphicsLoad;
  tacticalLoad: PerfTacticalLoad;
  durationMode: PerfDurationMode;
  repetitions: number;
  environmentTheme: BattleEnvironmentThemeId;
  formation: FormationId;
  atmosphereEnabled: boolean;
  shadowsEnabled: boolean;
  resolutionPreset: PerfResolutionPresetId;
  seed: number;
  automatedFastTiming?: boolean;
}

export interface PerfDimensions {
  width: number;
  height: number;
}

export interface PerfEnvironmentInfo {
  timestampIso: string;
  gitRevision: string | null;
  gitDirty: boolean | null;
  appVersion: string;
  labVersion: string;
  buildMode: string;
  userAgent: string;
  browserLabel: string;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  rendererType: 'WebGL' | 'Canvas' | 'Desconhecido';
  webglVendor: string | null;
  webglRenderer: string | null;
  softwareRenderingDetected: boolean | null;
  isHeadless: boolean;
  viewportCss: PerfDimensions;
  dpr: number;
  requestedResolution: PerfDimensions | null;
  effectiveDrawingBuffer: PerfDimensions;
  canvasDisplayCss: PerfDimensions;
  resolutionMismatch: boolean;
  resolutionMismatchNote: string | null;
  engineDeltaNote: string;
}

export interface PerfCpuBreakdownStats {
  avgMs: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
  p99Ms: number | null;
  maxMs: number | null;
}

export interface PerfCountSummary {
  initial: number;
  avg: number;
  min: number;
  max: number;
  final: number;
}

export interface PerfFrameRenderCounts {
  simulatedSoldiers: number;
  activeFormations: number;
  preparedTroopMiniatures: number;
  inCameraTroopMiniatures: number;
  officersDrawn: number;
  bannersDrawn: number;
  projectilesDrawn: number;
  vfxActive: number;
}

export interface PerfEntityCounts {
  requestedFormations: number;
  requestedTroopMiniatures: number;
  simulatedSoldiers: PerfCountSummary;
  activeFormations: PerfCountSummary;
  preparedTroopMiniatures: PerfCountSummary;
  inCameraTroopMiniatures: PerfCountSummary;
  officersDrawn: PerfCountSummary;
  bannersDrawn: PerfCountSummary;
  projectilesDrawn: PerfCountSummary;
  vfxActive: PerfCountSummary;
  visualScaleNote: string;
}

export interface PerfHeapStats {
  initialMb: number;
  avgMb: number;
  peakMb: number;
  finalMb: number;
  limitMb: number | null;
}

export interface PerfRunMetrics {
  sampleCount: number;
  durationActualMs: number;
  avgFps: number | null;
  onePercentLowFps: number | null;
  frameTimeP50Ms: number | null;
  frameTimeP95Ms: number | null;
  frameTimeP99Ms: number | null;
  frameTimeMinMs: number | null;
  frameTimeMaxMs: number | null;
  pctAbove16_67ms: number | null;
  pctAbove33_33ms: number | null;
  countAbove50ms: number;
  simCpu: PerfCpuBreakdownStats;
  renderPrepCpu: PerfCpuBreakdownStats;
  jsHeap: PerfHeapStats | null;
}

export interface PerfRunResult {
  id: string;
  label: string;
  source: 'session' | 'imported';
  seriesId: string | null;
  repetition: number;
  totalRepetitions: number;
  status: PerfRunStatus;
  incompleteReason: PerfIncompleteReason | null;
  incompleteMessage: string | null;
  targetLoadMatched: boolean;
  targetLoadNote: string | null;
  config: PerfTestConfig;
  environment: PerfEnvironmentInfo;
  metrics: PerfRunMetrics;
  entityCounts: PerfEntityCounts;
  rawFrameIntervalsMs: number[];
  /**
   * Avisos de metadados ausentes em arquivos importados de versoes anteriores.
   * As amostras originais sao sempre preservadas.
   */
  metadataWarnings?: string[];
}

/** Regra comum de elegibilidade de uma execucao. */
export interface PerfRunEligibility {
  /** Pode ser usada em medianas e comparacoes como medicao comparavel. */
  comparable: boolean;
  /** Pode participar do veredito de capacidade de uma serie. */
  verdictEligible: boolean;
  resolutionMismatch: boolean;
  metadataSufficient: boolean;
  reasons: string[];
}

export interface PerfGoalThreshold {
  minAvgFps: number;
  maxP95Ms: number;
}

export interface PerfGoalCriteria {
  fps60: PerfGoalThreshold;
  fps30: PerfGoalThreshold;
}

export const DEFAULT_PERF_GOAL_CRITERIA: PerfGoalCriteria = {
  fps60: { minAvgFps: 58, maxP95Ms: 18 },
  fps30: { minAvgFps: 29, maxP95Ms: 35 },
};

export interface PerfLoadMedianSummary {
  key: string;
  mode: PerfTestMode;
  loadValue: number;
  loadLabel: string;
  seriesId: string | null;
  seriesLabel: string;
  resolutionLabel: string;
  conditionSignature: string;
  validCount: number;
  /** Execucoes do grupo excluidas da mediana (incompletas, divergentes ou sem metadados). */
  incompleteCount: number;
  excludedResolutionCount: number;
  medianAvgFps: number | null;
  medianOnePercentLowFps: number | null;
  medianP50Ms: number | null;
  medianP95Ms: number | null;
  medianP99Ms: number | null;
  medianSimCpuMs: number | null;
  medianRenderPrepCpuMs: number | null;
}

export type PerfTierVerdictStatus =
  | 'insufficient_data'
  | 'none_approved'
  | 'approved'
  | 'at_least_max';

export interface PerfTierVerdict {
  status: PerfTierVerdictStatus;
  maxApprovedLoad: number | null;
  message: string;
}

export interface PerfSeriesLoadStatus {
  load: number;
  /** Repeticoes validas distintas (por numero de repeticao) da serie selecionada. */
  validReps: number;
  incompleteReps: number;
  excludedMismatchReps: number;
  excludedResolutionReps: number;
  excludedOtherReps: number;
  duplicateReps: number;
  lowFpsAborted: boolean;
  passes60: boolean;
  passes30: boolean;
}

export interface PerfSeriesOption {
  seriesId: string;
  label: string;
  runCount: number;
}

export interface PerfSeriesClassification {
  criteria: PerfGoalCriteria;
  seriesId: string | null;
  seriesLabel: string | null;
  effectiveResolutionLabel: string | null;
  availableSeries: PerfSeriesOption[];
  configSignature: string | null;
  configSummary: string | null;
  totalExpectedLoads: number;
  loads: PerfSeriesLoadStatus[];
  fps60: PerfTierVerdict;
  fps30: PerfTierVerdict;
  abortedAtLoad: number | null;
  abortedNote: string | null;
  completedLoadsBeforeAbort: number[];
  exclusionNotes: string[];
  caveat: string;
}

export interface PerfComparisonDelta {
  abs: number | null;
  pct: number | null;
}

export interface PerfComparisonResult {
  runA: PerfRunResult;
  runB: PerfRunResult;
  avgFps: PerfComparisonDelta;
  onePercentLowFps: PerfComparisonDelta;
  p50Ms: PerfComparisonDelta;
  p95Ms: PerfComparisonDelta;
  p99Ms: PerfComparisonDelta;
  simCpuMs: PerfComparisonDelta;
  renderPrepCpuMs: PerfComparisonDelta;
  warnings: string[];
}

export interface PerfLiveTelemetry {
  phase: PerfRunPhase;
  label: string;
  repetition: number;
  totalRepetitions: number;
  seriesStepIndex: number;
  seriesTotalSteps: number;
  phaseElapsedMs: number;
  phaseTargetMs: number;
  remainingMs: number;
  seriesRemainingMs: number;
  sampleCount: number;
  rollingFps1s: number | null;
  avgFpsSoFar: number | null;
  lastFrameMs: number | null;
  lastSimCpuMs: number | null;
  lastRenderPrepCpuMs: number | null;
  requestedFormations: number;
  requestedTroopMiniatures: number;
  counts: PerfFrameRenderCounts;
  recentIntervalsMs: number[];
  jsHeapMb: number | null;
  jsHeapLimitMb: number | null;
  lowFpsStreakMs: number;
  resolutionInfo: PerfEnvironmentInfo | null;
}

export const PERF_EXPORT_FORMAT = 'imperium-perf-lab-report' as const;
export const PERF_EXPORT_SCHEMA_VERSION = 1 as const;

export interface PerfLabExportPayload {
  format: typeof PERF_EXPORT_FORMAT;
  schemaVersion: typeof PERF_EXPORT_SCHEMA_VERSION;
  exportedAtIso: string;
  labVersion: string;
  appVersion: string;
  criteria: PerfGoalCriteria;
  seriesClassification: PerfSeriesClassification;
  runs: PerfRunResult[];
  /** Opcional (ausente em arquivos anteriores): elegibilidade calculada por execucao. */
  runEligibility?: Array<{ id: string } & PerfRunEligibility>;
}

import { create } from 'zustand';
import { DEFAULT_SYNTHETIC_SEED } from './scenarios';
import {
  DEFAULT_PERF_GOAL_CRITERIA,
  type PerfEnvironmentInfo,
  type PerfGoalCriteria,
  type PerfIncompleteReason,
  type PerfLiveTelemetry,
  type PerfRunPhase,
  type PerfRunResult,
  type PerfTestConfig,
} from './types';

export type PerfLabTab = 'config' | 'live' | 'results';

export const DEFAULT_PERF_CONFIG: PerfTestConfig = {
  mode: 'carga_grafica',
  graphicsLoad: 1000,
  tacticalLoad: 24,
  durationMode: 'standard_30s',
  repetitions: 1,
  environmentTheme: 'apulia_plains',
  formation: 'linha',
  atmosphereEnabled: true,
  shadowsEnabled: true,
  resolutionPreset: 'native',
  seed: DEFAULT_SYNTHETIC_SEED,
};

interface PerfLabStoreState {
  config: PerfTestConfig;
  criteria: PerfGoalCriteria;
  activeTab: PerfLabTab;
  panelCollapsed: boolean;
  phase: PerfRunPhase;
  isRunning: boolean;
  isSeriesRunning: boolean;
  seriesStepIndex: number;
  seriesTotalSteps: number;
  seriesAbortedReason: PerfIncompleteReason | null;
  seriesAbortedMessage: string | null;
  lastInterruptReason: PerfIncompleteReason | null;
  lastInterruptMessage: string | null;
  liveTelemetry: PerfLiveTelemetry | null;
  environmentPreview: PerfEnvironmentInfo | null;
  runs: PerfRunResult[];
  importedRuns: PerfRunResult[];
  compareRunAId: string | null;
  compareRunBId: string | null;
  importStatusMessage: { kind: 'success' | 'error'; text: string } | null;

  updateConfig: (patch: Partial<PerfTestConfig>) => void;
  updateCriteria: (patch: {
    fps60MinAvg?: number;
    fps60MaxP95?: number;
    fps30MinAvg?: number;
    fps30MaxP95?: number;
  }) => void;
  setActiveTab: (tab: PerfLabTab) => void;
  togglePanelCollapsed: () => void;
  setPanelCollapsed: (collapsed: boolean) => void;
  setEnvironmentPreview: (env: PerfEnvironmentInfo | null) => void;
  setExecutionState: (patch: Partial<Pick<
    PerfLabStoreState,
    | 'phase'
    | 'isRunning'
    | 'isSeriesRunning'
    | 'seriesStepIndex'
    | 'seriesTotalSteps'
    | 'seriesAbortedReason'
    | 'seriesAbortedMessage'
    | 'lastInterruptReason'
    | 'lastInterruptMessage'
  >>) => void;
  setLiveTelemetry: (telemetry: PerfLiveTelemetry | null) => void;
  appendRun: (run: PerfRunResult) => void;
  addImportedRuns: (runs: PerfRunResult[]) => void;
  clearImportedRuns: () => void;
  clearSessionRuns: () => void;
  setCompareRuns: (runAId: string | null, runBId: string | null) => void;
  setImportStatusMessage: (msg: { kind: 'success' | 'error'; text: string } | null) => void;
  resetSessionTransient: () => void;
}

export const usePerfLabStore = create<PerfLabStoreState>((set, get) => ({
  config: { ...DEFAULT_PERF_CONFIG },
  criteria: {
    fps60: { ...DEFAULT_PERF_GOAL_CRITERIA.fps60 },
    fps30: { ...DEFAULT_PERF_GOAL_CRITERIA.fps30 },
  },
  activeTab: 'config',
  panelCollapsed: false,
  phase: 'idle',
  isRunning: false,
  isSeriesRunning: false,
  seriesStepIndex: 0,
  seriesTotalSteps: 0,
  seriesAbortedReason: null,
  seriesAbortedMessage: null,
  lastInterruptReason: null,
  lastInterruptMessage: null,
  liveTelemetry: null,
  environmentPreview: null,
  runs: [],
  importedRuns: [],
  compareRunAId: null,
  compareRunBId: null,
  importStatusMessage: null,

  updateConfig: (patch) => {
    if (get().isRunning) return;
    set((s) => ({ config: { ...s.config, ...patch } }));
  },

  updateCriteria: (patch) => {
    set((s) => ({
      criteria: {
        fps60: {
          minAvgFps:
            patch.fps60MinAvg != null && Number.isFinite(patch.fps60MinAvg) && patch.fps60MinAvg > 0
              ? patch.fps60MinAvg
              : s.criteria.fps60.minAvgFps,
          maxP95Ms:
            patch.fps60MaxP95 != null && Number.isFinite(patch.fps60MaxP95) && patch.fps60MaxP95 > 0
              ? patch.fps60MaxP95
              : s.criteria.fps60.maxP95Ms,
        },
        fps30: {
          minAvgFps:
            patch.fps30MinAvg != null && Number.isFinite(patch.fps30MinAvg) && patch.fps30MinAvg > 0
              ? patch.fps30MinAvg
              : s.criteria.fps30.minAvgFps,
          maxP95Ms:
            patch.fps30MaxP95 != null && Number.isFinite(patch.fps30MaxP95) && patch.fps30MaxP95 > 0
              ? patch.fps30MaxP95
              : s.criteria.fps30.maxP95Ms,
        },
      },
    }));
  },

  setActiveTab: (activeTab) => set({ activeTab }),
  togglePanelCollapsed: () => set((s) => ({ panelCollapsed: !s.panelCollapsed })),
  setPanelCollapsed: (panelCollapsed) => set({ panelCollapsed }),
  setEnvironmentPreview: (environmentPreview) => set({ environmentPreview }),
  setExecutionState: (patch) => set(patch),
  setLiveTelemetry: (liveTelemetry) => set({ liveTelemetry }),

  appendRun: (run) =>
    set((s) => {
      const nextRuns = [...s.runs, run];
      const all = [...s.importedRuns, ...nextRuns];
      let nextA = s.compareRunAId;
      let nextB = s.compareRunBId;
      if (!nextA && all.length >= 1) nextA = all[0].id;
      if (all.length >= 2) {
        if (!nextB || nextB === nextA) {
          nextB = run.id;
        }
      }
      return {
        runs: nextRuns,
        compareRunAId: nextA,
        compareRunBId: nextB,
      };
    }),

  addImportedRuns: (imported) =>
    set((s) => {
      const existingIds = new Set([
        ...s.importedRuns.map((r) => r.id),
        ...s.runs.map((r) => r.id),
      ]);
      const stamp = Date.now();
      const deduped = imported.map((r, i) => {
        if (!existingIds.has(r.id)) {
          existingIds.add(r.id);
          return r;
        }
        let suffix = 0;
        let uniqueId = `${r.id}_imp_${stamp}_${i}`;
        while (existingIds.has(uniqueId)) {
          suffix += 1;
          uniqueId = `${r.id}_imp_${stamp}_${i}_${suffix}`;
        }
        existingIds.add(uniqueId);
        return { ...r, id: uniqueId };
      });
      const nextImported = [...s.importedRuns, ...deduped];
      const nextA = s.compareRunAId ?? nextImported[0]?.id ?? null;
      const nextB = s.compareRunBId ?? s.runs[s.runs.length - 1]?.id ?? null;
      return {
        importedRuns: nextImported,
        compareRunAId: nextA,
        compareRunBId: nextB,
      };
    }),

  clearImportedRuns: () => set({ importedRuns: [], importStatusMessage: null }),
  clearSessionRuns: () =>
    set((s) => ({
      runs: [],
      seriesAbortedReason: null,
      seriesAbortedMessage: null,
      lastInterruptReason: null,
      lastInterruptMessage: null,
      compareRunAId: s.importedRuns[0]?.id ?? null,
      compareRunBId: null,
    })),
  setCompareRuns: (compareRunAId, compareRunBId) => set({ compareRunAId, compareRunBId }),
  setImportStatusMessage: (importStatusMessage) => set({ importStatusMessage }),

  resetSessionTransient: () =>
    set({
      phase: 'idle',
      isRunning: false,
      isSeriesRunning: false,
      seriesStepIndex: 0,
      seriesTotalSteps: 0,
      liveTelemetry: null,
      lastInterruptReason: null,
      lastInterruptMessage: null,
      importStatusMessage: null,
      panelCollapsed: false,
    }),
}));

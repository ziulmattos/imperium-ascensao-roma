import { computeCpuStats, computeFrameIntervalStats, computeRollingWindowFps } from './stats';
import type {
  PerfCountSummary,
  PerfEntityCounts,
  PerfEnvironmentInfo,
  PerfFrameRenderCounts,
  PerfHeapStats,
  PerfLiveTelemetry,
  PerfRunMetrics,
  PerfRunPhase,
} from './types';

function readJsHeapMb(): { usedMb: number; totalMb: number; limitMb: number | null } | null {
  if (typeof performance === 'undefined') return null;
  const perf = performance as Performance & {
    memory?: {
      usedJSHeapSize?: number;
      totalJSHeapSize?: number;
      jsHeapSizeLimit?: number;
    };
  };
  const mem = perf.memory;
  if (!mem || typeof mem.usedJSHeapSize !== 'number') return null;
  const toMb = (b: number) => b / (1024 * 1024);
  return {
    usedMb: toMb(mem.usedJSHeapSize),
    totalMb: typeof mem.totalJSHeapSize === 'number' ? toMb(mem.totalJSHeapSize) : toMb(mem.usedJSHeapSize),
    limitMb: typeof mem.jsHeapSizeLimit === 'number' ? toMb(mem.jsHeapSizeLimit) : null,
  };
}

const MAX_SAMPLES = 36_000;
const STABILIZE_FRAMES = 2;
const RECENT_CHART_POINTS = 180;
const LOW_FPS_THRESHOLD = 10;
const LOW_FPS_ABORT_MS = 3000;

interface CountAccumulator {
  hasValue: boolean;
  initial: number;
  sum: number;
  min: number;
  max: number;
  final: number;
  samples: number;
}

function createAccumulator(): CountAccumulator {
  return {
    hasValue: false,
    initial: 0,
    sum: 0,
    min: Infinity,
    max: -Infinity,
    final: 0,
    samples: 0,
  };
}

function resetAccumulator(acc: CountAccumulator): void {
  acc.hasValue = false;
  acc.initial = 0;
  acc.sum = 0;
  acc.min = Infinity;
  acc.max = -Infinity;
  acc.final = 0;
  acc.samples = 0;
}

function recordAccumulator(acc: CountAccumulator, value: number): void {
  if (!acc.hasValue) {
    acc.hasValue = true;
    acc.initial = value;
  }
  acc.sum += value;
  if (value < acc.min) acc.min = value;
  if (value > acc.max) acc.max = value;
  acc.final = value;
  acc.samples += 1;
}

function finalizeAccumulator(acc: CountAccumulator): PerfCountSummary {
  if (!acc.hasValue || acc.samples === 0) {
    return { initial: 0, avg: 0, min: 0, max: 0, final: 0 };
  }
  return {
    initial: acc.initial,
    avg: acc.sum / acc.samples,
    min: acc.min,
    max: acc.max,
    final: acc.final,
  };
}

export class PerfSampleCollector {
  private frameIntervals = new Float64Array(MAX_SAMPLES);
  private simCpuSamples = new Float64Array(MAX_SAMPLES);
  private renderPrepCpuSamples = new Float64Array(MAX_SAMPLES);
  private count = 0;
  private sumFrameMs = 0;

  private phase: 'warmup' | 'stabilizing' | 'measuring' | 'stopped' = 'stopped';
  private stabilizeRemaining = 0;
  private lastFrameTs: number | null = null;
  private measureStartTs: number | null = null;
  private lowFpsStreakMs = 0;
  private pendingSimCpuMs = 0;
  private pendingRenderPrepCpuMs = 0;
  private lastSimCpuMs: number | null = null;
  private lastRenderPrepCpuMs: number | null = null;
  private hasPendingCpu = false;

  private accSimulatedSoldiers = createAccumulator();
  private accActiveFormations = createAccumulator();
  private accPreparedTroopMiniatures = createAccumulator();
  private accInCameraTroopMiniatures = createAccumulator();
  private accOfficers = createAccumulator();
  private accBanners = createAccumulator();
  private accProjectiles = createAccumulator();
  private accVfx = createAccumulator();

  private lastCounts: PerfFrameRenderCounts = {
    simulatedSoldiers: 0,
    activeFormations: 0,
    preparedTroopMiniatures: 0,
    inCameraTroopMiniatures: 0,
    officersDrawn: 0,
    bannersDrawn: 0,
    projectilesDrawn: 0,
    vfxActive: 0,
  };

  private lastHeapSampleTs = -Infinity;
  private heapSamples = 0;
  private heapInitialMb = 0;
  private heapSumMb = 0;
  private heapPeakMb = 0;
  private heapFinalMb = 0;
  private heapLimitMb: number | null = null;
  private lastHeapMb: number | null = null;

  public startWarmup(): void {
    this.reset();
    this.phase = 'warmup';
  }

  public startStabilizing(): void {
    this.reset();
    this.phase = 'stabilizing';
    this.stabilizeRemaining = STABILIZE_FRAMES;
  }

  public stop(): void {
    this.phase = 'stopped';
  }

  public reset(): void {
    this.count = 0;
    this.sumFrameMs = 0;
    this.phase = 'stopped';
    this.stabilizeRemaining = 0;
    this.lastFrameTs = null;
    this.measureStartTs = null;
    this.lowFpsStreakMs = 0;
    this.pendingSimCpuMs = 0;
    this.pendingRenderPrepCpuMs = 0;
    this.lastSimCpuMs = null;
    this.lastRenderPrepCpuMs = null;
    this.hasPendingCpu = false;

    resetAccumulator(this.accSimulatedSoldiers);
    resetAccumulator(this.accActiveFormations);
    resetAccumulator(this.accPreparedTroopMiniatures);
    resetAccumulator(this.accInCameraTroopMiniatures);
    resetAccumulator(this.accOfficers);
    resetAccumulator(this.accBanners);
    resetAccumulator(this.accProjectiles);
    resetAccumulator(this.accVfx);

    this.lastCounts.simulatedSoldiers = 0;
    this.lastCounts.activeFormations = 0;
    this.lastCounts.preparedTroopMiniatures = 0;
    this.lastCounts.inCameraTroopMiniatures = 0;
    this.lastCounts.officersDrawn = 0;
    this.lastCounts.bannersDrawn = 0;
    this.lastCounts.projectilesDrawn = 0;
    this.lastCounts.vfxActive = 0;

    this.lastHeapSampleTs = -Infinity;
    this.heapSamples = 0;
    this.heapInitialMb = 0;
    this.heapSumMb = 0;
    this.heapPeakMb = 0;
    this.heapFinalMb = 0;
    this.heapLimitMb = null;
    this.lastHeapMb = null;
  }

  public dispose(): void {
    this.reset();
  }

  public getPhase(): 'warmup' | 'stabilizing' | 'measuring' | 'stopped' {
    return this.phase;
  }

  public getSampleCount(): number {
    return this.count;
  }

  public getLowFpsStreakMs(): number {
    return this.lowFpsStreakMs;
  }

  public isLowFpsThresholdBreached(): boolean {
    return this.phase === 'measuring' && this.lowFpsStreakMs >= LOW_FPS_ABORT_MS;
  }

  public getMeasuringElapsedMs(now: number): number {
    if (this.measureStartTs == null) return 0;
    return Math.max(0, now - this.measureStartTs);
  }

  /**
   * Chamado por BattleScene.update() durante a execucao ativa do laboratorio.
   * Nao publica nada no React/Zustand; apenas grava em campos escalares pre-alocados.
   */
  public recordSceneStep(
    simCpuMs: number,
    renderPrepCpuMs: number,
    counts: PerfFrameRenderCounts,
  ): void {
    this.pendingSimCpuMs = simCpuMs;
    this.pendingRenderPrepCpuMs = renderPrepCpuMs;
    this.lastSimCpuMs = simCpuMs;
    this.lastRenderPrepCpuMs = renderPrepCpuMs;
    this.hasPendingCpu = true;

    this.lastCounts.simulatedSoldiers = counts.simulatedSoldiers;
    this.lastCounts.activeFormations = counts.activeFormations;
    this.lastCounts.preparedTroopMiniatures = counts.preparedTroopMiniatures;
    this.lastCounts.inCameraTroopMiniatures = counts.inCameraTroopMiniatures;
    this.lastCounts.officersDrawn = counts.officersDrawn;
    this.lastCounts.bannersDrawn = counts.bannersDrawn;
    this.lastCounts.projectilesDrawn = counts.projectilesDrawn;
    this.lastCounts.vfxActive = counts.vfxActive;
  }

  /**
   * Chamado no evento POST_RENDER do ciclo real do Phaser usando performance.now().
   * Preserva intervalos longos sem clamping.
   */
  public onPostRender(now: number): void {
    if (this.phase === 'warmup' || this.phase === 'stopped') {
      return;
    }

    if (this.phase === 'stabilizing') {
      this.stabilizeRemaining -= 1;
      if (this.stabilizeRemaining <= 0) {
        this.phase = 'measuring';
        this.lastFrameTs = now;
        this.measureStartTs = now;
        this.hasPendingCpu = false;
        this.sampleHeapIfDue(now);
      }
      return;
    }

    if (this.lastFrameTs == null) {
      this.lastFrameTs = now;
      return;
    }

    const intervalMs = now - this.lastFrameTs;
    this.lastFrameTs = now;

    if (intervalMs > 0 && Number.isFinite(intervalMs) && this.count < MAX_SAMPLES) {
      const idx = this.count;
      this.frameIntervals[idx] = intervalMs;
      this.simCpuSamples[idx] = this.hasPendingCpu ? this.pendingSimCpuMs : NaN;
      this.renderPrepCpuSamples[idx] = this.hasPendingCpu ? this.pendingRenderPrepCpuMs : NaN;
      this.count = idx + 1;
      this.sumFrameMs += intervalMs;
      this.hasPendingCpu = false;

      recordAccumulator(this.accSimulatedSoldiers, this.lastCounts.simulatedSoldiers);
      recordAccumulator(this.accActiveFormations, this.lastCounts.activeFormations);
      recordAccumulator(this.accPreparedTroopMiniatures, this.lastCounts.preparedTroopMiniatures);
      recordAccumulator(this.accInCameraTroopMiniatures, this.lastCounts.inCameraTroopMiniatures);
      recordAccumulator(this.accOfficers, this.lastCounts.officersDrawn);
      recordAccumulator(this.accBanners, this.lastCounts.bannersDrawn);
      recordAccumulator(this.accProjectiles, this.lastCounts.projectilesDrawn);
      recordAccumulator(this.accVfx, this.lastCounts.vfxActive);

      const rollingFps = computeRollingWindowFps(this.frameIntervals, this.count, 1000);
      if (this.sumFrameMs >= 1000 && rollingFps != null && rollingFps < LOW_FPS_THRESHOLD) {
        this.lowFpsStreakMs += intervalMs;
      } else {
        this.lowFpsStreakMs = 0;
      }
    }

    this.sampleHeapIfDue(now);
  }

  private sampleHeapIfDue(now: number): void {
    if (now - this.lastHeapSampleTs < 500) return;
    this.lastHeapSampleTs = now;
    const heap = readJsHeapMb();
    if (!heap) return;
    this.lastHeapMb = heap.usedMb;
    this.heapLimitMb = heap.limitMb;
    if (this.heapSamples === 0) {
      this.heapInitialMb = heap.usedMb;
    }
    this.heapSamples += 1;
    this.heapSumMb += heap.usedMb;
    if (heap.usedMb > this.heapPeakMb) this.heapPeakMb = heap.usedMb;
    this.heapFinalMb = heap.usedMb;
  }

  public buildLiveTelemetry(params: {
    displayPhase: PerfRunPhase;
    label: string;
    repetition: number;
    totalRepetitions: number;
    seriesStepIndex: number;
    seriesTotalSteps: number;
    phaseElapsedMs: number;
    phaseTargetMs: number;
    seriesRemainingMs: number;
    requestedFormations: number;
    requestedTroopMiniatures: number;
    resolutionInfo: PerfEnvironmentInfo | null;
  }): PerfLiveTelemetry {
    const start = Math.max(0, this.count - RECENT_CHART_POINTS);
    const recentIntervalsMs: number[] = [];
    for (let i = start; i < this.count; i++) {
      recentIntervalsMs.push(this.frameIntervals[i]);
    }
    const lastFrameMs = this.count > 0 ? this.frameIntervals[this.count - 1] : null;
    const rollingFps1s = computeRollingWindowFps(this.frameIntervals, this.count, 1000);
    const avgFpsSoFar = this.count > 0 && this.sumFrameMs > 0 ? (1000 * this.count) / this.sumFrameMs : null;

    return {
      phase: params.displayPhase,
      label: params.label,
      repetition: params.repetition,
      totalRepetitions: params.totalRepetitions,
      seriesStepIndex: params.seriesStepIndex,
      seriesTotalSteps: params.seriesTotalSteps,
      phaseElapsedMs: params.phaseElapsedMs,
      phaseTargetMs: params.phaseTargetMs,
      remainingMs: Math.max(0, params.phaseTargetMs - params.phaseElapsedMs),
      seriesRemainingMs: Math.max(0, params.seriesRemainingMs),
      sampleCount: this.count,
      rollingFps1s,
      avgFpsSoFar,
      lastFrameMs,
      lastSimCpuMs: this.lastSimCpuMs,
      lastRenderPrepCpuMs: this.lastRenderPrepCpuMs,
      requestedFormations: params.requestedFormations,
      requestedTroopMiniatures: params.requestedTroopMiniatures,
      counts: { ...this.lastCounts },
      recentIntervalsMs,
      jsHeapMb: this.lastHeapMb,
      jsHeapLimitMb: this.heapLimitMb,
      lowFpsStreakMs: this.lowFpsStreakMs,
      resolutionInfo: params.resolutionInfo,
    };
  }

  /**
   * Finaliza metricas e ordena percentis estritamente fora da janela medida.
   */
  public finalize(
    durationActualMs: number,
    requestedFormations: number,
    requestedTroopMiniatures: number,
    visualScaleNote: string,
  ): {
    metrics: PerfRunMetrics;
    entityCounts: PerfEntityCounts;
    rawFrameIntervalsMs: number[];
  } {
    const rawFrameIntervalsMs = Array.from(this.frameIntervals.subarray(0, this.count));
    const simSamples: number[] = [];
    const renderSamples: number[] = [];
    for (let i = 0; i < this.count; i++) {
      const s = this.simCpuSamples[i];
      if (Number.isFinite(s) && s >= 0) simSamples.push(s);
      const r = this.renderPrepCpuSamples[i];
      if (Number.isFinite(r) && r >= 0) renderSamples.push(r);
    }

    const frameStats = computeFrameIntervalStats(rawFrameIntervalsMs);
    const simCpu = computeCpuStats(simSamples);
    const renderPrepCpu = computeCpuStats(renderSamples);

    const jsHeap: PerfHeapStats | null =
      this.heapSamples > 0
        ? {
            initialMb: this.heapInitialMb,
            avgMb: this.heapSumMb / this.heapSamples,
            peakMb: this.heapPeakMb,
            finalMb: this.heapFinalMb,
            limitMb: this.heapLimitMb,
          }
        : null;

    const entityCounts: PerfEntityCounts = {
      requestedFormations,
      requestedTroopMiniatures,
      simulatedSoldiers: finalizeAccumulator(this.accSimulatedSoldiers),
      activeFormations: finalizeAccumulator(this.accActiveFormations),
      preparedTroopMiniatures: finalizeAccumulator(this.accPreparedTroopMiniatures),
      inCameraTroopMiniatures: finalizeAccumulator(this.accInCameraTroopMiniatures),
      officersDrawn: finalizeAccumulator(this.accOfficers),
      bannersDrawn: finalizeAccumulator(this.accBanners),
      projectilesDrawn: finalizeAccumulator(this.accProjectiles),
      vfxActive: finalizeAccumulator(this.accVfx),
      visualScaleNote,
    };

    const metrics: PerfRunMetrics = {
      sampleCount: frameStats.sampleCount,
      durationActualMs: Math.max(durationActualMs, frameStats.sumMs),
      avgFps: frameStats.avgFps,
      onePercentLowFps: frameStats.onePercentLowFps,
      frameTimeP50Ms: frameStats.p50Ms,
      frameTimeP95Ms: frameStats.p95Ms,
      frameTimeP99Ms: frameStats.p99Ms,
      frameTimeMinMs: frameStats.minMs,
      frameTimeMaxMs: frameStats.maxMs,
      pctAbove16_67ms: frameStats.pctAbove16_67ms,
      pctAbove33_33ms: frameStats.pctAbove33_33ms,
      countAbove50ms: frameStats.countAbove50ms,
      simCpu,
      renderPrepCpu,
      jsHeap,
    };

    return {
      metrics,
      entityCounts,
      rawFrameIntervalsMs,
    };
  }
}

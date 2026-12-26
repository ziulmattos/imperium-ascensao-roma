import Phaser from 'phaser';
import { useGameStore } from '@/store/gameStore';
import { PerfSampleCollector } from './collector';
import {
  applyResolutionPreset,
  inspectEnvironment,
  readEffectiveBufferDimensions,
} from './environment';
import { perfLabBridge } from './perfLabBridge';
import { usePerfLabStore } from './perfLabStore';
import {
  buildPerfScenario,
  getCanasReferenceSummary,
  tickScriptedGraphicMarch,
} from './scenarios';
import {
  GRAPHICS_LOAD_PRESETS,
  type PerfDimensions,
  type PerfIncompleteReason,
  type PerfRunResult,
  type PerfTestConfig,
} from './types';

const UI_PUBLISH_INTERVAL_MS = 250; // Maximo 4 atualizacoes por segundo

const INCOMPLETE_REASON_LABELS: Record<PerfIncompleteReason, string> = {
  tab_hidden: 'Aba ficou oculta durante a execução.',
  resolution_changed: 'Resolução ou dimensões do canvas mudaram durante a medição.',
  context_lost: 'Contexto gráfico WebGL foi perdido.',
  cancelled: 'Execução cancelada pelo usuário (Esc / Cancelar).',
  early_combat_end: 'O combate terminou antes do fim da janela de medição.',
  low_fps_abort: 'FPS abaixo de 10 por 3 segundos consecutivos — escalada interrompida.',
  error: 'Erro inesperado durante a execução do teste.',
};

export function isAutomatedFastTimingEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('perfTestFast') === '1';
  } catch {
    return false;
  }
}

export function getTimingDurationsMs(config: PerfTestConfig): {
  warmupMs: number;
  measureMs: number;
} {
  if (config.automatedFastTiming) {
    return {
      warmupMs: 350,
      measureMs: config.durationMode === 'quick_10s' ? 1000 : 1600,
    };
  }
  return {
    warmupMs: 5000,
    measureMs: config.durationMode === 'quick_10s' ? 10000 : 30000,
  };
}

export function estimateTotalDurationMs(config: PerfTestConfig, isSeries: boolean): number {
  const { warmupMs, measureMs } = getTimingDurationsMs(config);
  const stabilizeOverheadMs = 500;
  const totalReps = isSeries ? GRAPHICS_LOAD_PRESETS.length * 3 : Math.max(1, config.repetitions);
  return totalReps * (warmupMs + measureMs + stabilizeOverheadMs);
}

function buildRunLabel(config: PerfTestConfig, repetition: number, totalRepetitions: number): string {
  const modeLabel =
    config.mode === 'canas_referencia'
      ? 'Canas 216 a.C.'
      : config.mode === 'carga_grafica'
        ? `Gráfico ${config.graphicsLoad.toLocaleString('pt-BR')} min.`
        : `Tático ${config.tacticalLoad} form.`;
  return `${modeLabel} • Rep. ${repetition}/${totalRepetitions}`;
}

function normalizeConfigForRun(raw: PerfTestConfig): PerfTestConfig {
  const fast = isAutomatedFastTimingEnabled();
  const base: PerfTestConfig = {
    ...raw,
    automatedFastTiming: fast ? true : undefined,
  };
  if (base.mode === 'canas_referencia') {
    const canas = getCanasReferenceSummary();
    return {
      ...base,
      seed: canas.seed,
      environmentTheme: 'apulia_plains',
      formation: 'linha',
    };
  }
  return base;
}

class PerfLabRunner {
  private collector = new PerfSampleCollector();
  private active = false;
  private running = false;
  private runSeq = 1;
  private seriesSeq = 1;

  private interruptReason: PerfIncompleteReason | null = null;
  private interruptResolver: (() => void) | null = null;
  private sceneCreatedResolver: (() => void) | null = null;
  private interruptListeners: Array<() => void> = [];
  private pendingTimers: number[] = [];
  private activeCleanupFns: Array<() => void> = [];
  private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private lastConfigSignatureForPreview = '';

  private notifyInterrupt(): void {
    const resolver = this.interruptResolver;
    this.interruptResolver = null;
    resolver?.();
    const sceneRes = this.sceneCreatedResolver;
    this.sceneCreatedResolver = null;
    sceneRes?.();
    const listeners = this.interruptListeners.splice(0, this.interruptListeners.length);
    for (const fn of listeners) {
      fn();
    }
  }

  public enterLab(): void {
    if (this.active) return;
    this.active = true;
    perfLabBridge.isActive = true;
    perfLabBridge.isRunning = false;

    const store = usePerfLabStore.getState();
    store.resetSessionTransient();

    if (isAutomatedFastTimingEnabled()) {
      store.updateConfig({ automatedFastTiming: true });
    }

    this.keydownHandler = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && this.running) {
        ev.preventDefault();
        ev.stopPropagation();
        this.cancel();
      }
    };
    window.addEventListener('keydown', this.keydownHandler, true);

    perfLabBridge.onSceneCreated = () => {
      const resolve = this.sceneCreatedResolver;
      this.sceneCreatedResolver = null;
      resolve?.();
    };

    perfLabBridge.onGameRegistered = () => {
      void this.syncPreviewAfterBoot();
    };

    this.applyIdlePreview(usePerfLabStore.getState().config);
    void this.syncPreviewAfterBoot();
  }

  public exitLab(): void {
    if (!this.active) return;
    this.cancel();
    this.active = false;
    this.running = false;
    this.clearPendingTimers();
    this.runActiveCleanups();

    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler, true);
      this.keydownHandler = null;
    }

    const game = perfLabBridge.game;
    if (game) {
      applyResolutionPreset(game, 'native');
    }

    this.collector.dispose();
    perfLabBridge.reset();
    this.lastConfigSignatureForPreview = '';
    usePerfLabStore.getState().resetSessionTransient();
  }

  public updatePreview(config: PerfTestConfig): void {
    if (!this.active || this.running) return;
    this.applyIdlePreview(config);
  }

  private async syncPreviewAfterBoot(): Promise<void> {
    if (!this.active) return;
    const ready = await this.waitForGameAndBoot(8000);
    if (!this.active || !ready || this.running) return;
    const game = perfLabBridge.game;
    if (!game) return;
    const config = usePerfLabStore.getState().config;
    applyResolutionPreset(game, config.resolutionPreset);
    await this.waitFrames(game, 2);
    if (!this.active || this.running) return;
    usePerfLabStore.getState().setEnvironmentPreview(inspectEnvironment(game, config.resolutionPreset));
    if (game.scene.isActive('BattleScene')) {
      game.scene.start('BattleScene');
    }
  }

  private applyIdlePreview(config: PerfTestConfig): void {
    const normalized = normalizeConfigForRun(config);
    const built = buildPerfScenario(normalized);
    built.battle.paused = true;
    perfLabBridge.battle = built.battle;
    perfLabBridge.atmosphereEnabled = normalized.atmosphereEnabled;
    perfLabBridge.shadowsEnabled = normalized.shadowsEnabled;
    perfLabBridge.simOptions = undefined;
    perfLabBridge.tickScriptedMarch = null;
    perfLabBridge.isRunning = false;

    const sig = `${normalized.mode}|${normalized.graphicsLoad}|${normalized.tacticalLoad}|${normalized.environmentTheme}|${normalized.formation}|${normalized.atmosphereEnabled}|${normalized.shadowsEnabled}|${normalized.resolutionPreset}|${normalized.seed}`;
    const game = perfLabBridge.game;
    if (game && game.registry.get('bootDone')) {
      applyResolutionPreset(game, normalized.resolutionPreset);
      usePerfLabStore
        .getState()
        .setEnvironmentPreview(inspectEnvironment(game, normalized.resolutionPreset));
      if (sig !== this.lastConfigSignatureForPreview) {
        this.lastConfigSignatureForPreview = sig;
        if (game.scene.isActive('BattleScene')) {
          game.scene.start('BattleScene');
        }
      }
      this.scheduleTimer(() => {
        if (!this.active || this.running) return;
        const g = perfLabBridge.game;
        if (g) {
          usePerfLabStore
            .getState()
            .setEnvironmentPreview(inspectEnvironment(g, usePerfLabStore.getState().config.resolutionPreset));
        }
      }, 150);
    }
  }

  public startSingleRun(overrideConfig?: PerfTestConfig): void {
    if (!this.active || this.running) return;
    const baseConfig = overrideConfig ?? usePerfLabStore.getState().config;
    const normalized = normalizeConfigForRun(baseConfig);
    const reps = overrideConfig ? 1 : Math.max(1, normalized.repetitions);
    void this.executeBatch(
      Array.from({ length: reps }, () => normalized),
      null,
      false,
    );
  }

  public startStandardSeries(): void {
    if (!this.active || this.running) return;
    const baseConfig = normalizeConfigForRun({
      ...usePerfLabStore.getState().config,
      mode: 'carga_grafica',
    });
    const queue: PerfTestConfig[] = [];
    for (const load of GRAPHICS_LOAD_PRESETS) {
      for (let r = 0; r < 3; r++) {
        queue.push({
          ...baseConfig,
          mode: 'carga_grafica',
          graphicsLoad: load,
          repetitions: 3,
        });
      }
    }
    const seriesId = `series_${this.seriesSeq++}_${Date.now()}`;
    void this.executeBatch(queue, seriesId, true);
  }

  public cancel(): void {
    if (!this.running) return;
    this.interruptReason = 'cancelled';
    this.notifyInterrupt();
  }

  private async executeBatch(
    queue: PerfTestConfig[],
    seriesId: string | null,
    isSeries: boolean,
  ): Promise<void> {
    this.running = true;
    this.interruptReason = null;
    perfLabBridge.isRunning = true;

    const store = usePerfLabStore.getState();
    store.setActiveTab('live');
    store.setExecutionState({
      phase: 'loading',
      isRunning: true,
      isSeriesRunning: isSeries,
      seriesStepIndex: 0,
      seriesTotalSteps: queue.length,
      seriesAbortedReason: null,
      seriesAbortedMessage: null,
      lastInterruptReason: null,
      lastInterruptMessage: null,
    });

    const totalSteps = queue.length;
    const singleDur = getTimingDurationsMs(queue[0]);
    const perStepEstMs = singleDur.warmupMs + singleDur.measureMs + 500;

    let seriesAbortedReason: PerfIncompleteReason | null = null;
    let seriesAbortedMessage: string | null = null;

    try {
      for (let stepIdx = 0; stepIdx < queue.length; stepIdx++) {
        if (!this.active) break;
        if (this.interruptReason === 'cancelled') {
          seriesAbortedReason = isSeries ? 'cancelled' : null;
          seriesAbortedMessage = isSeries
            ? 'Série cancelada manualmente antes do término de todas as cargas.'
            : null;
          break;
        }
        this.interruptReason = null;

        const cfg = queue[stepIdx];
        const repetition = isSeries ? (stepIdx % 3) + 1 : stepIdx + 1;
        const totalReps = isSeries ? 3 : queue.length;
        const remainingAfterThisMs = (totalSteps - stepIdx - 1) * perStepEstMs;

        usePerfLabStore.getState().setExecutionState({
          seriesStepIndex: stepIdx + 1,
          seriesTotalSteps: totalSteps,
        });

        const result = await this.runSingleRepetition(
          cfg,
          repetition,
          totalReps,
          seriesId,
          isSeries,
          stepIdx + 1,
          totalSteps,
          remainingAfterThisMs,
        );

        if (!this.active) break;
        usePerfLabStore.getState().appendRun(result);

        if (result.status === 'incomplete' && result.incompleteReason) {
          usePerfLabStore.getState().setExecutionState({
            lastInterruptReason: result.incompleteReason,
            lastInterruptMessage: result.incompleteMessage,
          });

          if (result.incompleteReason === 'cancelled') {
            seriesAbortedReason = isSeries ? 'cancelled' : null;
            seriesAbortedMessage = isSeries
              ? 'Série cancelada manualmente antes do término de todas as cargas.'
              : null;
            break;
          }

          if (isSeries && result.incompleteReason === 'low_fps_abort') {
            seriesAbortedReason = 'low_fps_abort';
            seriesAbortedMessage = `Escalada interrompida em ${cfg.graphicsLoad.toLocaleString('pt-BR')} miniaturas (FPS abaixo de 10 por 3 segundos consecutivos). Resultados anteriores preservados.`;
            break;
          }

          if (isSeries && (result.incompleteReason === 'context_lost' || result.incompleteReason === 'tab_hidden' || result.incompleteReason === 'resolution_changed')) {
            seriesAbortedReason = result.incompleteReason;
            seriesAbortedMessage = `Série interrompida: ${INCOMPLETE_REASON_LABELS[result.incompleteReason]} Resultados anteriores preservados.`;
            break;
          }
        }
      }
    } finally {
      this.running = false;
      perfLabBridge.isRunning = false;
      perfLabBridge.onSceneStep = null;
      perfLabBridge.onBattleFinished = null;
      perfLabBridge.tickScriptedMarch = null;
      perfLabBridge.simOptions = undefined;
      this.runActiveCleanups();
      this.clearPendingTimers();
      this.collector.stop();

      const finalReason = this.interruptReason;
      this.interruptReason = null;

      if (this.active) {
        const finalPhase =
          finalReason === 'cancelled'
            ? 'cancelled'
            : seriesAbortedReason != null
              ? 'interrupted'
              : 'completed';
        usePerfLabStore.getState().setExecutionState({
          phase: finalPhase,
          isRunning: false,
          isSeriesRunning: false,
          seriesAbortedReason,
          seriesAbortedMessage,
        });
        if (finalPhase === 'completed' || finalPhase === 'interrupted') {
          usePerfLabStore.getState().setActiveTab('results');
        }
        this.applyIdlePreview(usePerfLabStore.getState().config);
      }
    }
  }

  private async runSingleRepetition(
    config: PerfTestConfig,
    repetition: number,
    totalRepetitions: number,
    seriesId: string | null,
    isSeries: boolean,
    seriesStepIndex: number,
    seriesTotalSteps: number,
    remainingAfterThisMs: number,
  ): Promise<PerfRunResult> {
    const label = buildRunLabel(config, repetition, totalRepetitions);
    const { warmupMs, measureMs } = getTimingDurationsMs(config);

    const failEarly = (reason: PerfIncompleteReason, message?: string): PerfRunResult => {
      const env = inspectEnvironment(perfLabBridge.game, config.resolutionPreset);
      const summary =
        config.mode === 'canas_referencia'
          ? getCanasReferenceSummary()
          : {
              formations: config.mode === 'carga_grafica' ? 16 : config.tacticalLoad,
              troopMiniatures: config.mode === 'carga_grafica' ? config.graphicsLoad : 960,
            };
      const emptyFinalize = this.collector.finalize(
        0,
        summary.formations,
        summary.troopMiniatures,
        'Execução interrompida antes da conclusão da coleta.',
      );
      return {
        id: `run_${this.runSeq++}_${Date.now()}`,
        label,
        source: 'session',
        seriesId,
        repetition,
        totalRepetitions,
        status: 'incomplete',
        incompleteReason: reason,
        incompleteMessage: message ?? INCOMPLETE_REASON_LABELS[reason],
        targetLoadMatched: false,
        targetLoadNote: 'Amostra incompleta: execução interrompida antes do fim da coleta.',
        config: { ...config },
        environment: env,
        metrics: emptyFinalize.metrics,
        entityCounts: emptyFinalize.entityCounts,
        rawFrameIntervalsMs: [],
      };
    };

    try {
      // 1. Aguardar preload e instancia Phaser
      usePerfLabStore.getState().setExecutionState({ phase: 'loading' });
      const ready = await this.waitForGameAndBoot(15000);
      if (this.interruptReason) return failEarly(this.interruptReason);
      const game = perfLabBridge.game;
      if (!ready || !game) {
        return failEarly('error', 'Tempo esgotado aguardando o boot da cena de batalha do Phaser.');
      }

      if (typeof document !== 'undefined' && document.hidden) {
        return failEarly('tab_hidden');
      }

      // 2. Aplicar preset de resolucao antes do aquecimento
      applyResolutionPreset(game, config.resolutionPreset);
      await this.waitFrames(game, 2);
      if (this.interruptReason) return failEarly(this.interruptReason);

      const initialEnv = inspectEnvironment(game, config.resolutionPreset);
      usePerfLabStore.getState().setEnvironmentPreview(initialEnv);

      let baselineBuffer: PerfDimensions = { ...initialEnv.effectiveDrawingBuffer };
      let baselineViewport: PerfDimensions = { ...initialEnv.viewportCss };
      let checkResolutionDrift = false;

      const triggerInterrupt = (reason: PerfIncompleteReason) => {
        if (this.interruptReason) return;
        this.interruptReason = reason;
        this.notifyInterrupt();
      };

      const onVisibilityChange = () => {
        if (document.hidden) triggerInterrupt('tab_hidden');
      };
      const onResizeGuard = () => {
        if (!checkResolutionDrift) return;
        const curBuf = readEffectiveBufferDimensions(game);
        const curVp = { width: Math.round(window.innerWidth), height: Math.round(window.innerHeight) };
        if (
          Math.abs(curBuf.width - baselineBuffer.width) > 1 ||
          Math.abs(curBuf.height - baselineBuffer.height) > 1 ||
          Math.abs(curVp.width - baselineViewport.width) > 1 ||
          Math.abs(curVp.height - baselineViewport.height) > 1
        ) {
          triggerInterrupt('resolution_changed');
        }
      };
      const onContextLost = (ev: Event) => {
        ev.preventDefault();
        triggerInterrupt('context_lost');
      };

      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('resize', onResizeGuard);
      game.scale.on('resize', onResizeGuard);
      game.canvas.addEventListener('webglcontextlost', onContextLost);
      this.activeCleanupFns.push(() => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', onResizeGuard);
        game.scale.off('resize', onResizeGuard);
        game.canvas?.removeEventListener('webglcontextlost', onContextLost);
      });

      const mountScenario = async (scenario: ReturnType<typeof buildPerfScenario>) => {
        perfLabBridge.battle = scenario.battle;
        perfLabBridge.atmosphereEnabled = config.atmosphereEnabled;
        perfLabBridge.shadowsEnabled = config.shadowsEnabled;
        perfLabBridge.simOptions =
          config.mode === 'carga_grafica' ? { disableAI: true, disableCombat: true } : undefined;
        perfLabBridge.tickScriptedMarch =
          config.mode === 'carga_grafica' && scenario.marchAnchors
            ? (b) => tickScriptedGraphicMarch(b, scenario.marchAnchors!)
            : null;
        perfLabBridge.onBattleFinished = () => {
          if (this.collector.getPhase() === 'measuring') {
            triggerInterrupt('early_combat_end');
          }
        };

        await new Promise<void>((resolve) => {
          this.sceneCreatedResolver = resolve;
          game.scene.start('BattleScene');
          this.scheduleTimer(() => {
            if (this.sceneCreatedResolver === resolve) {
              this.sceneCreatedResolver = null;
              resolve();
            }
          }, 4000);
        });
      };

      // 3. Aquecimento descartavel (5 s em execucao real)
      usePerfLabStore.getState().setExecutionState({ phase: 'warmup' });
      this.collector.startWarmup();
      const warmupScenario = buildPerfScenario(config);
      await mountScenario(warmupScenario);
      if (this.interruptReason) return failEarly(this.interruptReason);

      const warmupStart = performance.now();
      let lastPublish = 0;

      await new Promise<void>((resolve) => {
        const finishWarmup = () => {
          game.events.off(Phaser.Core.Events.POST_RENDER, onWarmupPostRender);
          resolve();
        };
        this.interruptResolver = finishWarmup;
        const onWarmupPostRender = () => {
          if (this.interruptReason) {
            finishWarmup();
            return;
          }
          const now = performance.now();
          const elapsed = now - warmupStart;
          if (elapsed >= warmupMs) {
            finishWarmup();
            return;
          }
          if (now - lastPublish >= UI_PUBLISH_INTERVAL_MS) {
            lastPublish = now;
            usePerfLabStore.getState().setLiveTelemetry(
              this.collector.buildLiveTelemetry({
                displayPhase: 'warmup',
                label,
                repetition,
                totalRepetitions,
                seriesStepIndex,
                seriesTotalSteps,
                phaseElapsedMs: elapsed,
                phaseTargetMs: warmupMs,
                seriesRemainingMs: remainingAfterThisMs + measureMs + Math.max(0, warmupMs - elapsed),
                requestedFormations: warmupScenario.requestedFormations,
                requestedTroopMiniatures: warmupScenario.requestedTroopMiniatures,
                resolutionInfo: initialEnv,
              }),
            );
          }
        };
        game.events.on(Phaser.Core.Events.POST_RENDER, onWarmupPostRender);
        this.activeCleanupFns.push(() => {
          game.events.off(Phaser.Core.Events.POST_RENDER, onWarmupPostRender);
        });
      });

      this.interruptResolver = null;
      if (this.interruptReason) return failEarly(this.interruptReason);

      // 4. Recriar estado inicial inedito sem recarregar assets e estabilizar
      usePerfLabStore.getState().setExecutionState({ phase: 'stabilizing' });
      this.collector.startStabilizing();
      const measuredScenario = buildPerfScenario(config);
      await mountScenario(measuredScenario);
      if (this.interruptReason) return failEarly(this.interruptReason);

      perfLabBridge.onSceneStep = (simCpuMs, renderPrepCpuMs, counts) => {
        this.collector.recordSceneStep(simCpuMs, renderPrepCpuMs, counts);
      };

      await this.waitFrames(game, 2);
      if (this.interruptReason) return failEarly(this.interruptReason);

      // Re-capturar baseline exato do buffer imediatamente antes da medicao
      const measuredEnv = inspectEnvironment(game, config.resolutionPreset);
      baselineBuffer = { ...measuredEnv.effectiveDrawingBuffer };
      baselineViewport = { ...measuredEnv.viewportCss };
      checkResolutionDrift = true;
      usePerfLabStore.getState().setEnvironmentPreview(measuredEnv);

      // 5. Coleta cronometrada real (POST_RENDER com performance.now)
      usePerfLabStore.getState().setExecutionState({ phase: 'measuring' });
      this.collector.startStabilizing();
      lastPublish = 0;
      let measureStartTs: number | null = null;
      let actualDurationMs = 0;

      await new Promise<void>((resolve) => {
        const finishMeasure = () => {
          game.events.off(Phaser.Core.Events.POST_RENDER, onMeasurePostRender);
          resolve();
        };
        this.interruptResolver = finishMeasure;

        const onMeasurePostRender = () => {
          if (this.interruptReason) {
            finishMeasure();
            return;
          }
          const now = performance.now();
          this.collector.onPostRender(now);

          if (this.collector.getPhase() !== 'measuring') {
            return;
          }

          if (measureStartTs == null) {
            measureStartTs = now;
          }
          const elapsed = this.collector.getMeasuringElapsedMs(now);
          actualDurationMs = elapsed;

          if (isSeries && this.collector.isLowFpsThresholdBreached()) {
            triggerInterrupt('low_fps_abort');
            finishMeasure();
            return;
          }

          if (elapsed >= measureMs) {
            finishMeasure();
            return;
          }

          if (now - lastPublish >= UI_PUBLISH_INTERVAL_MS) {
            lastPublish = now;
            usePerfLabStore.getState().setLiveTelemetry(
              this.collector.buildLiveTelemetry({
                displayPhase: 'measuring',
                label,
                repetition,
                totalRepetitions,
                seriesStepIndex,
                seriesTotalSteps,
                phaseElapsedMs: elapsed,
                phaseTargetMs: measureMs,
                seriesRemainingMs: remainingAfterThisMs + Math.max(0, measureMs - elapsed),
                requestedFormations: measuredScenario.requestedFormations,
                requestedTroopMiniatures: measuredScenario.requestedTroopMiniatures,
                resolutionInfo: measuredEnv,
              }),
            );
          }
        };

        game.events.on(Phaser.Core.Events.POST_RENDER, onMeasurePostRender);
        this.activeCleanupFns.push(() => {
          game.events.off(Phaser.Core.Events.POST_RENDER, onMeasurePostRender);
        });
      });

      checkResolutionDrift = false;
      this.interruptResolver = null;
      perfLabBridge.onSceneStep = null;
      perfLabBridge.onBattleFinished = null;
      this.collector.stop();
      this.runActiveCleanups();

      // 6. Ordenacao de percentis e consolidacao estritamente fora do trecho medido
      const finalized = this.collector.finalize(
        actualDurationMs,
        measuredScenario.requestedFormations,
        measuredScenario.requestedTroopMiniatures,
        measuredScenario.visualScaleNote,
      );

      let targetLoadMatched = true;
      let targetLoadNote: string | null = null;
      if (config.mode === 'carga_grafica') {
        const minPrep = finalized.entityCounts.preparedTroopMiniatures.min;
        const maxPrep = finalized.entityCounts.preparedTroopMiniatures.max;
        if (
          finalized.metrics.sampleCount === 0 ||
          minPrep !== config.graphicsLoad ||
          maxPrep !== config.graphicsLoad
        ) {
          targetLoadMatched = false;
          targetLoadNote = `Carga solicitada de ${config.graphicsLoad.toLocaleString('pt-BR')} miniaturas não foi atingida em todos os quadros (mín: ${minPrep}, máx: ${maxPrep}). Execução excluída da classificação.`;
        }
      } else if (config.mode === 'carga_tatica') {
        const initPrep = finalized.entityCounts.preparedTroopMiniatures.initial;
        if (
          finalized.metrics.sampleCount > 0 &&
          initPrep !== measuredScenario.requestedTroopMiniatures
        ) {
          targetLoadMatched = false;
          targetLoadNote = `Carga tática inicial divergiu: solicitado ${measuredScenario.requestedTroopMiniatures}, preparado ${initPrep}.`;
        }
      }

      const endReason = this.interruptReason;
      const isComplete = endReason == null && finalized.metrics.sampleCount > 0;

      // Publica snapshot final no painel ao vivo
      usePerfLabStore.getState().setLiveTelemetry(
        this.collector.buildLiveTelemetry({
          displayPhase: isComplete ? 'completed' : endReason === 'cancelled' ? 'cancelled' : 'interrupted',
          label,
          repetition,
          totalRepetitions,
          seriesStepIndex,
          seriesTotalSteps,
          phaseElapsedMs: actualDurationMs,
          phaseTargetMs: measureMs,
          seriesRemainingMs: remainingAfterThisMs,
          requestedFormations: measuredScenario.requestedFormations,
          requestedTroopMiniatures: measuredScenario.requestedTroopMiniatures,
          resolutionInfo: measuredEnv,
        }),
      );

      return {
        id: `run_${this.runSeq++}_${Date.now()}`,
        label,
        source: 'session',
        seriesId,
        repetition,
        totalRepetitions,
        status: isComplete ? 'valid' : 'incomplete',
        incompleteReason: endReason,
        incompleteMessage: endReason ? INCOMPLETE_REASON_LABELS[endReason] : null,
        targetLoadMatched,
        targetLoadNote,
        config: { ...config },
        environment: measuredEnv,
        metrics: finalized.metrics,
        entityCounts: finalized.entityCounts,
        rawFrameIntervalsMs: finalized.rawFrameIntervalsMs,
      };
    } catch (err) {
      this.runActiveCleanups();
      return failEarly(
        'error',
        `Erro durante a coleta: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private waitForGameAndBoot(timeoutMs: number): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;
      const start = performance.now();
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        this.interruptListeners = this.interruptListeners.filter((fn) => fn !== onInterrupt);
        resolve(ok);
      };
      const onInterrupt = () => finish(false);
      this.interruptListeners.push(onInterrupt);
      const poll = () => {
        if (settled) return;
        if (!this.active || this.interruptReason) {
          finish(false);
          return;
        }
        const game = perfLabBridge.game;
        if (game && game.isBooted && game.registry.get('bootDone')) {
          finish(true);
          return;
        }
        if (performance.now() - start >= timeoutMs) {
          finish(false);
          return;
        }
        this.scheduleTimer(poll, 60);
      };
      poll();
    });
  }

  private waitFrames(game: Phaser.Game, frames: number): Promise<void> {
    return new Promise((resolve) => {
      if (this.interruptReason || !this.active) {
        resolve();
        return;
      }
      let settled = false;
      let left = Math.max(1, frames);
      const finish = () => {
        if (settled) return;
        settled = true;
        game.events.off(Phaser.Core.Events.POST_RENDER, handler);
        this.interruptListeners = this.interruptListeners.filter((fn) => fn !== finish);
        resolve();
      };
      const handler = () => {
        left -= 1;
        if (left <= 0 || this.interruptReason || !this.active) {
          finish();
        }
      };
      this.interruptListeners.push(finish);
      game.events.on(Phaser.Core.Events.POST_RENDER, handler);
      this.scheduleTimer(finish, 1500);
    });
  }

  private scheduleTimer(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.pendingTimers.push(id);
  }

  private clearPendingTimers(): void {
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers = [];
  }

  private runActiveCleanups(): void {
    const list = this.activeCleanupFns.splice(0, this.activeCleanupFns.length);
    for (const fn of list) {
      try {
        fn();
      } catch {
        // Ignore cleanup errors on teardown
      }
    }
  }
}

export const perfLabRunner = new PerfLabRunner();

export function goBackToMainMenuFromLab(): void {
  perfLabRunner.exitLab();
  useGameStore.getState().setScreen('menu');
}

import { useEffect } from 'react';
import {
  AquilaIcon,
  ClepsydraIcon,
  CollapseIcon,
  CompareIcon,
} from '@/components/icons/RomanIcons';
import { FrameTimeChart } from '@/components/performance/FrameTimeChart';
import { PerfComparisonPanel } from '@/components/performance/PerfComparisonPanel';
import { PerfResultsPanel } from '@/components/performance/PerfResultsPanel';
import {
  estimateTotalDurationMs,
  goBackToMainMenuFromLab,
  perfLabRunner,
} from '@/performance/perfLabRunner';
import { getCanasReferenceSummary } from '@/performance/scenarios';
import { usePerfLabStore } from '@/performance/perfLabStore';
import {
  GRAPHICS_LOAD_PRESETS,
  TACTICAL_LOAD_PRESETS,
  type PerfDurationMode,
  type PerfGraphicsLoad,
  type PerfResolutionPresetId,
  type PerfTacticalLoad,
  type PerfTestMode,
} from '@/performance/types';
import { ptBR } from '@/localization/pt-BR';
import type { BattleEnvironmentThemeId, FormationId } from '@/core/types';

const THEME_OPTIONS: BattleEnvironmentThemeId[] = [
  'apulia_plains',
  'tuscan_lakeshore',
  'tunisia_steppe',
  'nile_delta',
  'greek_highlands',
  'anatolia_valley',
  'macedon_foothills',
  'gallic_siege',
  'northern_forest',
];

const FORMATION_OPTIONS: Array<{ id: FormationId; label: string }> = [
  { id: 'linha', label: 'Linha' },
  { id: 'coluna', label: 'Coluna' },
  { id: 'cunha', label: 'Cunha' },
  { id: 'defensiva', label: 'Defensiva' },
  { id: 'testudo', label: 'Testudo' },
  { id: 'falange', label: 'Falange' },
  { id: 'orbis', label: 'Orbis' },
  { id: 'escaramuca', label: 'Escaramuça' },
  { id: 'flancos_reforcados', label: 'Flancos reforçados' },
  { id: 'reserva_estrategica', label: 'Reserva estratégica' },
];

const RESOLUTION_OPTIONS: PerfResolutionPresetId[] = [
  'native',
  '1920x1080',
  '2560x1440',
  '3440x1440',
];

function fmtNum(val: number | null | undefined, digits = 1, suffix = ''): string {
  if (val == null || !Number.isFinite(val)) return 'N/D';
  return `${val.toFixed(digits).replace('.', ',')}${suffix}`;
}

function fmtDuration(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m > 0) return `${m} min ${String(s).padStart(2, '0')} s`;
  return `${s} s`;
}

export function PerformanceLabScreen() {
  const config = usePerfLabStore((s) => s.config);
  const criteria = usePerfLabStore((s) => s.criteria);
  const activeTab = usePerfLabStore((s) => s.activeTab);
  const panelCollapsed = usePerfLabStore((s) => s.panelCollapsed);
  const phase = usePerfLabStore((s) => s.phase);
  const isRunning = usePerfLabStore((s) => s.isRunning);
  const isSeriesRunning = usePerfLabStore((s) => s.isSeriesRunning);
  const seriesStepIndex = usePerfLabStore((s) => s.seriesStepIndex);
  const seriesTotalSteps = usePerfLabStore((s) => s.seriesTotalSteps);
  const lastInterruptMessage = usePerfLabStore((s) => s.lastInterruptMessage);
  const seriesAbortedMessage = usePerfLabStore((s) => s.seriesAbortedMessage);
  const liveTelemetry = usePerfLabStore((s) => s.liveTelemetry);
  const environmentPreview = usePerfLabStore((s) => s.environmentPreview);
  const runs = usePerfLabStore((s) => s.runs);
  const importedRuns = usePerfLabStore((s) => s.importedRuns);
  const compareRunAId = usePerfLabStore((s) => s.compareRunAId);
  const compareRunBId = usePerfLabStore((s) => s.compareRunBId);

  const updateConfig = usePerfLabStore((s) => s.updateConfig);
  const updateCriteria = usePerfLabStore((s) => s.updateCriteria);
  const setActiveTab = usePerfLabStore((s) => s.setActiveTab);
  const togglePanelCollapsed = usePerfLabStore((s) => s.togglePanelCollapsed);
  const setCompareRuns = usePerfLabStore((s) => s.setCompareRuns);

  useEffect(() => {
    perfLabRunner.enterLab();
    return () => {
      perfLabRunner.exitLab();
    };
  }, []);

  const canasSummary = getCanasReferenceSummary();
  const allRuns = [...importedRuns, ...runs];
  const lastRun = runs[runs.length - 1] ?? null;

  const applyConfigChange = (patch: Parameters<typeof updateConfig>[0]) => {
    if (isRunning) return;
    updateConfig(patch);
    const next = usePerfLabStore.getState().config;
    perfLabRunner.updatePreview(next);
  };

  const singleEstMs = estimateTotalDurationMs(config, false);
  const seriesEstMs = estimateTotalDurationMs({ ...config, mode: 'carga_grafica' }, true);

  const progressPct =
    liveTelemetry && liveTelemetry.phaseTargetMs > 0
      ? Math.min(100, Math.round((liveTelemetry.phaseElapsedMs / liveTelemetry.phaseTargetMs) * 100))
      : 0;

  const phaseLabel = ptBR.perfLab.phases[phase];
  const statusBadgeColor =
    phase === 'measuring'
      ? 'border-gold-400 bg-imperial-900/90 text-gold-200'
      : phase === 'warmup' || phase === 'stabilizing' || phase === 'loading'
        ? 'border-bronze-400 bg-warroom-800/90 text-gold-300'
        : phase === 'completed'
          ? 'border-olive-400 bg-olive-900/80 text-ivory-100'
          : phase === 'cancelled' || phase === 'interrupted'
            ? 'border-imperial-500 bg-imperial-950/90 text-gold-200'
            : 'border-bronze-600 bg-warroom-900/90 text-marble-200';

  const handleRepeatLatest = () => {
    if (isRunning) return;
    perfLabRunner.startSingleRun(lastRun ? lastRun.config : config);
  };

  const handleJumpToCompare = () => {
    setActiveTab('results');
    if (panelCollapsed) togglePanelCollapsed();
    setTimeout(() => {
      document.getElementById('perf-comparison-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const isCanas = config.mode === 'canas_referencia';
  const envToDisplay =
    isRunning && liveTelemetry?.resolutionInfo ? liveTelemetry.resolutionInfo : environmentPreview;

  return (
    <div
      data-testid="perf-lab-screen"
      data-phase={phase}
      data-running={String(isRunning)}
      data-lab-ready={String(Boolean(environmentPreview))}
      data-runs-count={String(runs.length)}
      data-imported-count={String(importedRuns.length)}
      data-last-run-id={lastRun?.id ?? ''}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col"
    >
      {/* Barra superior compacta de comando */}
      <header
        data-testid="perf-top-bar"
        className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 surface-warroom border-b-2 border-gold-600/70"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full wax-seal flex items-center justify-center text-gold-300 shrink-0">
            <ClepsydraIcon size={16} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm md:text-base font-bold text-ivory-100 leading-tight truncate">
              {ptBR.perfLab.title}
            </h1>
            <p className="text-[11px] text-gold-300/90 leading-tight truncate">
              {ptBR.perfLab.subtitle}
              {config.automatedFastTiming ? ' • Temporização reduzida (teste automatizado)' : ''}
            </p>
          </div>
          <span
            data-testid="perf-phase-badge"
            className={`px-2 py-0.5 rounded-sm border text-[11px] font-display uppercase tracking-wider shrink-0 ${statusBadgeColor}`}
          >
            {phaseLabel}
          </span>
        </div>

        {/* Telemetria compacta + Progresso */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {liveTelemetry && (
            <>
              <div className="hidden sm:flex items-center gap-2 font-mono text-[11px]">
                <span className="text-marble-300">
                  FPS 1s:{' '}
                  <strong className="text-gold-300">
                    {fmtNum(liveTelemetry.rollingFps1s, 1)}
                  </strong>
                </span>
                <span className="text-marble-300">
                  Quadro:{' '}
                  <strong className="text-ivory-100">
                    {fmtNum(liveTelemetry.lastFrameMs, 1, ' ms')}
                  </strong>
                </span>
                {liveTelemetry.seriesTotalSteps > 0 && (
                  <span className="text-marble-300">
                    Etapa {liveTelemetry.seriesStepIndex}/{liveTelemetry.seriesTotalSteps}
                  </span>
                )}
              </div>

              {(phase === 'warmup' || phase === 'measuring' || phase === 'stabilizing') && (
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-warroom-950 border border-bronze-600 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-gold-500 transition-[width] duration-200"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-gold-300 whitespace-nowrap">
                    {progressPct}% • {fmtDuration(liveTelemetry.remainingMs)}
                  </span>
                </div>
              )}
            </>
          )}

          {isRunning && (
            <button
              type="button"
              data-testid="btn-perf-topbar-cancel"
              onClick={() => perfLabRunner.cancel()}
              className="btn-imperial px-2.5 py-1 rounded-sm text-[11px] font-bold uppercase"
            >
              Cancelar (Esc)
            </button>
          )}

          <button
            type="button"
            data-testid="btn-perf-toggle-panel"
            onClick={togglePanelCollapsed}
            className="btn-bronze px-2.5 py-1 rounded-sm text-[11px] font-semibold uppercase flex items-center gap-1.5"
          >
            <CollapseIcon collapsed={panelCollapsed} size={14} />
            <span className="hidden md:inline">
              {panelCollapsed ? ptBR.perfLab.actions.expandPanel : ptBR.perfLab.actions.collapsePanel}
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-perf-back-menu"
            onClick={goBackToMainMenuFromLab}
            className="btn-bronze px-2.5 py-1 rounded-sm text-[11px] font-semibold uppercase"
          >
            {ptBR.perfLab.actions.backToMenu}
          </button>
        </div>
      </header>

      {/* Banner de motivo de interrupcao */}
      {(lastInterruptMessage || seriesAbortedMessage) && !panelCollapsed && (
        <div
          data-testid="perf-interrupt-banner"
          className="pointer-events-auto mx-3 mt-2 max-w-[540px] rounded-sm border border-gold-500/80 bg-imperial-950/92 px-3 py-1.5 text-xs text-gold-200 shadow-lg"
        >
          {seriesAbortedMessage ?? lastInterruptMessage}
        </div>
      )}

      {/* Painel lateral retratil */}
      {!panelCollapsed && (
        <aside
          data-testid="perf-lab-panel"
          className="pointer-events-auto mt-2 ml-3 mb-3 w-[min(560px,calc(100vw-1.5rem))] flex-1 min-h-0 flex flex-col surface-warroom surface-bronze-frame rounded-sm shadow-2xl overflow-hidden"
        >
          {/* Barra principal de acoes */}
          <div className="p-2.5 border-b border-bronze-700/70 bg-warroom-950/80 flex flex-wrap gap-1.5">
            <button
              type="button"
              data-testid="btn-perf-start"
              disabled={isRunning}
              onClick={() => perfLabRunner.startSingleRun()}
              className="btn-imperial px-3 py-1.5 rounded-sm text-xs font-bold uppercase disabled:opacity-45"
            >
              {ptBR.perfLab.actions.start}
            </button>
            <button
              type="button"
              data-testid="btn-perf-series"
              disabled={isRunning}
              onClick={() => perfLabRunner.startStandardSeries()}
              className="btn-gold px-3 py-1.5 rounded-sm text-xs font-bold uppercase disabled:opacity-45"
            >
              {ptBR.perfLab.actions.runSeries}
            </button>
            <button
              type="button"
              data-testid="btn-perf-cancel"
              disabled={!isRunning}
              onClick={() => perfLabRunner.cancel()}
              className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase disabled:opacity-40"
            >
              {ptBR.perfLab.actions.cancel}
            </button>
            <button
              type="button"
              data-testid="btn-perf-repeat"
              disabled={isRunning}
              onClick={handleRepeatLatest}
              className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase disabled:opacity-40"
            >
              {ptBR.perfLab.actions.repeat}
            </button>
            <button
              type="button"
              data-testid="btn-perf-compare"
              onClick={handleJumpToCompare}
              className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase flex items-center gap-1"
            >
              <CompareIcon size={13} />
              {ptBR.perfLab.actions.compare}
            </button>
          </div>

          {/* Abas */}
          <div className="grid grid-cols-3 border-b border-bronze-700/80 bg-warroom-900/90 text-xs font-display uppercase tracking-wider">
            {(['config', 'live', 'results'] as const).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  data-testid={`tab-perf-${tab}`}
                  onClick={() => setActiveTab(tab)}
                  className={`py-2 px-2 border-b-2 transition-colors ${
                    active
                      ? 'border-gold-400 bg-warroom-800/90 text-gold-300 font-bold'
                      : 'border-transparent text-marble-300 hover:text-ivory-100 hover:bg-warroom-800/40'
                  }`}
                >
                  {ptBR.perfLab.tabs[tab]}
                  {tab === 'results' && allRuns.length > 0 ? ` (${allRuns.length})` : ''}
                </button>
              );
            })}
          </div>

          {/* Conteudo rolavel */}
          <div className="flex-1 min-h-0 overflow-y-auto roman-scroll p-3 space-y-3">
            {activeTab === 'config' && (
              <div data-testid="perf-tab-config" className="space-y-3">
                {isRunning && (
                  <div className="rounded-sm border border-gold-500/70 bg-imperial-950/75 px-2.5 py-1.5 text-xs text-gold-200">
                    Configurações bloqueadas durante a coleta para preservar a integridade da medição.
                  </div>
                )}

                {/* Selecao do Modo */}
                <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 space-y-2">
                  <p className="font-display text-[11px] uppercase tracking-wider text-gold-300">
                    Modo de Teste
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(['canas_referencia', 'carga_grafica', 'carga_tatica'] as PerfTestMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        data-testid={`btn-perf-mode-${m}`}
                        disabled={isRunning}
                        onClick={() => applyConfigChange({ mode: m })}
                        className={`px-2 py-2 rounded-sm border text-[11px] font-display uppercase leading-tight disabled:opacity-50 ${
                          config.mode === m
                            ? 'border-gold-400 bg-imperial-900/90 text-gold-200 font-bold'
                            : 'border-bronze-700 bg-warroom-950/70 text-marble-300 hover:text-ivory-100'
                        }`}
                      >
                        {ptBR.perfLab.modes[m]}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-marble-300 leading-snug">
                    {ptBR.perfLab.modeDescriptions[config.mode]}
                  </p>
                  {isCanas && (
                    <div className="rounded-sm border border-bronze-700/70 bg-warroom-950/80 px-2.5 py-1.5 text-[11px] text-gold-200 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>Formações: <strong>{canasSummary.formations}</strong></span>
                      <span>Combatentes: <strong>{canasSummary.simulatedSoldiers.toLocaleString('pt-BR')}</strong></span>
                      <span>Miniaturas de tropa: <strong>{canasSummary.troopMiniatures}</strong></span>
                      <span>Semente fixa: <strong>{canasSummary.seed}</strong></span>
                    </div>
                  )}
                </section>

                {/* Parametros da Carga e Duracao */}
                <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 grid grid-cols-2 gap-2.5 text-xs">
                  {config.mode === 'carga_grafica' && (
                    <label className="flex flex-col gap-1 col-span-2">
                      <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                        Carga gráfica (miniaturas no total)
                      </span>
                      <select
                        data-testid="select-perf-graphics-load"
                        disabled={isRunning}
                        value={config.graphicsLoad}
                        onChange={(e) =>
                          applyConfigChange({ graphicsLoad: Number(e.target.value) as PerfGraphicsLoad })
                        }
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                      >
                        {GRAPHICS_LOAD_PRESETS.map((n) => (
                          <option key={n} value={n}>
                            {n.toLocaleString('pt-BR')} miniaturas (16 formações, 8 por lado)
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {config.mode === 'carga_tatica' && (
                    <label className="flex flex-col gap-1 col-span-2">
                      <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                        Carga tática (formações no total)
                      </span>
                      <select
                        data-testid="select-perf-tactical-load"
                        disabled={isRunning}
                        value={config.tacticalLoad}
                        onChange={(e) =>
                          applyConfigChange({ tacticalLoad: Number(e.target.value) as PerfTacticalLoad })
                        }
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                      >
                        {TACTICAL_LOAD_PRESETS.map((n) => (
                          <option key={n} value={n}>
                            {n} formações (960 miniaturas distribuídas)
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="flex flex-col gap-1">
                    <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                      Duração por repetição
                    </span>
                    <select
                      data-testid="select-perf-duration"
                      disabled={isRunning}
                      value={config.durationMode}
                      onChange={(e) =>
                        applyConfigChange({ durationMode: e.target.value as PerfDurationMode })
                      }
                      className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                    >
                      <option value="standard_30s">{ptBR.perfLab.durations.standard_30s}</option>
                      <option value="quick_10s">{ptBR.perfLab.durations.quick_10s}</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                      Repetições (avulso)
                    </span>
                    <select
                      data-testid="select-perf-repetitions"
                      disabled={isRunning}
                      value={config.repetitions}
                      onChange={(e) => applyConfigChange({ repetitions: Number(e.target.value) })}
                      className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                    >
                      <option value={1}>1 repetição</option>
                      <option value={3}>3 repetições</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                      Resolução alvo
                    </span>
                    <select
                      data-testid="select-perf-resolution"
                      disabled={isRunning}
                      value={config.resolutionPreset}
                      onChange={(e) =>
                        applyConfigChange({ resolutionPreset: e.target.value as PerfResolutionPresetId })
                      }
                      className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                    >
                      {RESOLUTION_OPTIONS.map((res) => (
                        <option key={res} value={res}>
                          {ptBR.perfLab.resolutions[res]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                      Semente
                    </span>
                    <input
                      data-testid="input-perf-seed"
                      type="number"
                      disabled={isRunning || isCanas}
                      value={isCanas ? canasSummary.seed : config.seed}
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        if (Number.isFinite(n)) applyConfigChange({ seed: n });
                      }}
                      className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 font-mono disabled:opacity-50"
                    />
                  </label>

                  {!isCanas && (
                    <>
                      <label className="flex flex-col gap-1">
                        <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                          Cenário regional
                        </span>
                        <select
                          data-testid="select-perf-theme"
                          disabled={isRunning}
                          value={config.environmentTheme}
                          onChange={(e) =>
                            applyConfigChange({
                              environmentTheme: e.target.value as BattleEnvironmentThemeId,
                            })
                          }
                          className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                        >
                          {THEME_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {ptBR.battle.environments[t]}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-display text-[10.5px] uppercase tracking-wider text-gold-300">
                          Formação inicial
                        </span>
                        <select
                          data-testid="select-perf-formation"
                          disabled={isRunning}
                          value={config.formation}
                          onChange={(e) =>
                            applyConfigChange({ formation: e.target.value as FormationId })
                          }
                          className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-ivory-100 disabled:opacity-50"
                        >
                          {FORMATION_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}

                  <label className="flex items-center gap-2 text-marble-200 cursor-pointer pt-1">
                    <input
                      data-testid="toggle-perf-atmosphere"
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.atmosphereEnabled}
                      onChange={(e) => applyConfigChange({ atmosphereEnabled: e.target.checked })}
                      className="accent-gold-500"
                    />
                    Atmosfera (só sessão)
                  </label>

                  <label className="flex items-center gap-2 text-marble-200 cursor-pointer pt-1">
                    <input
                      data-testid="toggle-perf-shadows"
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.shadowsEnabled}
                      onChange={(e) => applyConfigChange({ shadowsEnabled: e.target.checked })}
                      className="accent-gold-500"
                    />
                    Sombras (só sessão)
                  </label>

                  <div className="col-span-2 rounded-sm border border-bronze-800 bg-warroom-950/75 px-2.5 py-1.5 text-[11px] text-marble-300 flex flex-wrap justify-between gap-2">
                    <span>
                      Duração prevista (avulso): <strong className="text-gold-300">{fmtDuration(singleEstMs)}</strong>
                    </span>
                    <span>
                      Série gráfica (5 cargas × 3 rep.): <strong className="text-gold-300">{fmtDuration(seriesEstMs)}</strong>
                    </span>
                  </div>
                </section>

                {/* Critérios ajustáveis da série gráfica */}
                <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 space-y-2 text-[11px]">
                  <p className="font-display uppercase tracking-wider text-gold-300">
                    Critérios de Classificação (Ajustáveis)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-0.5 text-marble-300">
                      <span>60 FPS — FPS médio mín.</span>
                      <input
                        type="number"
                        disabled={isRunning}
                        value={criteria.fps60.minAvgFps}
                        onChange={(e) => updateCriteria({ fps60MinAvg: Number(e.target.value) })}
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1 font-mono text-ivory-100 disabled:opacity-50"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-marble-300">
                      <span>60 FPS — p95 máx. (ms)</span>
                      <input
                        type="number"
                        disabled={isRunning}
                        value={criteria.fps60.maxP95Ms}
                        onChange={(e) => updateCriteria({ fps60MaxP95: Number(e.target.value) })}
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1 font-mono text-ivory-100 disabled:opacity-50"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-marble-300">
                      <span>30 FPS — FPS médio mín.</span>
                      <input
                        type="number"
                        disabled={isRunning}
                        value={criteria.fps30.minAvgFps}
                        onChange={(e) => updateCriteria({ fps30MinAvg: Number(e.target.value) })}
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1 font-mono text-ivory-100 disabled:opacity-50"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-marble-300">
                      <span>30 FPS — p95 máx. (ms)</span>
                      <input
                        type="number"
                        disabled={isRunning}
                        value={criteria.fps30.maxP95Ms}
                        onChange={(e) => updateCriteria({ fps30MaxP95: Number(e.target.value) })}
                        className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1 font-mono text-ivory-100 disabled:opacity-50"
                      />
                    </label>
                  </div>
                </section>

                {/* Diagnostico de Ambiente e Buffer Efetivo */}
                {envToDisplay && (
                  <section
                    data-testid="perf-environment-card"
                    className="rounded-sm border border-bronze-700/80 bg-warroom-950/90 p-2.5 space-y-1.5 text-[11px]"
                  >
                    <p className="font-display uppercase tracking-wider text-gold-300">
                      Ambiente e Buffer Efetivo
                    </p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-marble-200">
                      <span>Viewport CSS: {envToDisplay.viewportCss.width}×{envToDisplay.viewportCss.height}</span>
                      <span>DPR: {envToDisplay.dpr.toFixed(2)}</span>
                      <span className="col-span-2 text-gold-300">
                        Buffer real: {envToDisplay.effectiveDrawingBuffer.width}×{envToDisplay.effectiveDrawingBuffer.height}
                        {' '}(CSS canvas: {envToDisplay.canvasDisplayCss.width}×{envToDisplay.canvasDisplayCss.height})
                      </span>
                      <span>Renderizador: {envToDisplay.rendererType}</span>
                      <span>Build: {envToDisplay.buildMode} ({envToDisplay.gitRevision ?? 'N/D'})</span>
                      <span className="col-span-2 truncate text-marble-300" title={envToDisplay.webglRenderer ?? ''}>
                        GPU/Driver: {envToDisplay.webglRenderer ?? 'N/D'}
                      </span>
                    </div>
                    {envToDisplay.resolutionMismatchNote && (
                      <div className="rounded-sm border border-gold-600/70 bg-imperial-950/60 px-2 py-1 text-gold-200">
                        {envToDisplay.resolutionMismatchNote}
                      </div>
                    )}
                    {envToDisplay.softwareRenderingDetected && (
                      <div className="rounded-sm border border-gold-500/80 bg-imperial-950/75 px-2 py-1 text-gold-200">
                        {ptBR.perfLab.notes.softwareWarning}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {activeTab === 'live' && (
              <div data-testid="perf-tab-live" className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2">
                    <p className="font-display text-[10px] uppercase text-marble-400">FPS (1 s)</p>
                    <p className="font-mono text-lg font-bold text-gold-300">
                      {fmtNum(liveTelemetry?.rollingFps1s, 1)}
                    </p>
                  </div>
                  <div className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2">
                    <p className="font-display text-[10px] uppercase text-marble-400">FPS médio</p>
                    <p className="font-mono text-lg font-bold text-ivory-100">
                      {fmtNum(liveTelemetry?.avgFpsSoFar ?? lastRun?.metrics.avgFps, 1)}
                    </p>
                  </div>
                  <div className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2">
                    <p className="font-display text-[10px] uppercase text-marble-400">1% low</p>
                    <p className="font-mono text-lg font-bold text-gold-300">
                      {fmtNum(lastRun?.metrics.onePercentLowFps, 1)}
                    </p>
                  </div>
                  <div className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2">
                    <p className="font-display text-[10px] uppercase text-marble-400">Amostras</p>
                    <p className="font-mono text-lg font-bold text-ivory-100">
                      {(liveTelemetry?.sampleCount ?? lastRun?.metrics.sampleCount ?? 0).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>

                {/* Detalhes de execucao e percentis da ultima coleta */}
                <div className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex flex-wrap justify-between gap-2 text-marble-200">
                    <span>
                      Fase: <strong className="text-gold-300">{phaseLabel}</strong>
                      {isSeriesRunning ? ` (Série ${seriesStepIndex}/${seriesTotalSteps})` : ''}
                    </span>
                    <span>
                      Restante:{' '}
                      <strong className="font-mono text-ivory-100">
                        {liveTelemetry ? fmtDuration(liveTelemetry.remainingMs) : 'N/D'}
                      </strong>
                    </span>
                  </div>
                  {lastRun && (
                    <div className="grid grid-cols-3 gap-1.5 font-mono pt-1 border-t border-bronze-800/70">
                      <span>p50: {fmtNum(lastRun.metrics.frameTimeP50Ms, 2, ' ms')}</span>
                      <span>p95: {fmtNum(lastRun.metrics.frameTimeP95Ms, 2, ' ms')}</span>
                      <span>p99: {fmtNum(lastRun.metrics.frameTimeP99Ms, 2, ' ms')}</span>
                      <span>&gt;16,67: {fmtNum(lastRun.metrics.pctAbove16_67ms, 1, '%')}</span>
                      <span>&gt;33,33: {fmtNum(lastRun.metrics.pctAbove33_33ms, 1, '%')}</span>
                      <span>&gt;50 ms: {lastRun.metrics.countAbove50ms}</span>
                    </div>
                  )}
                </div>

                <FrameTimeChart intervalsMs={liveTelemetry?.recentIntervalsMs ?? lastRun?.rawFrameIntervalsMs.slice(-180) ?? []} />

                {/* Decomposicao de CPU (nao atribuir GPU) */}
                <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 space-y-1.5 text-[11px]">
                  <p className="font-display uppercase tracking-wider text-gold-300">
                    Tempo de CPU Medido (NÃO é tempo de GPU)
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-ivory-100">
                    <div className="bg-warroom-950/75 border border-bronze-800 rounded-sm p-2">
                      <span className="block text-[10px] font-serif text-marble-400">Simulação (subpassos)</span>
                      <span>{fmtNum(liveTelemetry?.lastSimCpuMs ?? lastRun?.metrics.simCpu.avgMs, 3, ' ms')}</span>
                    </div>
                    <div className="bg-warroom-950/75 border border-bronze-800 rounded-sm p-2">
                      <span className="block text-[10px] font-serif text-marble-400">Prep. renderBattleFrame</span>
                      <span>{fmtNum(liveTelemetry?.lastRenderPrepCpuMs ?? lastRun?.metrics.renderPrepCpu.avgMs, 3, ' ms')}</span>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-marble-400 leading-snug">
                    {ptBR.perfLab.notes.cpuNotGpu}
                  </p>
                  <div className="pt-1 border-t border-bronze-800/70 flex items-center justify-between text-[11px]">
                    <span className="text-marble-300">Heap JavaScript:</span>
                    <span className="font-mono text-gold-300">
                      {liveTelemetry?.jsHeapMb != null
                        ? `${fmtNum(liveTelemetry.jsHeapMb, 1, ' MB')}${liveTelemetry.jsHeapLimitMb != null ? ` / ${fmtNum(liveTelemetry.jsHeapLimitMb, 0, ' MB')}` : ''}`
                        : lastRun?.metrics.jsHeap != null
                          ? `Pico ${fmtNum(lastRun.metrics.jsHeap.peakMb, 1, ' MB')}`
                          : 'N/D'}
                    </span>
                  </div>
                  <p className="text-[10px] text-marble-400">{ptBR.perfLab.notes.jsHeap}</p>
                </section>

                {/* Contagem separada de entidades e sprites */}
                <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-2.5 space-y-1.5 text-[11px]">
                  <p className="font-display uppercase tracking-wider text-gold-300">
                    Contagem Separada (sem usar tamanho do pool)
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-marble-200">
                    <span>Soldados sim.: {Math.round(liveTelemetry?.counts.simulatedSoldiers ?? lastRun?.entityCounts.simulatedSoldiers.final ?? 0).toLocaleString('pt-BR')}</span>
                    <span>Formações ativas: {liveTelemetry?.counts.activeFormations ?? lastRun?.entityCounts.activeFormations.final ?? 0}</span>
                    <span>Min. solicitadas: {(liveTelemetry?.requestedTroopMiniatures ?? lastRun?.entityCounts.requestedTroopMiniatures ?? 0).toLocaleString('pt-BR')}</span>
                    <span className="text-gold-300">Min. preparadas: {(liveTelemetry?.counts.preparedTroopMiniatures ?? lastRun?.entityCounts.preparedTroopMiniatures.final ?? 0).toLocaleString('pt-BR')}</span>
                    <span>Em câmera: {(liveTelemetry?.counts.inCameraTroopMiniatures ?? lastRun?.entityCounts.inCameraTroopMiniatures.final ?? 0).toLocaleString('pt-BR')}</span>
                    <span>Oficiais: {liveTelemetry?.counts.officersDrawn ?? lastRun?.entityCounts.officersDrawn.final ?? 0}</span>
                    <span>Estandartes: {liveTelemetry?.counts.bannersDrawn ?? lastRun?.entityCounts.bannersDrawn.final ?? 0}</span>
                    <span>Projéteis / VFX: {liveTelemetry?.counts.projectilesDrawn ?? 0} / {liveTelemetry?.counts.vfxActive ?? 0}</span>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'results' && (
              <div className="space-y-3">
                <PerfResultsPanel />
                <PerfComparisonPanel
                  allRuns={allRuns}
                  runAId={compareRunAId}
                  runBId={compareRunBId}
                  onSelectRunA={(id) => setCompareRuns(id, compareRunBId)}
                  onSelectRunB={(id) => setCompareRuns(compareRunAId, id)}
                />
              </div>
            )}
          </div>

          <footer className="px-3 py-1.5 border-t border-bronze-800/80 bg-warroom-950/90 flex items-center justify-between text-[10px] text-marble-400">
            <span className="flex items-center gap-1.5">
              <AquilaIcon size={12} className="text-gold-500" />
              Dados 100% locais • Saves e recordes preservados
            </span>
            <span>Atalho: Esc interrompe coleta</span>
          </footer>
        </aside>
      )}
    </div>
  );
}

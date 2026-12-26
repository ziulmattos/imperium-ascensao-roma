import { useRef } from 'react';
import {
  buildExportPayload,
  exportReportToJson,
  exportRunsToCsv,
  parseAndValidateReportJson,
  triggerTextDownload,
} from '@/performance/exportImport';
import { computeLoadMedians, classifyGraphicsSeries } from '@/performance/stats';
import { perfLabRunner } from '@/performance/perfLabRunner';
import { usePerfLabStore } from '@/performance/perfLabStore';
import { DownloadIcon, UploadIcon } from '@/components/icons/RomanIcons';
import { ptBR } from '@/localization/pt-BR';
import type { PerfRunResult } from '@/performance/types';

function fmt(val: number | null | undefined, digits = 1, suffix = ''): string {
  if (val == null || !Number.isFinite(val)) return 'N/D';
  return `${val.toFixed(digits).replace('.', ',')}${suffix}`;
}

export function PerfResultsPanel() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const runs = usePerfLabStore((s) => s.runs);
  const importedRuns = usePerfLabStore((s) => s.importedRuns);
  const criteria = usePerfLabStore((s) => s.criteria);
  const seriesAbortedReason = usePerfLabStore((s) => s.seriesAbortedReason);
  const seriesAbortedMessage = usePerfLabStore((s) => s.seriesAbortedMessage);
  const importStatusMessage = usePerfLabStore((s) => s.importStatusMessage);
  const isRunning = usePerfLabStore((s) => s.isRunning);
  const addImportedRuns = usePerfLabStore((s) => s.addImportedRuns);
  const clearImportedRuns = usePerfLabStore((s) => s.clearImportedRuns);
  const clearSessionRuns = usePerfLabStore((s) => s.clearSessionRuns);
  const setImportStatusMessage = usePerfLabStore((s) => s.setImportStatusMessage);
  const setCompareRuns = usePerfLabStore((s) => s.setCompareRuns);

  const allRuns = [...importedRuns, ...runs];
  const medians = computeLoadMedians(runs);
  const classification = classifyGraphicsSeries(runs, criteria, { seriesAbortedReason });

  const hasSoftwareRenderer = runs.some((r) => r.environment.softwareRenderingDetected === true);

  const handleExportCsv = () => {
    if (allRuns.length === 0) return;
    const csv = exportRunsToCsv(allRuns);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerTextDownload(`imperium-perf-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    if (allRuns.length === 0) return;
    const payload = buildExportPayload({
      runs: allRuns,
      criteria,
      seriesClassification: classification,
    });
    const json = exportReportToJson(payload);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerTextDownload(`imperium-perf-${stamp}.json`, json, 'application/json;charset=utf-8');
  };

  const handleImportChange = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseAndValidateReportJson(text);
      if (!res.ok) {
        setImportStatusMessage({ kind: 'error', text: res.error });
        return;
      }
      addImportedRuns(res.payload.runs);
      setImportStatusMessage({
        kind: 'success',
        text: `${res.payload.runs.length} execução(ões) importada(s) como referência (${file.name}).`,
      });
    } catch {
      setImportStatusMessage({
        kind: 'error',
        text: 'Não foi possível ler o arquivo selecionado.',
      });
    }
  };

  const handleRepeatRow = (run: PerfRunResult) => {
    if (isRunning) return;
    perfLabRunner.startSingleRun(run.config);
  };

  const verdictColor = (status: string) => {
    if (status === 'at_least_max' || status === 'approved') return 'text-olive-400 border-olive-500/60 bg-olive-900/35';
    if (status === 'none_approved') return 'text-imperial-500 border-imperial-600/70 bg-imperial-950/60';
    return 'text-gold-300 border-gold-600/60 bg-warroom-950/75';
  };

  return (
    <div data-testid="perf-tab-results" className="space-y-3">
      {/* Exportação e importação */}
      <div className="flex flex-wrap items-center gap-2 rounded-sm border border-bronze-700/70 bg-warroom-900/80 p-2.5">
        <button
          type="button"
          data-testid="btn-perf-export-json"
          disabled={allRuns.length === 0}
          onClick={handleExportJson}
          className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase flex items-center gap-1.5 disabled:opacity-45"
        >
          <DownloadIcon size={14} />
          {ptBR.perfLab.actions.exportJson}
        </button>
        <button
          type="button"
          data-testid="btn-perf-export-csv"
          disabled={allRuns.length === 0}
          onClick={handleExportCsv}
          className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase flex items-center gap-1.5 disabled:opacity-45"
        >
          <DownloadIcon size={14} />
          {ptBR.perfLab.actions.exportCsv}
        </button>
        <button
          type="button"
          data-testid="btn-perf-import-json"
          onClick={() => fileInputRef.current?.click()}
          className="btn-bronze px-2.5 py-1.5 rounded-sm text-xs font-semibold uppercase flex items-center gap-1.5"
        >
          <UploadIcon size={14} />
          {ptBR.perfLab.actions.importJson}
        </button>
        <input
          ref={fileInputRef}
          data-testid="input-perf-import-json"
          type="file"
          accept=".json,application/json"
          onChange={(e) => void handleImportChange(e)}
          className="hidden"
        />
        {runs.length > 0 && (
          <button
            type="button"
            disabled={isRunning}
            onClick={clearSessionRuns}
            className="ml-auto text-[11px] text-marble-400 hover:text-ivory-100 underline disabled:opacity-40"
          >
            Limpar sessão
          </button>
        )}
        {importedRuns.length > 0 && (
          <button
            type="button"
            onClick={clearImportedRuns}
            className="text-[11px] text-gold-400 hover:text-gold-300 underline"
          >
            Limpar importadas ({importedRuns.length})
          </button>
        )}
      </div>

      {importStatusMessage && (
        <div
          data-testid="perf-import-status"
          className={`rounded-sm border px-2.5 py-1.5 text-xs ${
            importStatusMessage.kind === 'success'
              ? 'border-olive-500/70 bg-olive-900/40 text-ivory-100'
              : 'border-imperial-600/80 bg-imperial-950/80 text-ivory-100'
          }`}
        >
          {importStatusMessage.text}
        </div>
      )}

      {hasSoftwareRenderer && (
        <div className="rounded-sm border border-gold-500/80 bg-imperial-950/70 px-2.5 py-2 text-[11px] text-gold-200 leading-snug">
          {ptBR.perfLab.notes.softwareWarning}
        </div>
      )}

      {/* Classificacao da serie grafica */}
      <section
        data-testid="perf-series-classification"
        className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-bronze-700/60 pb-1.5">
          <h3 className="font-display text-xs uppercase tracking-[0.14em] text-gold-300">
            Classificação da Série Gráfica
          </h3>
          <span className="text-[10px] text-marble-400">
            Critérios: 60 FPS (&ge;{criteria.fps60.minAvgFps} FPS, p95 &le;{criteria.fps60.maxP95Ms} ms) • 30 FPS (&ge;{criteria.fps30.minAvgFps} FPS, p95 &le;{criteria.fps30.maxP95Ms} ms)
          </span>
        </div>

        {classification.configSummary && (
          <p className="text-[11px] text-marble-300">
            Configuração avaliada: <span className="text-ivory-100">{classification.configSummary}</span>
          </p>
        )}

        {(seriesAbortedMessage || classification.abortedNote) && (
          <div className="rounded-sm border border-gold-600/70 bg-imperial-950/60 px-2.5 py-1.5 text-[11px] text-gold-200">
            {seriesAbortedMessage ?? classification.abortedNote}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2">
          <div className={`rounded-sm border px-2.5 py-2 ${verdictColor(classification.fps60.status)}`}>
            <p className="font-display text-[10px] uppercase tracking-wider opacity-85">Meta 60 FPS</p>
            <p className="text-xs font-semibold text-ivory-100 mt-0.5">{classification.fps60.message}</p>
          </div>
          <div className={`rounded-sm border px-2.5 py-2 ${verdictColor(classification.fps30.status)}`}>
            <p className="font-display text-[10px] uppercase tracking-wider opacity-85">Meta 30 FPS</p>
            <p className="text-xs font-semibold text-ivory-100 mt-0.5">{classification.fps30.message}</p>
          </div>
        </div>

        <p className="text-[10.5px] text-marble-400 italic leading-snug">
          {classification.caveat}
        </p>
      </section>

      {/* Medianas por carga (somente validas) */}
      {medians.length > 0 && (
        <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-3 space-y-2">
          <h3 className="font-display text-xs uppercase tracking-[0.14em] text-gold-300 border-b border-bronze-700/60 pb-1.5">
            Medianas por Carga (somente válidas)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-bronze-700/80 text-gold-300 font-display uppercase">
                  <th className="text-left py-1 pr-2">Carga</th>
                  <th className="text-right py-1 px-1">Válidas</th>
                  <th className="text-right py-1 px-1">FPS méd.</th>
                  <th className="text-right py-1 px-1">p95</th>
                  <th className="text-right py-1 px-1">Sim</th>
                  <th className="text-right py-1 pl-1">Prep.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bronze-800/60 font-mono">
                {medians.map((m) => (
                  <tr key={m.key}>
                    <td className="py-1 pr-2 font-serif text-ivory-100">{m.loadLabel}</td>
                    <td className="py-1 px-1 text-right text-marble-300">
                      {m.validCount}
                      {m.incompleteCount > 0 ? ` (+${m.incompleteCount} inc.)` : ''}
                    </td>
                    <td className="py-1 px-1 text-right text-gold-300">{fmt(m.medianAvgFps, 1)}</td>
                    <td className="py-1 px-1 text-right text-marble-200">{fmt(m.medianP95Ms, 2, ' ms')}</td>
                    <td className="py-1 px-1 text-right text-marble-300">{fmt(m.medianSimCpuMs, 2, ' ms')}</td>
                    <td className="py-1 pl-1 text-right text-marble-300">{fmt(m.medianRenderPrepCpuMs, 2, ' ms')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tabela completa de execuções */}
      <section className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-3 space-y-2">
        <h3 className="font-display text-xs uppercase tracking-[0.14em] text-gold-300 border-b border-bronze-700/60 pb-1.5">
          Execuções Registradas ({allRuns.length})
        </h3>
        {allRuns.length === 0 ? (
          <p className="text-xs text-marble-300">
            Nenhuma execução registrada ainda. Configure um teste e clique em Iniciar ou Executar série.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-60 overflow-y-auto roman-scroll">
            <table data-testid="perf-runs-table" className="w-full text-[10.5px] border-collapse">
              <thead className="sticky top-0 bg-warroom-950">
                <tr className="border-b border-bronze-700/80 text-gold-300 font-display uppercase">
                  <th className="text-left py-1.5 pr-1.5">Execução</th>
                  <th className="text-left py-1.5 px-1">Status</th>
                  <th className="text-right py-1.5 px-1">FPS</th>
                  <th className="text-right py-1.5 px-1">p95</th>
                  <th className="text-right py-1.5 px-1">Min.</th>
                  <th className="text-right py-1.5 px-1">Res.</th>
                  <th className="text-right py-1.5 pl-1">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bronze-800/60">
                {allRuns.map((r) => (
                  <tr key={r.id} className="hover:bg-warroom-800/45 align-top">
                    <td className="py-1.5 pr-1.5 text-ivory-100">
                      <div className="font-semibold leading-tight">
                        {r.source === 'imported' ? '[Ref.] ' : ''}
                        {r.label}
                      </div>
                      <div className="text-[9.5px] text-marble-400">
                        {r.config.environmentTheme} • {r.config.formation}
                        {r.config.automatedFastTiming ? ' • teste rápido auto' : ''}
                      </div>
                      {!r.targetLoadMatched && r.targetLoadNote && (
                        <div className="text-[9.5px] text-imperial-500 mt-0.5">{r.targetLoadNote}</div>
                      )}
                      {r.incompleteMessage && (
                        <div className="text-[9.5px] text-gold-300 mt-0.5">{r.incompleteMessage}</div>
                      )}
                    </td>
                    <td className="py-1.5 px-1 whitespace-nowrap">
                      <span
                        className={`inline-block px-1 py-0.5 rounded-sm text-[9px] font-display uppercase ${
                          r.status === 'valid' && r.targetLoadMatched
                            ? 'bg-olive-900/70 text-ivory-100 border border-olive-500/60'
                            : 'bg-imperial-950/80 text-gold-200 border border-gold-600/60'
                        }`}
                      >
                        {r.status === 'valid'
                          ? r.targetLoadMatched
                            ? 'Válida'
                            : 'Diverg.'
                          : 'Incomp.'}
                      </span>
                    </td>
                    <td className="py-1.5 px-1 text-right font-mono text-gold-300 whitespace-nowrap">
                      {fmt(r.metrics.avgFps, 1)}
                    </td>
                    <td className="py-1.5 px-1 text-right font-mono text-marble-200 whitespace-nowrap">
                      {fmt(r.metrics.frameTimeP95Ms, 0, ' ms')}
                    </td>
                    <td className="py-1.5 px-1 text-right font-mono text-marble-300 whitespace-nowrap">
                      {Math.round(r.entityCounts.preparedTroopMiniatures.avg).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-1.5 px-1 text-right font-mono text-marble-300 whitespace-nowrap text-[9.5px]">
                      {r.environment.effectiveDrawingBuffer.width}×{r.environment.effectiveDrawingBuffer.height}
                    </td>
                    <td className="py-1.5 pl-1 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          disabled={isRunning}
                          title="Repetir esta configuração"
                          onClick={() => handleRepeatRow(r)}
                          className="px-1.5 py-0.5 rounded-sm border border-bronze-600 bg-warroom-950 text-[9px] text-gold-300 hover:bg-warroom-800 disabled:opacity-40"
                        >
                          Rep.
                        </button>
                        <button
                          type="button"
                          title="Selecionar como Execução B na comparação"
                          onClick={() => setCompareRuns(runs[0]?.id ?? importedRuns[0]?.id ?? null, r.id)}
                          className="px-1.5 py-0.5 rounded-sm border border-bronze-600 bg-warroom-950 text-[9px] text-marble-200 hover:bg-warroom-800"
                        >
                          B
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

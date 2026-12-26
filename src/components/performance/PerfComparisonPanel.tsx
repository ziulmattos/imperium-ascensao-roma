import { compareRuns, evaluateRunEligibility, formatEffectiveResolution } from '@/performance/stats';
import type { PerfComparisonDelta, PerfRunResult } from '@/performance/types';

interface PerfComparisonPanelProps {
  allRuns: readonly PerfRunResult[];
  runAId: string | null;
  runBId: string | null;
  onSelectRunA: (id: string | null) => void;
  onSelectRunB: (id: string | null) => void;
}

function fmtVal(val: number | null | undefined, digits = 1, suffix = ''): string {
  if (val == null || !Number.isFinite(val)) return 'N/D';
  return `${val.toFixed(digits).replace('.', ',')}${suffix}`;
}

function fmtDelta(
  delta: PerfComparisonDelta,
  digits = 1,
  suffix = '',
  higherIsBetter = true,
): { text: string; colorClass: string } {
  if (delta.abs == null || !Number.isFinite(delta.abs)) {
    return { text: 'N/D', colorClass: 'text-marble-400' };
  }
  const sign = delta.abs > 0 ? '+' : '';
  const pct =
    delta.pct != null && Number.isFinite(delta.pct)
      ? ` (${sign}${delta.pct.toFixed(1).replace('.', ',')}%)`
      : '';
  const text = `${sign}${delta.abs.toFixed(digits).replace('.', ',')}${suffix}${pct}`;
  const isNeutral = Math.abs(delta.abs) < 0.05;
  if (isNeutral) return { text, colorClass: 'text-marble-300' };
  const improved = higherIsBetter ? delta.abs > 0 : delta.abs < 0;
  return { text, colorClass: improved ? 'text-olive-400' : 'text-imperial-500' };
}

function runOptionLabel(run: PerfRunResult): string {
  const elig = evaluateRunEligibility(run);
  const src = run.source === 'imported' ? '[Ref.] ' : '';
  const status =
    run.status !== 'valid'
      ? 'Incompleta'
      : elig.resolutionMismatch
        ? 'Excl. res.'
        : run.targetLoadMatched !== true
          ? 'Diverg. carga'
          : !elig.metadataSufficient
            ? 'Metadados incomp.'
            : run.config.automatedFastTiming
              ? 'Acelerada'
              : 'Válida';
  const buf = formatEffectiveResolution(run);
  const fps = run.metrics.avgFps != null ? `${run.metrics.avgFps.toFixed(1).replace('.', ',')} FPS` : 'N/D';
  return `${src}${run.label} • ${buf} • ${fps} (${status})`;
}

export function PerfComparisonPanel({
  allRuns,
  runAId,
  runBId,
  onSelectRunA,
  onSelectRunB,
}: PerfComparisonPanelProps) {
  const runA = allRuns.find((r) => r.id === runAId) ?? null;
  const runB = allRuns.find((r) => r.id === runBId) ?? null;
  const comparison = runA && runB ? compareRuns(runA, runB) : null;

  return (
    <section
      id="perf-comparison-section"
      data-testid="perf-comparison-panel"
      className="rounded-sm border border-bronze-700/80 bg-warroom-900/90 p-3 space-y-3"
    >
      <div className="flex items-center justify-between border-b border-bronze-700/60 pb-2">
        <h3 className="font-display text-xs uppercase tracking-[0.14em] text-gold-300">
          Comparação Lado a Lado
        </h3>
        <span className="text-[11px] text-marble-400">
          Diferença = Execução B − Execução A
        </span>
      </div>

      {allRuns.length < 2 ? (
        <p className="text-xs text-marble-300 leading-relaxed">
          Execute ao menos duas medições (ou importe um JSON de referência) para comparar FPS médio, percentil p95 e custos de CPU.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2">
            <label className="text-[11px] text-marble-300 flex flex-col gap-1">
              <span className="uppercase tracking-wider text-gold-400">Execução A (Referência)</span>
              <select
                data-testid="select-compare-a"
                value={runAId ?? ''}
                onChange={(e) => onSelectRunA(e.target.value || null)}
                className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-xs text-ivory-100"
              >
                <option value="">Selecione...</option>
                {allRuns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {runOptionLabel(r)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] text-marble-300 flex flex-col gap-1">
              <span className="uppercase tracking-wider text-gold-400">Execução B (Comparada)</span>
              <select
                data-testid="select-compare-b"
                value={runBId ?? ''}
                onChange={(e) => onSelectRunB(e.target.value || null)}
                className="bg-warroom-950 border border-bronze-600 rounded-sm px-2 py-1.5 text-xs text-ivory-100"
              >
                <option value="">Selecione...</option>
                {allRuns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {runOptionLabel(r)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {comparison && (
            <>
              {comparison.warnings.length > 0 && (
                <div
                  data-testid="perf-comparison-warnings"
                  className="rounded-sm border border-gold-600/80 bg-imperial-950/75 p-2.5 space-y-1"
                >
                  <p className="font-display text-[11px] uppercase tracking-wider text-gold-300">
                    Alertas de Diferença nas Condições ({comparison.warnings.length})
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-marble-200">
                    {comparison.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-bronze-700/80 text-gold-300 font-display uppercase">
                      <th className="text-left py-1.5 pr-2">Métrica</th>
                      <th className="text-right py-1.5 px-2">A</th>
                      <th className="text-right py-1.5 px-2">B</th>
                      <th className="text-right py-1.5 pl-2">Δ (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bronze-800/70 font-mono">
                    {[
                      {
                        label: 'FPS médio',
                        a: fmtVal(comparison.runA.metrics.avgFps, 1),
                        b: fmtVal(comparison.runB.metrics.avgFps, 1),
                        d: fmtDelta(comparison.avgFps, 1, '', true),
                      },
                      {
                        label: '1% low (FPS)',
                        a: fmtVal(comparison.runA.metrics.onePercentLowFps, 1),
                        b: fmtVal(comparison.runB.metrics.onePercentLowFps, 1),
                        d: fmtDelta(comparison.onePercentLowFps, 1, '', true),
                      },
                      {
                        label: 'Quadro p50',
                        a: fmtVal(comparison.runA.metrics.frameTimeP50Ms, 2, ' ms'),
                        b: fmtVal(comparison.runB.metrics.frameTimeP50Ms, 2, ' ms'),
                        d: fmtDelta(comparison.p50Ms, 2, ' ms', false),
                      },
                      {
                        label: 'Quadro p95',
                        a: fmtVal(comparison.runA.metrics.frameTimeP95Ms, 2, ' ms'),
                        b: fmtVal(comparison.runB.metrics.frameTimeP95Ms, 2, ' ms'),
                        d: fmtDelta(comparison.p95Ms, 2, ' ms', false),
                      },
                      {
                        label: 'Quadro p99',
                        a: fmtVal(comparison.runA.metrics.frameTimeP99Ms, 2, ' ms'),
                        b: fmtVal(comparison.runB.metrics.frameTimeP99Ms, 2, ' ms'),
                        d: fmtDelta(comparison.p99Ms, 2, ' ms', false),
                      },
                      {
                        label: 'CPU Simulação (méd.)',
                        a: fmtVal(comparison.runA.metrics.simCpu.avgMs, 2, ' ms'),
                        b: fmtVal(comparison.runB.metrics.simCpu.avgMs, 2, ' ms'),
                        d: fmtDelta(comparison.simCpuMs, 2, ' ms', false),
                      },
                      {
                        label: 'CPU Prep. Gráfica (méd.)',
                        a: fmtVal(comparison.runA.metrics.renderPrepCpu.avgMs, 2, ' ms'),
                        b: fmtVal(comparison.runB.metrics.renderPrepCpu.avgMs, 2, ' ms'),
                        d: fmtDelta(comparison.renderPrepCpuMs, 2, ' ms', false),
                      },
                    ].map((row) => (
                      <tr key={row.label} className="hover:bg-warroom-800/40">
                        <td className="py-1.5 pr-2 font-serif text-marble-200">{row.label}</td>
                        <td className="py-1.5 px-2 text-right text-marble-200">{row.a}</td>
                        <td className="py-1.5 px-2 text-right text-ivory-100">{row.b}</td>
                        <td className={`py-1.5 pl-2 text-right font-semibold ${row.d.colorClass}`}>
                          {row.d.text}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

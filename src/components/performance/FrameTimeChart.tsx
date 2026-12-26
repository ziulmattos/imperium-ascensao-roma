interface FrameTimeChartProps {
  intervalsMs: readonly number[];
  height?: number;
}

export function FrameTimeChart({ intervalsMs, height = 164 }: FrameTimeChartProps) {
  const width = 560;
  const padLeft = 40;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 24;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxData = intervalsMs.reduce((m, v) => (Number.isFinite(v) && v > m ? v : m), 0);
  const yMax = Math.max(58, Math.ceil((Math.max(maxData, 50) * 1.1) / 10) * 10);

  const yFor = (ms: number) => {
    const clamped = Math.max(0, Math.min(yMax, ms));
    return padTop + plotH - (clamped / yMax) * plotH;
  };

  let polyPoints = '';
  if (intervalsMs.length === 1) {
    const y = yFor(intervalsMs[0]);
    polyPoints = `${padLeft},${y.toFixed(1)} ${(padLeft + plotW).toFixed(1)},${y.toFixed(1)}`;
  } else if (intervalsMs.length > 1) {
    const step = plotW / (intervalsMs.length - 1);
    const pts: string[] = [];
    for (let i = 0; i < intervalsMs.length; i++) {
      const x = padLeft + i * step;
      const y = yFor(intervalsMs[i]);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    polyPoints = pts.join(' ');
  }

  const refLines = [
    { ms: 50, label: '50 ms', color: '#d9534f' },
    { ms: 33.33, label: '33,3', color: '#e0a943' },
    { ms: 16.67, label: '16,7', color: '#7ea65b' },
  ];

  const drawnLabelYs: number[] = [padTop + 3.5, padTop + plotH - 2.5];
  const visibleLabels = new Set<number>();
  for (const rl of refLines) {
    const ly = yFor(rl.ms) + 3.5;
    if (drawnLabelYs.every((prevY) => Math.abs(ly - prevY) >= 11)) {
      visibleLabels.add(rl.ms);
      drawnLabelYs.push(ly);
    }
  }

  return (
    <div
      data-testid="perf-frametime-chart"
      className="w-full rounded-sm border border-bronze-700/80 bg-warroom-950/90 p-2"
    >
      <div className="flex items-center justify-between mb-1 px-1 text-[11px] text-marble-300">
        <span className="font-display uppercase tracking-wider text-gold-300">
          Tempo por Quadro (ms)
        </span>
        <span className="text-marble-400">
          {intervalsMs.length > 0 ? `Últimos ${intervalsMs.length} intervalos` : 'Sem amostras'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="Gráfico de tempo por quadro em milissegundos"
      >
        <rect x={padLeft} y={padTop} width={plotW} height={plotH} fill="#140f0b" stroke="#4b311b" strokeWidth="1" />

        {refLines.map((rl) => {
          const y = yFor(rl.ms);
          return (
            <g key={rl.ms}>
              <line
                x1={padLeft}
                y1={y}
                x2={padLeft + plotW}
                y2={y}
                stroke={rl.color}
                strokeWidth="1"
                strokeDasharray="5 4"
                opacity="0.82"
              />
              {visibleLabels.has(rl.ms) && (
                <text
                  x={padLeft - 5}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={rl.color}
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  {rl.label}
                </text>
              )}
            </g>
          );
        })}

        <text
          x={padLeft - 5}
          y={padTop + 7}
          textAnchor="end"
          fill="#bfb29a"
          fontSize="9"
          fontFamily="monospace"
        >
          {yMax}
        </text>
        <text
          x={padLeft - 5}
          y={padTop + plotH + 1}
          textAnchor="end"
          fill="#bfb29a"
          fontSize="9"
          fontFamily="monospace"
        >
          0
        </text>

        {polyPoints ? (
          <polyline
            fill="none"
            stroke="#e7c96e"
            strokeWidth="1.7"
            strokeLinejoin="round"
            points={polyPoints}
          />
        ) : (
          <text
            x={padLeft + plotW / 2}
            y={padTop + plotH / 2}
            textAnchor="middle"
            fill="#bfb29a"
            fontSize="12"
            fontFamily="Georgia, serif"
          >
            Aguardando coleta de quadros reais...
          </text>
        )}

        <text
          x={padLeft}
          y={height - 6}
          fill="#bfb29a"
          fontSize="9"
          fontFamily="Georgia, serif"
        >
          Linhas: 60 FPS (16,67 ms) • 30 FPS (33,33 ms) • Alerta (50 ms)
        </text>
      </svg>
    </div>
  );
}

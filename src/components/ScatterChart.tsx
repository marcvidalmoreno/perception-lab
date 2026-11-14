import { useId, useMemo, useState } from 'react'
import { niceTicks } from '../lib/chart'
import type { LinearFit } from '../lib/stats'

export type ChartPoint = { x: number; y: number; label: string }

/** One named group of points with its own fitted line. */
export type ChartSeries = {
  name: string
  points: readonly ChartPoint[]
  fit?: LinearFit
}

type ScatterChartProps = {
  /** One series: pass points (and fit). Several: pass `series` instead. */
  points?: readonly ChartPoint[]
  fit?: LinearFit
  series?: readonly ChartSeries[]
  xLabel: string
  yLabel: string
  /** Short text alternative; the results table is the full alternative. */
  description: string
  /** How a fit line is described in its direct label, e.g. "time = a + b × bits". */
  fitLabel?: (fit: LinearFit, seriesName: string) => string
  xTicks?: readonly number[]
  /** Fixed y ticks (and so a fixed y range), e.g. [0, 25, 50, 75, 100] for percentages. */
  yTicks?: readonly number[]
  /** What the fit explains, for the caption: "your times" by default. */
  fitOf?: string
  /** Formats y axis tick labels, e.g. as a signed number. */
  formatY?: (value: number) => string
  /** Formats x axis tick labels. */
  formatX?: (value: number) => string
}

const W = 640
const H = 320
const M = { top: 16, right: 24, bottom: 48, left: 64 }
const innerW = W - M.left - M.right
const innerH = H - M.top - M.bottom

/**
 * Marks per series. The second series differs in colour, marker shape and
 * line dash, so it never depends on colour alone.
 */
const STYLE = [
  { dot: 'fill-data-1', line: 'stroke-data-1', dash: undefined, shape: 'circle' },
  { dot: 'fill-data-2', line: 'stroke-data-2', dash: '7 5', shape: 'square' },
] as const

function Marker({ shape, x, y, r, className }: { shape: 'circle' | 'square'; x: number; y: number; r: number; className: string }) {
  if (shape === 'circle') return <circle cx={x} cy={y} r={r} strokeWidth={2} className={`${className} stroke-surface`} />
  const s = r * 1.7
  return <rect x={x - s / 2} y={y - s / 2} width={s} height={s} strokeWidth={2} className={`${className} stroke-surface`} />
}

/** A plain-SVG scatter plot with optional least-squares lines. No chart library. */
export function ScatterChart({
  points,
  fit,
  series,
  xLabel,
  yLabel,
  description,
  fitLabel,
  xTicks,
  yTicks: fixedYTicks,
  fitOf = 'your times',
  formatY = String,
  formatX = String,
}: ScatterChartProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const titleId = useId()
  const clipId = useId()

  const multi = series !== undefined
  const all: readonly ChartSeries[] = series ?? [{ name: '', points: points ?? [], fit }]

  // useMemo: scales are recomputed only when the data change, not on every hover.
  const scale = useMemo(() => {
    const xs = all.flatMap((s) => s.points.map((p) => p.x))
    const ys = all.flatMap((s) => s.points.map((p) => p.y))
    const xMin = Math.min(0, ...xs, ...(xTicks ?? []))
    const xMax = Math.max(...xs, ...(xTicks ?? []), 1)
    // The y axis always includes 0; it goes below 0 only when some values do.
    const yTicks = fixedYTicks ? [...fixedYTicks] : niceTicks(Math.min(0, ...ys) * 1.05, Math.max(...ys, 1) * 1.05)
    const yMin = yTicks[0] ?? 0
    const yMax = yTicks[yTicks.length - 1] ?? 1
    return {
      x: (v: number) => M.left + ((v - xMin) / (xMax - xMin || 1)) * innerW,
      y: (v: number) => M.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH,
      yMin,
      xMin,
      xMax,
      xTicks: xTicks ?? niceTicks(xMin, xMax),
      yTicks,
    }
    // `all` is rebuilt every render; its inputs are the real dependencies.
  }, [points, fit, series, xTicks, fixedYTicks])

  const total = all.reduce((n, s) => n + s.points.length, 0)
  if (total === 0) {
    return (
      <p className="rounded-lg border border-dashed border-edge p-6 text-center text-muted">
        The chart appears once you have results.
      </p>
    )
  }

  // Direct labels at the right end of each line, nudged apart if they would overlap.
  const labels = all
    .map((s, i) =>
      s.fit && fitLabel
        ? { i, text: fitLabel(s.fit, s.name), y: Math.max(M.top + 12, scale.y(s.fit.a + s.fit.b * scale.xMax) - 10) }
        : undefined,
    )
    .filter((l) => l !== undefined)
    .sort((a, b) => a.y - b.y)
  for (let k = 1; k < labels.length; k++) {
    const prev = labels[k - 1]!
    const cur = labels[k]!
    if (cur.y - prev.y < 16) cur.y = prev.y + 16
  }

  let active: ChartPoint | undefined
  for (const [si, s] of all.entries()) {
    s.points.forEach((p, pi) => {
      if (hovered === `${si}-${pi}`) active = p
    })
  }

  const fitted = all.filter((s) => s.fit)

  return (
    <figure className="max-w-3xl rounded-lg border border-line bg-surface p-4">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-labelledby={titleId}>
          <title id={titleId}>{description}</title>

          {/* Recessive grid and axes */}
          {scale.yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={M.left} x2={W - M.right} y1={scale.y(t)} y2={scale.y(t)} className="stroke-line" />
              <text x={M.left - 8} y={scale.y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[12px]">
                {formatY(t)}
              </text>
            </g>
          ))}
          {/* With negative values, a stronger line marks zero. */}
          {scale.yMin < 0 && (
            <line x1={M.left} x2={W - M.right} y1={scale.y(0)} y2={scale.y(0)} className="stroke-edge" />
          )}
          {scale.xTicks.map((t) => (
            <text key={`x${t}`} x={scale.x(t)} y={H - M.bottom + 20} textAnchor="middle" className="fill-muted text-[12px]">
              {formatX(t)}
            </text>
          ))}
          <line x1={M.left} x2={W - M.right} y1={M.top + innerH} y2={M.top + innerH} className="stroke-edge" />
          <text x={M.left + innerW / 2} y={H - 8} textAnchor="middle" className="fill-ink text-[13px]">
            {xLabel}
          </text>
          <text
            transform={`translate(16 ${M.top + innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-ink text-[13px]"
          >
            {yLabel}
          </text>

          <clipPath id={clipId}>
            <rect x={M.left} y={M.top} width={innerW} height={innerH} />
          </clipPath>

          {/* Fit lines. One series: the line contrasts with the dots (data-2 on data-1).
              Several: each line takes its series' colour and dash. */}
          <g clipPath={`url(#${clipId})`}>
            {all.map((s, i) =>
              s.fit ? (
                <line
                  key={`fit${i}`}
                  x1={scale.x(scale.xMin)}
                  y1={scale.y(s.fit.a + s.fit.b * scale.xMin)}
                  x2={scale.x(scale.xMax)}
                  y2={scale.y(s.fit.a + s.fit.b * scale.xMax)}
                  strokeWidth={2}
                  strokeDasharray={multi ? STYLE[i % 2]!.dash : undefined}
                  className={multi ? STYLE[i % 2]!.line : 'stroke-data-2'}
                />
              ) : null,
            )}
          </g>
          {labels.map((l) => (
            <text
              key={`label${l.i}`}
              x={W - M.right}
              y={l.y}
              textAnchor="end"
              className="fill-ink text-[12px] font-semibold"
              style={{ paintOrder: 'stroke', stroke: 'var(--color-surface)', strokeWidth: 4 }}
            >
              {l.text}
            </text>
          ))}

          {/* Points: a 2px surface ring keeps overlapping marks apart; a larger invisible
              circle is the hover target. */}
          {all.map((s, si) =>
            s.points.map((p, pi) => {
              const key = `${si}-${pi}`
              const style = STYLE[si % 2]!
              return (
                <g key={key} onPointerEnter={() => setHovered(key)} onPointerLeave={() => setHovered(null)}>
                  <Marker
                    shape={multi ? style.shape : 'circle'}
                    x={scale.x(p.x)}
                    y={scale.y(p.y)}
                    r={hovered === key ? 6 : 4.5}
                    className={multi ? style.dot : 'fill-data-1'}
                  />
                  <circle cx={scale.x(p.x)} cy={scale.y(p.y)} r={11} fill="transparent" />
                </g>
              )
            }),
          )}
        </svg>

        {active && (
          <div
            role="presentation"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-card"
            style={{
              left: `${(scale.x(active.x) / W) * 100}%`,
              top: `calc(${(scale.y(active.y) / H) * 100}% - 12px)`,
            }}
          >
            {active.label}
          </div>
        )}
      </div>

      {multi && (
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-label="Legend">
          {all.map((s, i) => (
            <li key={s.name} className="flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 28 12" className="h-3 w-7">
                <line x1="0" x2="28" y1="6" y2="6" strokeWidth="2" strokeDasharray={STYLE[i % 2]!.dash} className={STYLE[i % 2]!.line} />
                <Marker shape={STYLE[i % 2]!.shape} x={14} y={6} r={4} className={STYLE[i % 2]!.dot} />
              </svg>
              {s.name}
            </li>
          ))}
        </ul>
      )}

      {fitted.length > 0 && (
        <figcaption className="mt-3 text-sm text-muted">
          {multi ? (
            <>
              Each mark is one trial; each line is the best straight-line fit for its series (
              {fitted.map((s, i) => (
                <span key={s.name}>
                  {i > 0 && '; '}
                  {s.name.toLowerCase()}: r² = {s.fit!.r2.toFixed(2)}
                </span>
              ))}
              ).
            </>
          ) : (
            <>
              Each dot is one trial; the line is the best straight-line fit. It explains{' '}
              {Math.round(fitted[0]!.fit!.r2 * 100)}% of the variation in {fitOf} (r² = {fitted[0]!.fit!.r2.toFixed(2)}).
            </>
          )}
        </figcaption>
      )}
    </figure>
  )
}

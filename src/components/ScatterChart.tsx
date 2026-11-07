import { useId, useMemo, useState } from 'react'
import type { LinearFit } from '../lib/stats'

export type ChartPoint = { x: number; y: number; label: string }

type ScatterChartProps = {
  points: readonly ChartPoint[]
  fit?: LinearFit
  xLabel: string
  yLabel: string
  /** Short text alternative; the results table is the full alternative. */
  description: string
  /** How the fit line is described in its direct label, e.g. "time = a + b × bits". */
  fitLabel?: (fit: LinearFit) => string
  xTicks?: readonly number[]
  /** What the fit explains, for the caption: "your times" by default. */
  fitOf?: string
  /** Formats axis tick labels, e.g. as a signed number. */
  formatY?: (value: number) => string
}

const W = 640
const H = 320
const M = { top: 16, right: 24, bottom: 48, left: 64 }
const innerW = W - M.left - M.right
const innerH = H - M.top - M.bottom

/** Round step (1, 2 or 5 × 10ⁿ) giving about `count` ticks. */
function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1
  const raw = span / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw
  const ticks: number[] = []
  // Start at or below `min` and keep going until a tick reaches or passes
  // `max`, so the axis always covers the data at both ends.
  for (let t = Math.floor(min / step + 1e-9) * step; ; t += step) {
    ticks.push(Number(t.toFixed(6)))
    if (t >= max - 1e-9) break
  }
  return ticks
}

/** A plain-SVG scatter plot with an optional least-squares line. No chart library. */
export function ScatterChart({
  points,
  fit,
  xLabel,
  yLabel,
  description,
  fitLabel,
  xTicks,
  fitOf = 'your times',
  formatY = String,
}: ScatterChartProps) {
  const [hovered, setHovered] = useState<number | null>(null)
  const titleId = useId()
  const clipId = useId()

  // useMemo: scales are recomputed only when the points change, not on every hover.
  const scale = useMemo(() => {
    const xs = points.map((p) => p.x)
    const ys = points.map((p) => p.y)
    const xMin = Math.min(0, ...xs, ...(xTicks ?? []))
    const xMax = Math.max(...xs, ...(xTicks ?? []), 1)
    // The y axis always includes 0; it goes below 0 only when some values do.
    const yTicks = niceTicks(Math.min(0, ...ys) * 1.05, Math.max(...ys, 1) * 1.05)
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
  }, [points, xTicks])

  if (points.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-edge p-6 text-center text-muted">
        The chart appears once you have results.
      </p>
    )
  }

  const active = hovered === null ? undefined : points[hovered]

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
              {t}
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

          {/* Fit line, directly labelled at its right end */}
          {fit && (
            <g clipPath={`url(#${clipId})`}>
              <line
                x1={scale.x(scale.xMin)}
                y1={scale.y(fit.a + fit.b * scale.xMin)}
                x2={scale.x(scale.xMax)}
                y2={scale.y(fit.a + fit.b * scale.xMax)}
                strokeWidth={2}
                className="stroke-data-2"
              />
              {fitLabel && (
                <text
                  x={W - M.right}
                  y={Math.max(M.top + 12, scale.y(fit.a + fit.b * scale.xMax) - 10)}
                  textAnchor="end"
                  className="fill-ink text-[12px] font-semibold"
                  style={{ paintOrder: 'stroke', stroke: 'var(--color-surface)', strokeWidth: 4 }}
                >
                  {fitLabel(fit)}
                </text>
              )}
            </g>
          )}

          {/* Points: a 2px surface ring keeps overlapping dots apart; a larger invisible
              circle is the hover target. */}
          {points.map((p, i) => (
            <g key={i} onPointerEnter={() => setHovered(i)} onPointerLeave={() => setHovered(null)}>
              <circle
                cx={scale.x(p.x)}
                cy={scale.y(p.y)}
                r={hovered === i ? 6 : 4.5}
                strokeWidth={2}
                className="fill-data-1 stroke-surface"
              />
              <circle cx={scale.x(p.x)} cy={scale.y(p.y)} r={11} fill="transparent" />
            </g>
          ))}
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
      {fit && (
        <figcaption className="mt-3 text-sm text-muted">
          Each dot is one trial; the line is the best straight-line fit. It explains {Math.round(fit.r2 * 100)}% of the
          variation in {fitOf} (r² = {fit.r2.toFixed(2)}).
        </figcaption>
      )}
    </figure>
  )
}

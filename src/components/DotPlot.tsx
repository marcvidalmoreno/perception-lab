import { useId, useState } from 'react'
import { jitter, niceTicks } from '../lib/chart'
import { median } from '../lib/stats'

export type DotCategory = {
  /** Stable key, also used in hover ids. */
  key: string
  /** Shown under the column; keep it short. */
  label: string
  values: readonly number[]
  /** Optional per-dot labels for the tooltip (same order as values). */
  pointLabels?: readonly string[]
  /** Second colour and square markers for a contrasting category (e.g. "conflicting"). */
  accent?: boolean
}

type DotPlotProps = {
  categories: readonly DotCategory[]
  yLabel: string
  /** Short text alternative; the results table is the full alternative. */
  description: string
  formatY?: (value: number) => string
  /** A horizontal reference line, such as "metric match = 0" or a baseline from another demo. */
  reference?: { value: number; label: string }
  /** Include zero on the y axis (true for times and counts). */
  fromZero?: boolean
}

const W = 640
const H = 300
const M = { top: 20, right: 24, bottom: 44, left: 64 }
const innerW = W - M.left - M.right
const innerH = H - M.top - M.bottom

/**
 * One column of dots per category, each dot one trial, with the median
 * drawn as a short bar and labelled. Shows the spread as well as the
 * centre, which a bar chart of means would hide. Plain SVG.
 */
export function DotPlot({ categories, yLabel, description, formatY = String, reference, fromZero = true }: DotPlotProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const titleId = useId()

  const values = categories.flatMap((c) => c.values)
  if (values.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-edge p-6 text-center text-muted">
        The chart appears once you have results.
      </p>
    )
  }

  const extra = reference ? [reference.value] : []
  const lo = Math.min(...values, ...extra, ...(fromZero ? [0] : []))
  const hi = Math.max(...values, ...extra)
  const pad = (hi - lo) * 0.08 || 1
  const ticks = niceTicks(fromZero && lo >= 0 ? 0 : lo - pad, hi + pad)
  const yMin = ticks[0] ?? 0
  const yMax = ticks[ticks.length - 1] ?? 1
  const y = (v: number) => M.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH
  const band = innerW / categories.length
  const cx = (i: number) => M.left + band * (i + 0.5)
  const spread = Math.min(band * 0.28, 48)

  let active: { x: number; y: number; text: string } | undefined

  return (
    <figure className="max-w-3xl rounded-lg border border-line bg-surface p-4">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-labelledby={titleId}>
          <title id={titleId}>{description}</title>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="stroke-line" />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[12px]">
                {formatY(t)}
              </text>
            </g>
          ))}
          <text transform={`translate(16 ${M.top + innerH / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink text-[13px]">
            {yLabel}
          </text>

          {reference && (
            <g>
              <line
                x1={M.left}
                x2={W - M.right}
                y1={y(reference.value)}
                y2={y(reference.value)}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                className="stroke-ink"
              />
              <text
                x={M.left + 6}
                y={y(reference.value) - 6}
                className="fill-ink text-[12px]"
                style={{ paintOrder: 'stroke', stroke: 'var(--color-surface)', strokeWidth: 4 }}
              >
                {reference.label}
              </text>
            </g>
          )}

          {categories.map((c, i) => {
            const mid = median(c.values)
            return (
              <g key={c.key}>
                <text x={cx(i)} y={H - M.bottom + 22} textAnchor="middle" className="fill-ink text-[13px]">
                  {c.label}
                </text>
                {c.values.map((v, j) => {
                  const id = `${c.key}-${j}`
                  const x = cx(i) + jitter(j + 1) * spread
                  if (hovered === id) active = { x, y: y(v), text: c.pointLabels?.[j] ?? formatY(v) }
                  return (
                    <g key={id} onPointerEnter={() => setHovered(id)} onPointerLeave={() => setHovered(null)}>
                      {c.accent ? (
                        <rect
                          x={x - 4}
                          y={y(v) - 4}
                          width={8}
                          height={8}
                          strokeWidth={1.5}
                          className="fill-data-2 stroke-surface"
                          opacity={0.85}
                        />
                      ) : (
                        <circle cx={x} cy={y(v)} r={4.5} strokeWidth={1.5} className="fill-data-1 stroke-surface" opacity={0.85} />
                      )}
                      <circle cx={x} cy={y(v)} r={10} fill="transparent" />
                    </g>
                  )
                })}
                {mid !== undefined && (
                  <g>
                    <line
                      x1={cx(i) - spread - 10}
                      x2={cx(i) + spread + 10}
                      y1={y(mid)}
                      y2={y(mid)}
                      strokeWidth={3}
                      strokeLinecap="round"
                      className="stroke-ink"
                    />
                    <text
                      x={cx(i) + spread + 14}
                      y={y(mid)}
                      dy="0.32em"
                      className="fill-ink text-[12px] font-semibold"
                      style={{ paintOrder: 'stroke', stroke: 'var(--color-surface)', strokeWidth: 4 }}
                    >
                      {formatY(mid)}
                    </text>
                  </g>
                )}
              </g>
            )
          })}
          <line x1={M.left} x2={W - M.right} y1={M.top + innerH} y2={M.top + innerH} className="stroke-edge" />
        </svg>

        {active && (
          <div
            role="presentation"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-card"
            style={{ left: `${(active.x / W) * 100}%`, top: `calc(${(active.y / H) * 100}% - 12px)` }}
          >
            {active.text}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-muted">
        Each mark is one trial; the dark bar and its number show the median of each column.
      </figcaption>
    </figure>
  )
}

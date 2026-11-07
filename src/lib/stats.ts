/** Small, dependency-free statistics helpers used by every demo. */

export function mean(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

export function median(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const upper = sorted[mid]!
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + upper) / 2 : upper
}

export type Point = { x: number; y: number }

export type LinearFit = {
  /** Intercept: predicted y when x = 0. */
  a: number
  /** Slope: how much y grows per unit of x. */
  b: number
  /** Coefficient of determination, 0..1: how well the line explains the points. */
  r2: number
}

/** Ordinary least-squares line y = a + b·x. Needs two distinct x values. */
export function linearFit(points: readonly Point[]): LinearFit | undefined {
  const n = points.length
  if (n < 2) return undefined
  const mx = mean(points.map((p) => p.x))!
  const my = mean(points.map((p) => p.y))!
  let sxx = 0
  let sxy = 0
  let syy = 0
  for (const { x, y } of points) {
    sxx += (x - mx) ** 2
    sxy += (x - mx) * (y - my)
    syy += (y - my) ** 2
  }
  if (sxx === 0) return undefined
  const b = sxy / sxx
  const a = my - b * mx
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy)
  return { a, b, r2 }
}

/** Fisher–Yates shuffle that returns a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

export function formatMs(value: number | undefined): string {
  return value === undefined ? '–' : `${Math.round(value)} ms`
}

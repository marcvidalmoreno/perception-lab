/** Small helpers shared by the plain-SVG charts. No DOM, no React. */

/** Round step (1, 2 or 5 × 10ⁿ) giving about `count` ticks that cover [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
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

/**
 * A spread of offsets in [-1, 1] that looks random but is the same on
 * every render (golden-ratio sequence), so dots don't jump when the chart
 * re-renders on hover.
 */
export function jitter(index: number): number {
  const golden = 0.6180339887
  return ((index * golden) % 1) * 2 - 1
}

import { median, shuffle } from '../../lib/stats'

/** Requested delays in ms between your press and the switch flipping. */
export const DELAYS = [0, 50, 100, 150, 200, 300, 450, 700] as const
export const REPEATS = 4

export type Felt = 'Instant' | 'Delayed'

export type LatencyTrial = {
  trial: number
  requestedMs: number
  /** From your input event to the frame that showed the switch; null when the tab couldn't paint (hidden). */
  measuredMs: number | null
  felt: Felt
}

export function planDelays(): number[] {
  return shuffle(DELAYS.flatMap((d) => Array<number>(REPEATS).fill(d)))
}

export type DelaySummary = { delay: number; instant: number; total: number }

export function summarise(trials: readonly LatencyTrial[]): DelaySummary[] {
  return DELAYS.map((delay) => {
    const at = trials.filter((t) => t.requestedMs === delay)
    return { delay, instant: at.filter((t) => t.felt === 'Instant').length, total: at.length }
  }).filter((s) => s.total > 0)
}

/**
 * A descriptive switch point: the delay at which your share of "instant"
 * answers first falls below half, interpolated between the two delays
 * around it. Undefined if it never does. It describes your answers; it
 * isn't a threshold from the literature.
 */
export function switchPoint(summary: readonly DelaySummary[]): number | undefined {
  for (let i = 1; i < summary.length; i++) {
    const a = summary[i - 1]!
    const b = summary[i]!
    const pa = a.instant / a.total
    const pb = b.instant / b.total
    if (pa >= 0.5 && pb < 0.5) return a.delay + ((pa - 0.5) / (pa - pb)) * (b.delay - a.delay)
  }
  const first = summary[0]
  if (first && first.instant / first.total < 0.5) return first.delay
  return undefined
}

/**
 * The time between animation frames, from about 30 requestAnimationFrame
 * callbacks. Resolves to undefined if frames don't arrive (a hidden tab).
 */
export function measureFrame(): Promise<number | undefined> {
  return new Promise((resolve) => {
    const stamps: number[] = []
    const giveUp = window.setTimeout(() => resolve(undefined), 1500)
    function frame(t: number) {
      stamps.push(t)
      if (stamps.length < 31) requestAnimationFrame(frame)
      else {
        window.clearTimeout(giveUp)
        resolve(median(stamps.slice(1).map((s, i) => s - stamps[i]!)))
      }
    }
    requestAnimationFrame(frame)
  })
}

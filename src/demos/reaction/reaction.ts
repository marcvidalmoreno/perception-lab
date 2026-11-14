import { median } from '../../lib/stats'

export const TRIALS = 20

/** The random wait before the circle, in ms. Woods et al. (2015) used 1000–1800 ms; a wider range is harder to anticipate. */
export const WAIT_MIN = 1000
export const WAIT_MAX = 2500

/**
 * Responses faster than this are counted as anticipations (a guess that
 * happened to land after the circle), not reactions. 100 ms is this
 * demo's choice, stated on the page, not a value from the sources.
 */
export const ANTICIPATION_MS = 100

export type InputKind = 'keyboard' | 'pointer'

export type ReactionTrial = {
  trial: number
  waitMs: number
  timeMs: number
  counted: boolean
  input: InputKind
}

export function randomWait(): number {
  return WAIT_MIN + Math.random() * (WAIT_MAX - WAIT_MIN)
}

export function countedTimes(trials: readonly ReactionTrial[]): number[] {
  return trials.filter((t) => t.counted).map((t) => t.timeMs)
}

export function medianTime(trials: readonly ReactionTrial[]): number | undefined {
  return median(countedTimes(trials))
}

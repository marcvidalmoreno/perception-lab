import { mean } from '../../lib/stats'

/** Base bar lengths in stage units (the stage is 640 wide and scales with the page). Each is 3× the last. */
export const BASES = [40, 120, 360] as const
export type Base = (typeof BASES)[number]

export const VIEW = { width: 640, height: 200 } as const
export const BAR_HEIGHT = 18
const MARGIN = 24

/**
 * Staircase settings: start at a 20% difference; big steps (× or ÷ 1.6)
 * until the first reversal, so it gets near your threshold quickly, then
 * fine steps (1.25) to home in.
 */
const START = 0.2
const COARSE = 1.6
const FINE = 1.25
const MIN = 0.005
const MAX = 0.6
export const MAX_TRIALS = 24
export const TARGET_REVERSALS = 8

/**
 * One adaptive staircase. Two right answers in a row make the difference
 * smaller; one wrong answer makes it bigger. Each change of direction is
 * a reversal; the difference settles around the smallest one you can
 * still tell apart reliably.
 */
export type Staircase = {
  base: Base
  /** Current difference, as a fraction of the base (0.1 = 10% longer). */
  delta: number
  streak: number
  direction: 'down' | 'up' | null
  reversals: number[]
  history: { delta: number; correct: boolean }[]
}

export function newStaircase(base: Base): Staircase {
  return { base, delta: START, streak: 0, direction: null, reversals: [], history: [] }
}

export function isFinished(s: Staircase): boolean {
  return s.reversals.length >= TARGET_REVERSALS || s.history.length >= MAX_TRIALS
}

/** Pure: the staircase after one answer. */
export function step(s: Staircase, correct: boolean): Staircase {
  const FACTOR = s.reversals.length === 0 ? COARSE : FINE
  const history = [...s.history, { delta: s.delta, correct }]
  if (correct) {
    const streak = s.streak + 1
    if (streak < 2) return { ...s, streak, history }
    const reversals = s.direction === 'up' ? [...s.reversals, s.delta] : s.reversals
    return { ...s, delta: Math.max(MIN, s.delta / FACTOR), streak: 0, direction: 'down', reversals, history }
  }
  const reversals = s.direction === 'down' ? [...s.reversals, s.delta] : s.reversals
  return { ...s, delta: Math.min(MAX, s.delta * FACTOR), streak: 0, direction: 'up', reversals, history }
}

/**
 * Threshold as a fraction of the base: the mean of the reversals after
 * the first two (the early ones still reflect the starting point). With
 * too few reversals, the mean of the last four differences shown.
 */
export function thresholdOf(s: Staircase): number | undefined {
  if (s.reversals.length >= 4) return mean(s.reversals.slice(2))
  if (s.history.length >= 4) return mean(s.history.slice(-4).map((h) => h.delta))
  return undefined
}

export type Comparison = {
  base: Base
  delta: number
  longerOnTop: boolean
  topX: number
  bottomX: number
}

/**
 * One trial's drawing. Each bar starts at its own random x, so you have to
 * judge length, not where the right ends line up.
 */
export function makeComparison(s: Staircase): Comparison {
  const longest = s.base * (1 + s.delta)
  const room = VIEW.width - 2 * MARGIN - longest
  return {
    base: s.base,
    delta: s.delta,
    longerOnTop: Math.random() < 0.5,
    topX: MARGIN + Math.random() * room,
    bottomX: MARGIN + Math.random() * room,
  }
}

export type WeberTrial = {
  trial: number
  base: number
  /** Difference shown, as a percentage of the base. */
  differencePct: number
  correct: boolean
}

export type WeberSummary = {
  base: number
  /** Smallest difference you told apart reliably, in stage units. */
  thresholdUnits: number
  /** The same as a percentage of the base: the Weber fraction. */
  fractionPct: number
  trials: number
  reversals: number
}

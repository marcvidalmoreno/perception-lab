import { shuffle } from '../../lib/stats'

/** Stage coordinates: the stage is drawn in a 1000 × 420 unit box that scales with the page. */
export const STAGE = { width: 1000, height: 420 } as const

export const HOME_SIZE = 56
export const WIDTHS = [32, 64, 128] as const
export const DISTANCES = [160, 320, 640] as const
export const REPETITIONS = 2

export type InputKind = 'pointer' | 'keyboard'

export type PlannedTrial = {
  distance: number
  width: number
  /** -1: target to the left of home, 1: to the right. */
  side: -1 | 1
  /** Vertical centre, in stage units. */
  y: number
}

export type FittsTrial = {
  trial: number
  distance: number
  width: number
  /** Index of difficulty in bits, Shannon formulation: log2(D / W + 1). */
  id: number
  timeMs: number
  misses: number
  input: InputKind
}

export function indexOfDifficulty(distance: number, width: number): number {
  return Math.log2(distance / width + 1)
}

/** Every width × distance pair, repeated and shuffled. */
export function planTrials(): PlannedTrial[] {
  const plan: PlannedTrial[] = []
  for (let r = 0; r < REPETITIONS; r++) {
    for (const width of WIDTHS) {
      for (const distance of DISTANCES) {
        plan.push({
          width,
          distance,
          side: Math.random() < 0.5 ? -1 : 1,
          y: 110 + Math.random() * (STAGE.height - 220),
        })
      }
    }
  }
  return shuffle(plan)
}

/** Home and target centres for a planned trial. */
export function positions(trial: PlannedTrial) {
  const centre = STAGE.width / 2
  return {
    homeX: centre - (trial.side * trial.distance) / 2,
    targetX: centre + (trial.side * trial.distance) / 2,
    y: trial.y,
  }
}

import { shuffle } from '../../lib/stats'

/** Stage units: the stage is 1000 × 420 and scales with the page, so A / W is the same on every screen. */
export const STAGE = { width: 1000, height: 420 } as const
export const CENTRE_Y = STAGE.height / 2
export const START_ZONE = 70

export const LENGTHS = [400, 720] as const
export const WIDTHS = [28, 56, 112] as const
export const REPETITIONS = 2

export type PlannedTrial = { length: number; width: number }

export type SteeringTrial = {
  trial: number
  length: number
  width: number
  /** Index of difficulty for a straight tunnel: length ÷ width. */
  id: number
  timeMs: number
  /** Attempts that left the tunnel or let go early before this one succeeded. */
  errors: number
  input: string
}

export function planTrials(): PlannedTrial[] {
  const plan: PlannedTrial[] = []
  for (let r = 0; r < REPETITIONS; r++) for (const length of LENGTHS) for (const width of WIDTHS) plan.push({ length, width })
  return shuffle(plan)
}

/** Tunnel ends in stage units, centred horizontally with the start zone to its left. */
export function tunnelOf({ length }: PlannedTrial) {
  const start = (STAGE.width - length + START_ZONE) / 2
  return { start, end: start + length }
}

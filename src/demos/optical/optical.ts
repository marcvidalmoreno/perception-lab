import { shuffle } from '../../lib/stats'

export type Task = 'size' | 'centre'

export type PlannedTrial = {
  task: Task
  /** Size of the fixed shape in panel units: the square's side, or the triangle's width. */
  size: number
  start: number
}

export type OpticalTrial = {
  trial: number
  task: 'Circle vs square' | 'Play icon in a circle'
  size: number
  start: number
  setting: number
}

export const taskLabel = { size: 'Circle vs square', centre: 'Play icon in a circle' } as const

export const VIEW = { width: 420, height: 220 } as const

/** Diameter ÷ side. 1 = same width; 2 / √π ≈ 1.128 = same area. */
export const SIZE_RANGE = { min: 0.8, max: 1.4, step: 0.005 } as const
export const SAME_WIDTH = 1
export const SAME_AREA = 2 / Math.sqrt(Math.PI)

/**
 * Horizontal shift of a right-pointing triangle, as a share of its width.
 * 0 = its bounding box is centred; 1/6 ≈ 0.167 = its centroid is centred
 * (the centroid sits a third of the way in from the flat side).
 */
export const CENTRE_RANGE = { min: -0.25, max: 0.45, step: 0.005 } as const
export const BOX_CENTRE = 0
export const CENTROID = 1 / 6

/** Material Design system icon keylines: circle 20 dp, square 18 dp. */
export const MATERIAL_RATIO = 20 / 18

function startAwayFrom(range: { min: number; max: number }, avoid: readonly number[]): number {
  for (;;) {
    const v = range.min + 0.05 + Math.random() * (range.max - range.min - 0.1)
    if (avoid.every((a) => Math.abs(v - a) > 0.07)) return Math.round(v * 200) / 200
  }
}

/** Three trials per task with different sizes, starting far from both reference points, shuffled. */
export function planTrials(): PlannedTrial[] {
  const sizes = shuffle([64, 84, 104])
  const widths = shuffle([40, 52, 64])
  return shuffle([
    ...sizes.map((size) => ({ task: 'size' as const, size, start: startAwayFrom(SIZE_RANGE, [SAME_WIDTH, SAME_AREA]) })),
    ...widths.map((size) => ({ task: 'centre' as const, size, start: startAwayFrom(CENTRE_RANGE, [BOX_CENTRE, CENTROID]) })),
  ])
}

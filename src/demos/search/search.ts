import { shuffle } from '../../lib/stats'

export const SET_SIZES = [4, 8, 16, 32] as const
/** Per block: every set size with the target present twice and absent twice. */
export const PRESENT_PER_SIZE = 2
export const ABSENT_PER_SIZE = 2

/** The stage is a 10 × 6 grid of cells; each item sits in a random cell with a little jitter. */
export const GRID = { cols: 10, rows: 6, cell: 64 } as const
export const VIEW = { width: GRID.cols * GRID.cell, height: GRID.rows * GRID.cell } as const

export type Condition = 'feature' | 'conjunction'

export type Item = {
  x: number
  y: number
  tilted: boolean
  /** Warm (data-2) or cool (data-1) colour. */
  warm: boolean
}

export type PlannedTrial = {
  setSize: number
  present: boolean
  items: Item[]
}

export type Block = {
  condition: Condition
  trials: PlannedTrial[]
}

export type SearchTrial = {
  trial: number
  condition: 'One feature' | 'Combination'
  setSize: number
  present: boolean
  correct: boolean
  timeMs: number
}

/**
 * The target is always a tilted warm bar.
 * One feature: every distractor is an upright warm bar, so tilt alone finds it.
 * Combination: half the distractors are upright warm bars and half tilted cool
 * bars, so only tilt *and* colour together find it.
 */
function distractor(condition: Condition, index: number): Pick<Item, 'tilted' | 'warm'> {
  if (condition === 'feature') return { tilted: false, warm: true }
  return index % 2 === 0 ? { tilted: false, warm: true } : { tilted: true, warm: false }
}

function layout(condition: Condition, setSize: number, present: boolean): Item[] {
  const cells = shuffle(Array.from({ length: GRID.cols * GRID.rows }, (_, i) => i)).slice(0, setSize)
  const kinds = Array.from({ length: setSize }, (_, i) =>
    present && i === 0 ? { tilted: true, warm: true } : distractor(condition, i),
  )
  const order = shuffle(kinds)
  return cells.map((cell, i) => ({
    x: (cell % GRID.cols) * GRID.cell + GRID.cell / 2 + (Math.random() - 0.5) * 18,
    y: Math.floor(cell / GRID.cols) * GRID.cell + GRID.cell / 2 + (Math.random() - 0.5) * 18,
    ...order[i]!,
  }))
}

/** All the randomness of a run, decided up front, so the reducer stays pure. */
export function planBlocks(): Block[] {
  return (['feature', 'conjunction'] as const).map((condition) => {
    const trials: PlannedTrial[] = []
    for (const setSize of SET_SIZES) {
      for (let i = 0; i < PRESENT_PER_SIZE + ABSENT_PER_SIZE; i++) {
        const present = i < PRESENT_PER_SIZE
        trials.push({ setSize, present, items: layout(condition, setSize, present) })
      }
    }
    return { condition, trials: shuffle(trials) }
  })
}

export const conditionLabel = { feature: 'One feature', conjunction: 'Combination' } as const

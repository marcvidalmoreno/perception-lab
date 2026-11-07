import { shuffle } from '../../lib/stats'

export const COMMANDS = [
  'Save', 'Open', 'Print', 'Share', 'Copy', 'Paste', 'Undo', 'Redo',
  'Delete', 'Rename', 'Export', 'Import', 'Search', 'Zoom', 'Crop', 'Rotate',
] as const

export const SET_SIZES = [2, 4, 8, 16] as const
export const TRIALS_PER_BLOCK = 8

/** Keys shown on the options: 1–9, then A–G (16 in total). */
export const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'a', 'b', 'c', 'd', 'e', 'f', 'g'] as const

export type Block = {
  size: number
  options: string[]
  /** Which option to pick on each trial of the block. */
  targets: string[]
}

export type HickTrial = {
  trial: number
  options: number
  /** Information in the choice, log2(options). */
  bits: number
  command: string
  correct: boolean
  timeMs: number
  input: 'pointer' | 'keyboard'
}

/**
 * All the randomness of a run, decided up front. The reducer that drives
 * the demo must stay pure, so it receives this plan instead of rolling dice.
 */
export function planBlocks(): Block[] {
  return SET_SIZES.map((size) => {
    const options = shuffle(COMMANDS).slice(0, size)
    // Every option appears equally often (as far as 8 trials allow), in random order.
    const targets = shuffle(Array.from({ length: TRIALS_PER_BLOCK }, (_, i) => options[i % size]!))
    return { size, options, targets }
  })
}

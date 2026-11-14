import { shuffle } from '../../lib/stats'

export type Layout = 'ungrouped' | 'grouped'

export const TRIALS_PER_LAYOUT = 7
export const START_LENGTH = 5
export const MIN_LENGTH = 3
export const MAX_LENGTH = 14
/** Display time per digit, the same for both layouts, so only the grouping differs. */
export const MS_PER_DIGIT = 600

export type MemoryTrial = {
  trial: number
  layout: 'Ungrouped' | 'Grouped in threes'
  length: number
  shown: string
  typed: string
  correct: boolean
}

export const layoutLabel = { ungrouped: 'Ungrouped', grouped: 'Grouped in threes' } as const

/**
 * Random digits with no digit repeated back to back and no runs of three
 * (123, 987), which would be easy chunks on their own.
 */
export function randomDigits(length: number): string {
  const out: number[] = []
  while (out.length < length) {
    const d = Math.floor(Math.random() * 10)
    const a = out[out.length - 1]
    const b = out[out.length - 2]
    if (a === d) continue
    if (a !== undefined && b !== undefined && a - b === d - a && Math.abs(d - a) === 1) continue
    out.push(d)
  }
  return out.join('')
}

/**
 * Groups of three from the left, but never a lone digit at the end:
 * 10 digits → 3 3 4 is worse than 3 3 2 2, so the last two groups share
 * the remainder (4 → 2 + 2).
 */
export function groupDigits(digits: string): string[] {
  const groups: string[] = []
  let i = 0
  while (digits.length - i > 4) {
    groups.push(digits.slice(i, i + 3))
    i += 3
  }
  const rest = digits.slice(i)
  if (rest.length === 4) groups.push(rest.slice(0, 2), rest.slice(2))
  else if (rest.length > 0) groups.push(rest)
  return groups
}

/** Only the digits count: spaces, dashes and other separators are ignored. */
export function digitsOnly(text: string): string {
  return text.replace(/\D/g, '')
}

/** The order of layouts across the run: balanced and shuffled. */
export function planLayouts(): Layout[] {
  return shuffle([...Array<Layout>(TRIALS_PER_LAYOUT).fill('ungrouped'), ...Array<Layout>(TRIALS_PER_LAYOUT).fill('grouped')])
}

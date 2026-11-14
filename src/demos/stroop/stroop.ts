import { shuffle } from '../../lib/stats'

/**
 * Four inks on the dark ink panel (#1c2427). Chosen by simulating
 * protanopia, deuteranopia and tritanopia (Machado et al. 2009 matrices):
 * every pair stays at least 17 OKLab units apart in all three, and each
 * ink has at least 5.1:1 contrast with the panel. Blue and red have the
 * same lightness, so the set does not work without colour vision.
 */
export const INKS = [
  { id: 'white', name: 'White', hex: '#ffffff', key: '1' },
  { id: 'yellow', name: 'Yellow', hex: '#ffcc00', key: '2' },
  { id: 'blue', name: 'Blue', hex: '#4da3ff', key: '3' },
  { id: 'red', name: 'Red', hex: '#ff5a4f', key: '4' },
] as const

export const PANEL = '#1c2427'

export type InkId = (typeof INKS)[number]['id']
export type Condition = 'neutral' | 'matching' | 'conflicting'

export const PER_CONDITION = 12

export type PlannedTrial = { condition: Condition; ink: InkId; word: string }

export type StroopTrial = {
  trial: number
  condition: 'XXXX' | 'Matching word' | 'Conflicting word'
  word: string
  ink: string
  answer: string
  correct: boolean
  timeMs: number
}

export const conditionLabel = {
  neutral: 'XXXX',
  matching: 'Matching word',
  conflicting: 'Conflicting word',
} as const satisfies Record<Condition, StroopTrial['condition']>

export function inkOf(id: InkId) {
  return INKS.find((i) => i.id === id) ?? INKS[0]
}

/** 12 trials per condition, each ink equally often, shuffled together. */
export function planTrials(): PlannedTrial[] {
  const trials: PlannedTrial[] = []
  for (let i = 0; i < PER_CONDITION; i++) {
    const ink = INKS[i % INKS.length]!
    trials.push({ condition: 'neutral', ink: ink.id, word: 'XXXX' })
    trials.push({ condition: 'matching', ink: ink.id, word: ink.name.toUpperCase() })
    // A conflicting word: any of the other three colour names.
    const others = INKS.filter((o) => o.id !== ink.id)
    const word = others[Math.floor(i / INKS.length) % others.length]!
    trials.push({ condition: 'conflicting', ink: ink.id, word: word.name.toUpperCase() })
  }
  return shuffle(trials)
}

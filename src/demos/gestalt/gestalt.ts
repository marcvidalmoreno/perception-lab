/** Slider values, each 0–100. */
export type Settings = {
  proximity: number
  colour: number
  enclosure: number
}

export type Reading = 'pairs of columns' | 'rows' | 'two bands' | 'no groups' | 'something else'

export const READINGS: readonly Reading[] = ['pairs of columns', 'rows', 'two bands', 'no groups', 'something else']

export type GestaltTrial = Settings & {
  trial: number
  youSaw: Reading
  likely: Reading
}

export const COLS = 8
export const ROWS = 4

export const PRESETS: readonly { label: string; settings: Settings }[] = [
  { label: 'Even grid', settings: { proximity: 0, colour: 0, enclosure: 0 } },
  { label: 'Proximity only', settings: { proximity: 80, colour: 0, enclosure: 0 } },
  { label: 'Colour only', settings: { proximity: 0, colour: 90, enclosure: 0 } },
  { label: 'Enclosure only', settings: { proximity: 0, colour: 0, enclosure: 80 } },
  { label: 'Proximity vs colour', settings: { proximity: 60, colour: 80, enclosure: 0 } },
  { label: 'Enclosure vs proximity', settings: { proximity: 70, colour: 0, enclosure: 70 } },
]

/**
 * A rough guess at what most people report, for comparison with your own
 * answer. The weights are a teaching heuristic, not a fitted model:
 * common region tends to beat proximity (Palmer, 1992) and colour
 * similarity tends to be the weakest of the three at equal strength.
 */
export function likelyReading({ proximity, colour, enclosure }: Settings): { reading: Reading; contest?: Reading } {
  const scores: [Reading, number][] = [
    ['pairs of columns', proximity / 100],
    ['rows', (colour / 100) * 0.85],
    ['two bands', (enclosure / 100) * 1.15],
  ]
  scores.sort((a, b) => b[1] - a[1])
  const [first, second] = scores as [[Reading, number], [Reading, number]]
  if (first[1] < 0.15) return { reading: 'no groups' }
  if (first[1] - second[1] < 0.12 && second[1] >= 0.15) return { reading: first[0], contest: second[0] }
  return { reading: first[0] }
}

export function describeReading(reading: Reading): string {
  switch (reading) {
    case 'pairs of columns':
      return 'four vertical pairs of columns'
    case 'rows':
      return 'horizontal rows, alternating in colour'
    case 'two bands':
      return 'two horizontal bands, each a box of two rows'
    case 'no groups':
      return 'an even grid: no groups stand out'
    case 'something else':
      return 'something else'
  }
}

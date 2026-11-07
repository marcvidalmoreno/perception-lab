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
 * A factual description of what is drawn, for the caption and the SVG's
 * text alternative. It says what is on screen, never what you "should" see:
 * the demo records your own answers instead of predicting them.
 */
export function describeSettings({ proximity, colour, enclosure }: Settings): string {
  const parts = [
    proximity === 0 ? 'columns evenly spaced' : `columns pulled into pairs (${proximity} of 100)`,
    colour === 0 ? 'all rows the same colour' : `every other row recoloured (${colour} of 100)`,
    enclosure === 0 ? 'no boxes' : `a box around each pair of rows (${enclosure} of 100)`,
  ]
  return `32 dots in 4 rows of 8: ${parts.join(', ')}.`
}

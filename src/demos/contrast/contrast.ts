import { contrastRatio, grey, relativeLuminance, type Rgb } from '../../lib/contrast'
import { shuffle } from '../../lib/stats'

export type Background = {
  id: string
  name: string
  rgb: Rgb
}

/** The surround of the comparison square: a mid grey, the same for every trial. */
export const NEUTRAL: Rgb = grey(128)

/**
 * Backgrounds for the target, from black to white plus two colours. The
 * mid grey equals the neutral surround, so that trial is a control: both
 * squares sit on the same background.
 */
export const BACKGROUNDS = [
  { id: 'black', name: 'Black', rgb: grey(0) },
  { id: 'dark', name: 'Dark grey', rgb: grey(64) },
  { id: 'mid', name: 'Mid grey', rgb: grey(128) },
  { id: 'light', name: 'Light grey', rgb: grey(192) },
  { id: 'white', name: 'White', rgb: grey(255) },
  { id: 'blue', name: 'Deep blue', rgb: [28, 52, 140] },
  { id: 'yellow', name: 'Yellow', rgb: [240, 205, 60] },
] as const satisfies readonly Background[]

/** True greys of the target square (8-bit levels), so the right answer isn't always the same. */
export const TARGET_LEVELS = [112, 128, 144] as const

export type Condition = {
  background: Background
  target: number
}

export type ContrastTrial = {
  trial: number
  background: string
  backgroundLuminance: number
  trueGrey: number
  chosenGrey: number
  /** Chosen minus true, in 8-bit levels: positive means you picked a lighter grey. */
  error: number
  /** Size of the error, whatever its direction. */
  absError: number
  /** WCAG contrast ratio between the target and its background. */
  ratio: number
}

/** One round: every background once, in random order, with the target greys spread across it. */
export function makeRound(): Condition[] {
  const targets = shuffle(TARGET_LEVELS)
  return shuffle(BACKGROUNDS).map((background, i) => ({
    background,
    target: targets[i % targets.length]!,
  }))
}

/** A random starting level for the comparison, at least 24 levels away from the truth. */
export function startLevel(target: number): number {
  for (;;) {
    const level = 40 + Math.floor(Math.random() * 176) // 40–215
    if (Math.abs(level - target) >= 24) return level
  }
}

export function toTrial(trial: number, condition: Condition, chosenGrey: number): ContrastTrial {
  const error = chosenGrey - condition.target
  return {
    trial,
    background: condition.background.name,
    backgroundLuminance: relativeLuminance(condition.background.rgb),
    trueGrey: condition.target,
    chosenGrey,
    error,
    absError: Math.abs(error),
    ratio: contrastRatio(grey(condition.target), condition.background.rgb),
  }
}

/** "+12", "−8", "0": a signed number with a real minus sign. */
export function signed(value: number, digits = 0): string {
  const text = Math.abs(value).toFixed(digits)
  if (Number(text) === 0) return text
  return value > 0 ? `+${text}` : `−${text}`
}

export const css = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`

import { shuffle } from '../../lib/stats'

export const VIEW = { width: 800, height: 500 } as const

/** Milliseconds. */
export const BEFORE_MIN = 2000
export const BEFORE_MAX = 3500
export const SPLASH_MS = 450
export const FADE_MS = 9000
/** After this long without an answer, the trial counts as missed and the change is shown. */
export const TIMEOUT_MS = 13000

export type ChangeId =
  | 'revenue'
  | 'orders'
  | 'refunds'
  | 'uptime'
  | 'chart'
  | 'title'
  | 'sync'
  | 'avatar'
  | 'nav'
  | 'status'
  | 'amount'
  | 'footer'

export type Interest = 'central' | 'marginal'

export type Change = {
  id: ChangeId
  /** How it's named in the "what changed?" list. */
  label: string
  interest: Interest
  before: string
  after: string
  /** Bounding box in scene units: x, y, width, height. Used for the reveal outline and to keep mudsplashes off it. */
  box: readonly [number, number, number, number]
}

/**
 * Twelve possible changes. "Central" and "marginal" are this demo's own
 * judgement of what a dashboard user looks at first (Rensink et al. asked
 * observers to rate it); the page says so.
 */
export const CHANGES: readonly Change[] = [
  { id: 'revenue', label: 'Revenue figure', interest: 'central', before: '€48.2k', after: '€52.9k', box: [170, 100, 140, 80] },
  { id: 'orders', label: 'Orders figure', interest: 'central', before: '1,284', after: '1,862', box: [322, 100, 140, 80] },
  { id: 'refunds', label: 'Refunds figure', interest: 'central', before: '36', after: '63', box: [474, 100, 140, 80] },
  { id: 'uptime', label: 'Uptime figure', interest: 'central', before: '99.2%', after: '97.4%', box: [626, 100, 154, 80] },
  { id: 'chart', label: 'A bar in the chart', interest: 'central', before: 'Thursday: 62 orders', after: 'Thursday: 98 orders', box: [170, 196, 300, 190] },
  { id: 'title', label: 'Page title', interest: 'central', before: 'Overview', after: 'Summary', box: [166, 58, 160, 34] },
  { id: 'sync', label: 'Last sync time', interest: 'marginal', before: '09:41', after: '10:17', box: [600, 12, 140, 26] },
  { id: 'avatar', label: 'Account initials', interest: 'marginal', before: 'JD', after: 'JB', box: [752, 6, 38, 38] },
  { id: 'nav', label: 'A menu item', interest: 'marginal', before: 'Reports', after: 'Analytics', box: [12, 182, 130, 30] },
  { id: 'status', label: 'A status in the table', interest: 'marginal', before: 'Paid', after: 'Pending', box: [482, 300, 298, 30] },
  { id: 'amount', label: 'An amount in the table', interest: 'marginal', before: '€86', after: '€68', box: [482, 336, 298, 30] },
  { id: 'footer', label: 'Footer date and time', interest: 'marginal', before: '14 Nov, 09:41', after: '14 Nov, 08:41', box: [166, 462, 320, 26] },
]

export type Technique = 'sudden' | 'mudsplash' | 'fade'

export const techniqueLabel = { sudden: 'Sudden', mudsplash: 'Mudsplash', fade: 'Slow fade' } as const

export type Splash = { x: number; y: number; r: number }

export type PlannedTrial = {
  change: Change
  technique: Technique
  beforeMs: number
  splashes: Splash[]
}

export type Outcome = 'Found' | 'Wrong part' | 'Not sure' | 'Missed'

export type ChangeTrial = {
  trial: number
  technique: (typeof techniqueLabel)[Technique]
  change: string
  interest: 'Central' | 'Marginal'
  outcome: Outcome
  /** Seconds from the start of the change to pressing "I see it"; null when missed. */
  seconds: number | null
}

function overlaps(s: Splash, [x, y, w, h]: Change['box']): boolean {
  const pad = 14
  return s.x + s.r > x - pad && s.x - s.r < x + w + pad && s.y + s.r > y - pad && s.y - s.r < y + h + pad
}

/** Seven blobs spread over the scene, none touching the element that changes. */
function splashesFor(change: Change): Splash[] {
  const splashes: Splash[] = []
  for (let tries = 0; splashes.length < 7 && tries < 500; tries++) {
    const s = { x: 30 + Math.random() * (VIEW.width - 60), y: 30 + Math.random() * (VIEW.height - 60), r: 12 + Math.random() * 12 }
    if (!overlaps(s, change.box)) splashes.push(s)
  }
  return splashes
}

/** Each change once; each technique gets two central and two marginal changes. */
export function planTrials(): PlannedTrial[] {
  const techniques: Technique[] = ['sudden', 'sudden', 'mudsplash', 'mudsplash', 'fade', 'fade']
  const assign = (interest: Interest) =>
    shuffle(CHANGES.filter((c) => c.interest === interest)).map((change, i) => ({
      change,
      technique: techniques[i]!,
      beforeMs: BEFORE_MIN + Math.random() * (BEFORE_MAX - BEFORE_MIN),
      splashes: splashesFor(change),
    }))
  return shuffle([...assign('central'), ...assign('marginal')])
}

/**
 * WCAG 2.x contrast maths, written straight from the definitions in
 * WCAG 2.2 (https://www.w3.org/TR/WCAG22/#dfn-relative-luminance and
 * #dfn-contrast-ratio). Pure functions, no DOM, so they are easy to test.
 */

/** An 8-bit sRGB colour: red, green, blue, each 0–255. A tuple, not an object. */
export type Rgb = readonly [r: number, g: number, b: number]

/** A template literal type: any string that starts with "#". */
export type Hex = `#${string}`

const clamp8 = (v: number) => Math.min(255, Math.max(0, Math.round(v)))

/** A neutral grey: the same level in all three channels. */
export function grey(level: number): Rgb {
  const v = clamp8(level)
  return [v, v, v]
}

export function toHex([r, g, b]: Rgb): Hex {
  return `#${[r, g, b].map((v) => clamp8(v).toString(16).padStart(2, '0')).join('')}`
}

/** Parses "#rrggbb" (what <input type="color"> gives). Returns undefined for anything else. */
export function fromHex(hex: string): Rgb | undefined {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!match) return undefined
  return [parseInt(match[1]!, 16), parseInt(match[2]!, 16), parseInt(match[3]!, 16)]
}

/** One channel, 0–255, from gamma-encoded sRGB to linear light (WCAG 2.2 uses 0.04045). */
function linearise(channel8: number): number {
  const c = channel8 / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance: 0 for darkest black, 1 for lightest white. */
export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b)
}

/** WCAG contrast ratio (L1 + 0.05) / (L2 + 0.05), lighter over darker: 1 to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la]
  return (lighter + 0.05) / (darker + 0.05)
}

export type Threshold = {
  id: string
  level: 'AA' | 'AAA'
  criterion: string
  /** What the threshold applies to, in plain words. */
  appliesTo: string
  ratio: number
}

/**
 * The WCAG 2.2 thresholds (SC 1.4.3, 1.4.6, 1.4.11). Large text is at
 * least 18 point, or 14 point bold.
 * `as const satisfies` checks every entry against Threshold while keeping
 * the literal values (so `id` is a union of the exact strings).
 */
export const THRESHOLDS = [
  { id: 'aa-text', level: 'AA', criterion: '1.4.3', appliesTo: 'Normal text', ratio: 4.5 },
  { id: 'aa-large', level: 'AA', criterion: '1.4.3', appliesTo: 'Large text', ratio: 3 },
  { id: 'aa-ui', level: 'AA', criterion: '1.4.11', appliesTo: 'UI components and graphics', ratio: 3 },
  { id: 'aaa-text', level: 'AAA', criterion: '1.4.6', appliesTo: 'Normal text', ratio: 7 },
  { id: 'aaa-large', level: 'AAA', criterion: '1.4.6', appliesTo: 'Large text', ratio: 4.5 },
] as const satisfies readonly Threshold[]

/**
 * WCAG says not to round before comparing: 4.499:1 does not meet 4.5:1.
 * So compare the raw ratio, and only round for display.
 */
export function passes(ratio: number, threshold: number): boolean {
  return ratio >= threshold
}

/**
 * Display a ratio without ever rounding a fail up to a pass: truncate to
 * two decimals (4.499 → "4.49:1", not "4.50:1").
 */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`
}

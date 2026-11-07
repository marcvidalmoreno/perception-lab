import { useId, useState } from 'react'
import { Button } from '../../components/Button'
import {
  THRESHOLDS,
  contrastRatio,
  formatRatio,
  fromHex,
  passes,
  relativeLuminance,
  type Hex,
  type Rgb,
} from '../../lib/contrast'

export type Pair = { text: Hex; background: Hex }

type Preset = { label: string; pair: Pair }

type ContrastCheckerProps = {
  /** Named colour pairs offered as one-click buttons; the first is the starting pair. */
  presets: readonly [Preset, ...Preset[]]
}

/** Pass or fail, as an icon with a shape (tick or cross) next to the word. Never colour alone. */
function Verdict({ ok }: { ok: boolean }) {
  return (
    <span className={`inline-flex w-20 shrink-0 items-center gap-1.5 font-semibold ${ok ? 'text-accent' : 'text-warm'}`}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
        {ok ? <path d="M3 8.5l3.2 3L13 4.5" /> : <path d="M4 4l8 8M12 4l-8 8" />}
      </svg>
      {ok ? 'Passes' : 'Fails'}
    </span>
  )
}

type ColourFieldProps = {
  label: string
  value: Hex
  onChange: (value: Hex) => void
}

function ColourField({ label, value, onChange }: ColourFieldProps) {
  const id = useId()
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value as Hex)}
        className="h-10 w-14 cursor-pointer rounded-md border border-edge bg-surface p-1"
      />
      <label htmlFor={id}>
        <span className="block font-medium">{label}</span>
        <span className="font-mono text-sm text-muted">{value}</span>
      </label>
    </div>
  )
}

/**
 * A live WCAG 2.2 contrast check of one text/background pair, with the
 * maths shown step by step and every threshold labelled in words.
 */
export function ContrastChecker({ presets }: ContrastCheckerProps) {
  const [pair, setPair] = useState<Pair>(presets[0].pair)

  // Derived values: recomputed each render from state, never stored in state.
  const text: Rgb = fromHex(pair.text) ?? [0, 0, 0]
  const background: Rgb = fromHex(pair.background) ?? [255, 255, 255]
  const lText = relativeLuminance(text)
  const lBackground = relativeLuminance(background)
  const ratio = contrastRatio(text, background)
  const [lighter, darker] = lText >= lBackground ? [lText, lBackground] : [lBackground, lText]

  return (
    <div className="grid gap-6 rounded-lg border border-line bg-surface p-5 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <ColourField label="Text colour" value={pair.text} onChange={(t) => setPair((p) => ({ ...p, text: t }))} />
          <ColourField
            label="Background colour"
            value={pair.background}
            onChange={(b) => setPair((p) => ({ ...p, background: b }))}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="px-3 py-1 text-sm"
            onClick={() => setPair((p) => ({ text: p.background, background: p.text }))}
          >
            Swap colours
          </Button>
          {presets.map((preset) => (
            <Button key={preset.label} variant="secondary" className="px-3 py-1 text-sm" onClick={() => setPair(preset.pair)}>
              {preset.label}
            </Button>
          ))}
        </div>

        <div
          className="space-y-3 rounded-md p-5 ring-1 ring-line"
          style={{ color: pair.text, background: pair.background }}
        >
          <p>Normal text, 16 px. Contrast is a ratio of two luminances.</p>
          <p className="text-[1.5rem] leading-tight">Large text, 24 px (18 pt)</p>
          <p>
            <span className="inline-block rounded-md border-2 px-3 py-1" style={{ borderColor: pair.text }}>
              A button outline
            </span>
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-sm text-muted">Contrast ratio</p>
          <p className="text-3xl font-semibold tabular-nums" aria-live="polite">
            {formatRatio(ratio)}
          </p>
          <p className="mt-2 font-mono text-sm text-muted">
            ({lighter.toFixed(3)} + 0.05) ÷ ({darker.toFixed(3)} + 0.05)
          </p>
          <p className="mt-1 text-sm text-muted">
            Relative luminance: text {lText.toFixed(3)}, background {lBackground.toFixed(3)}. The lighter one goes on
            top.
          </p>
        </div>

        <ul className="space-y-2" aria-label="WCAG 2.2 thresholds">
          {THRESHOLDS.map((t) => (
            <li key={t.id} className="flex items-baseline gap-3">
              <Verdict ok={passes(ratio, t.ratio)} />
              <span>
                <strong className="font-semibold">{t.level}</strong> · {t.appliesTo}: needs {t.ratio}:1{' '}
                <span className="text-sm text-muted">(SC {t.criterion})</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="text-sm text-muted">
          WCAG says not to round before comparing: 4.499:1 does not meet 4.5:1. This page cuts ratios to two decimals
          instead of rounding, so a fail never shows as a pass.
        </p>
      </div>
    </div>
  )
}

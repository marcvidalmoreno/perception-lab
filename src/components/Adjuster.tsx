import { useId, type FormEvent } from 'react'
import { Button } from './Button'

type AdjusterProps = {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
  /** What a screen reader announces for the value, e.g. "Level 128 of 255". */
  valueText: (value: number) => string
  /** Words under the two ends of the slider. */
  ends: readonly [low: string, high: string]
  /** Fine-step buttons, e.g. [-8, -1, 1, 8] in slider units. */
  steps: readonly number[]
  /** Accessible name of a step button, e.g. "Darker by 8". */
  stepLabel: (step: number) => string
  /** Visible text on a step button. */
  stepText: (step: number) => string
  hint: string
  submitLabel: string
  onSubmit: () => void
  /** Focus the slider on mount: only after the visitor has acted, never on first page load. */
  autoFocus?: boolean
}

/**
 * A slider with fine-step buttons and a submit, for "adjust until it looks
 * the same" tasks (the method of adjustment). Controlled: the parent owns
 * the value. Used by the contrast matcher and the optical alignment demo.
 */
export function Adjuster({
  label,
  min,
  max,
  step,
  value,
  onChange,
  valueText,
  ends,
  steps,
  stepLabel,
  stepText,
  hint,
  submitLabel,
  onSubmit,
  autoFocus = false,
}: AdjusterProps) {
  const id = useId()
  const clamp = (v: number) => Math.min(max, Math.max(min, v))

  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          autoFocus={autoFocus}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-valuetext={valueText(value)}
          aria-describedby={`${id}-hint`}
          className="w-full accent-accent"
        />
        <div aria-hidden="true" className="flex justify-between text-sm text-muted">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      </div>

      <div role="group" aria-label="Fine steps" className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <Button
            key={s}
            variant="secondary"
            className="min-w-12 px-3 py-1 text-sm tabular-nums"
            // Round to the slider's step so repeated nudges never drift into 0.30000000000000004.
            onClick={() => onChange(clamp(Math.round((value + s) / step) * step))}
            aria-label={stepLabel(s)}
          >
            {stepText(s)}
          </Button>
        ))}
      </div>

      <Button type="submit" className="w-full">
        {submitLabel}
      </Button>
    </form>
  )
}

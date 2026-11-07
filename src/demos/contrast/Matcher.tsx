import { useId, useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { grey, type Rgb } from '../../lib/contrast'
import { NEUTRAL, css, startLevel, type Condition } from './contrast'

type PanelProps = {
  label: string
  background: Rgb
  square: Rgb
}

/** A large coloured surround with a small grey square in its centre. */
function Panel({ label, background, square }: PanelProps) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="relative aspect-square w-full rounded-md ring-1 ring-line" style={{ background: css(background) }}>
        <div className="absolute inset-[34%] rounded-sm" style={{ background: css(square) }} />
      </div>
    </div>
  )
}

const STEPS = [-8, -1, 1, 8] as const

type MatcherProps = {
  condition: Condition
  /** Focus the slider on mount: true after the visitor has acted, never on first page load. */
  autoFocus: boolean
  onMatch: (level: number) => void
}

/**
 * One matching trial. The parent renders it with a new `key` for every
 * trial, so React throws the old instance away and this one starts with
 * fresh state: a new random starting grey, no reset code needed.
 */
export function Matcher({ condition, autoFocus, onMatch }: MatcherProps) {
  // Lazy initial state: the function runs once, on mount, not on every render.
  const [level, setLevel] = useState(() => startLevel(condition.target))
  const sliderId = useId()

  const nudge = (step: number) => setLevel((l) => Math.min(255, Math.max(0, l + step)))

  function submit(event: FormEvent) {
    event.preventDefault()
    onMatch(level)
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-6 rounded-lg border border-line bg-surface p-5 lg:grid-cols-[minmax(0,1fr)_18rem]"
    >
      <figure>
        <div className="grid grid-cols-2 gap-6">
          <Panel label="Target" background={condition.background.rgb} square={grey(condition.target)} />
          <Panel label="Your match" background={NEUTRAL} square={grey(level)} />
        </div>
        <figcaption className="mt-3 text-sm text-muted">
          Left: a grey square on {condition.background.name.toLowerCase()}. Right: your square on mid grey. Compare the
          two small squares, not the backgrounds.
        </figcaption>
      </figure>

      <div className="space-y-5 self-center">
        <div className="space-y-1">
          <label htmlFor={sliderId} className="font-medium">
            Lightness of your square
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={255}
            step={1}
            value={level}
            autoFocus={autoFocus}
            onChange={(event) => setLevel(Number(event.target.value))}
            aria-valuetext={`Level ${level} of 255`}
            aria-describedby={`${sliderId}-hint`}
            className="w-full accent-accent"
          />
          <div aria-hidden="true" className="flex justify-between text-sm text-muted">
            <span>Darker</span>
            <span>Lighter</span>
          </div>
          <p id={`${sliderId}-hint`} className="text-sm text-muted">
            Drag, or use the arrow keys. Look back and forth; there&rsquo;s no time limit.
          </p>
        </div>

        <div role="group" aria-label="Fine steps" className="flex flex-wrap gap-2">
          {STEPS.map((step) => (
            <Button
              key={step}
              variant="secondary"
              className="min-w-12 px-3 py-1 text-sm tabular-nums"
              onClick={() => nudge(step)}
              aria-label={`${step < 0 ? 'Darker' : 'Lighter'} by ${Math.abs(step)}`}
            >
              {step < 0 ? `−${-step}` : `+${step}`}
            </Button>
          ))}
        </div>

        <Button type="submit" className="w-full">
          They look the same
        </Button>
      </div>
    </form>
  )
}

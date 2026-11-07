import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { useTrials } from '../../hooks/useTrials'
import {
  COLS,
  PRESETS,
  READINGS,
  ROWS,
  describeSettings,
  type GestaltTrial,
  type Reading,
  type Settings,
} from './gestalt'

const GOAL = 4

const col = resultColumns<GestaltTrial>()
const columns = col.columns([
  col.accessor('trial', { header: '#' }),
  col.accessor('proximity', { header: 'Proximity' }),
  col.accessor('colour', { header: 'Colour' }),
  col.accessor('enclosure', { header: 'Enclosure' }),
  col.accessor('youSaw', { header: 'You saw' }),
])

const summaries: Summary<GestaltTrial>[] = (['proximity', 'colour', 'enclosure'] as const).map((key) => ({
  column: key,
  values: (rows) => rows.map((r) => r[key]),
  format: (v) => `${Math.round(v)}`,
}))

// Drawing geometry, in SVG units.
const VIEW = { width: 640, height: 300 }
const STEP = 64
const ROW_STEP = 56
const R = 10

function columnXs(proximity: number): number[] {
  const p = proximity / 100
  const inside = STEP * (1 - 0.5 * p) // distance within a pair
  const between = STEP * (1 + 0.8 * p) // distance between pairs
  const xs = [0]
  for (let i = 1; i < COLS; i++) xs.push(xs[i - 1]! + (i % 2 === 1 ? inside : between))
  const offset = (VIEW.width - xs[xs.length - 1]!) / 2
  return xs.map((x) => x + offset)
}

const rowYs = Array.from({ length: ROWS }, (_, i) => (VIEW.height - (ROWS - 1) * ROW_STEP) / 2 + i * ROW_STEP)

type SliderProps = {
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
}

/** A labelled range input. Controlled: the parent owns the value. */
function Slider({ label, hint, value, onChange }: SliderProps) {
  const id = useId()
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="tabular-nums text-muted">
          {value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(Number(event.target.value))}
        aria-describedby={`${id}-hint`}
        className="w-full accent-accent"
      />
      <p id={`${id}-hint`} className="text-sm text-muted">
        {hint}
      </p>
    </div>
  )
}

export function GestaltDemo() {
  const [settings, setSettings] = useState<Settings>({ proximity: 0, colour: 0, enclosure: 0 })
  const [answer, setAnswer] = useState<Reading | null>(null)
  const { trials, add, reset } = useTrials<GestaltTrial>()
  const answerName = useId()

  // Derived on every render: cheap, so no useMemo needed.
  const xs = columnXs(settings.proximity)
  const description = describeSettings(settings)

  const set = (key: keyof Settings) => (value: number) => setSettings((s) => ({ ...s, [key]: value }))

  function record(event: FormEvent) {
    event.preventDefault()
    if (!answer) return
    add({ trial: trials.length + 1, ...settings, youSaw: answer })
    setAnswer(null)
  }

  const finished = trials.length >= GOAL

  let status: string
  if (trials.length === 0) status = `Move the sliders or pick a preset, then record what you see. Aim for ${GOAL} observations.`
  else if (!finished) status = `${trials.length} of ${GOAL} observations recorded.`
  else status = `Done: ${trials.length} observations recorded. Compare them in the table below, or keep exploring.`

  const enclosureOpacity = settings.enclosure / 100
  const bandPad = 26 // horizontal padding of the boxes
  const bandPadY = 18 // vertical padding: leaves a clear gap between the two boxes

  return (
    <DemoPage
      eyebrow="Demo 3 · Grouping"
      title="Gestalt grouping"
      intro={
        <>
          <p>
            Gestalt grouping principles describe which elements we see as belonging together. Max Wertheimer set them
            out in 1923, and researchers have been measuring them, and adding new ones, ever since.
          </p>
          <p>
            The same 32 dots can read as columns, rows or boxes depending on spacing, colour and enclosure. Move the
            sliders and record what you see.
          </p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <p role="status" className="text-muted">
          {status}
        </p>

        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem] lg:grid-cols-[minmax(0,1fr)_20rem]">
          <figure className="self-start rounded-lg border border-line bg-surface p-4">
            <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-auto w-full" role="img" aria-label={description}>
              {[0, 2].map((row) => (
                <rect
                  key={row}
                  x={xs[0]! - bandPad}
                  y={rowYs[row]! - bandPadY}
                  width={xs[xs.length - 1]! - xs[0]! + bandPad * 2}
                  height={ROW_STEP + bandPadY * 2}
                  rx={14}
                  className="fill-sunken stroke-edge"
                  strokeWidth={2}
                  style={{ opacity: enclosureOpacity, transition: 'opacity 150ms' }}
                />
              ))}
              {rowYs.map((y, row) =>
                xs.map((x, c) => (
                  <circle
                    key={`${row}-${c}`}
                    cx={x}
                    cy={y}
                    r={R}
                    style={{
                      fill:
                        row % 2 === 1
                          ? `color-mix(in oklab, var(--color-data-2) ${settings.colour}%, var(--color-data-1))`
                          : 'var(--color-data-1)',
                      transition: 'cx 150ms, fill 150ms',
                    }}
                  />
                )),
              )}
            </svg>
            <figcaption className="mt-3 text-sm text-muted">{description}</figcaption>
          </figure>

          <div className="space-y-5 rounded-lg border border-line bg-surface p-5">
            <Slider
              label="Proximity"
              hint="Pulls columns together in pairs."
              value={settings.proximity}
              onChange={set('proximity')}
            />
            <Slider label="Colour" hint="Gives every other row a different colour." value={settings.colour} onChange={set('colour')} />
            <Slider
              label="Enclosure"
              hint="Draws a box around each pair of rows."
              value={settings.enclosure}
              onChange={set('enclosure')}
            />
            <fieldset>
              <legend className="font-medium">Presets</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    variant="secondary"
                    className="px-3 py-1 text-sm"
                    onClick={() => setSettings(preset.settings)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>

        <form onSubmit={record} className="rounded-lg border border-line bg-surface p-5">
          <fieldset>
            <legend className="font-medium">What do you see right now?</legend>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {READINGS.map((option) => (
                <label key={option} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={answerName}
                    value={option}
                    checked={answer === option}
                    onChange={() => setAnswer(option)}
                    className="size-4 accent-accent"
                  />
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!answer}>
              Record observation
            </Button>
            {trials.length > 0 && (
              <Button variant="secondary" onClick={reset}>
                Clear observations
              </Button>
            )}
          </div>
        </form>
      </Section>

      <Section title="Your observations" id="results">
        <ResultsTable
          caption="One row per observation: the slider values (0–100) and what you saw."
          data={trials}
          columns={columns}
          summaries={summaries}
        />
      </Section>

      <Notes
        science={
          <>
            <NoteHeading>The rules</NoteHeading>
            <p>
              Max Wertheimer described the grouping principles in 1923: proximity, similarity, uniform density, common
              fate, direction and good continuation, plus properties of the whole such as closure, equilibrium and
              symmetry. Each holds &ldquo;all else being equal&rdquo;: elements that are close together, look alike, or
              move the same way (common fate) tend to be seen as one group.
            </p>
            <p>
              Later research added principles. Stephen Palmer described <em>common region</em> in 1992: elements inside
              the same bounded area tend to be grouped together. Palmer and Rock (1994) described{' '}
              <em>element connectedness</em>: distinct elements that share a common border group together.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              The early Gestalt work was criticised for offering demonstrations backed by people&rsquo;s own reports.
              Measurement came later. Kubovy and colleagues showed dot lattices for 300&nbsp;ms and asked which way the
              dots were organised. From how often each answer came up they found the <em>pure distance law</em>:
              grouping by proximity depends only on the relative distances between dots in the competing
              organisations.
            </p>

            <NoteHeading>Where they hold, and where it&rsquo;s less clear</NoteHeading>
            <p>
              Principles combine and compete. Kubovy and van den Berg (2008) found that proximity and similarity
              combine additively. One principle can also win outright: the review notes that closure can dominate
              good continuation. Wagemans and colleagues describe proximity grouping as a probabilistic competition
              between possible organisations, not a fixed ranking of rules.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              The dots don&rsquo;t move, so common fate isn&rsquo;t tested, and the sliders change three cues on an
              arbitrary 0&ndash;100 scale, not measured distances or contrasts. Your answers are reports of what you
              saw, like the early demonstrations: the demo records them and doesn&rsquo;t predict what you will see.
            </p>
          </>
        }
        sources={[
          { label: 'Palmer (1992), Cognitive Psychology 24(3)', href: 'https://doi.org/10.1016/0010-0285(92)90014-S' },
          {
            label: 'Wagemans et al. (2012), Psychological Bulletin 138(6), a review of a century of Gestalt research',
            href: 'https://doi.org/10.1037/a0029333',
          },
          { label: 'Wagemans et al. (2012), open manuscript on PMC', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3482144/' },
        ]}
        ui={
          <>
            <p>Spacing, boxes and colour all tell people &ldquo;these belong together&rdquo;. Use them on purpose:</p>
            <NoteList>
              <li>
                Make the space between groups clearly larger than the space inside them. A label should sit closer to
                its own field than to the field above.
              </li>
              <li>
                Use a box or a background (common region) when spacing alone isn&rsquo;t clear, such as cards in a
                dense grid. Don&rsquo;t box everything: boxes inside boxes stop meaning anything.
              </li>
              <li>
                Give things that do the same job the same look, and things that differ a different one. A link styled
                like a heading will be read as one.
              </li>
              <li>
                If related items animate, animate them together (common fate), and respect{' '}
                <code>prefers-reduced-motion</code>.
              </li>
              <li>
                Check that your cues agree. When spacing says one thing and colour another, people may group the same
                screen differently, as your own answers here may show.
              </li>
            </NoteList>
            <p>
              Never let colour be the only signal: WCAG 1.4.1{' '}
              <a href="https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html" rel="noreferrer" target="_blank">
                Use of Color
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{' '}
              requires another visual cue, because not everyone can tell the colours apart.
            </p>
          </>
        }
        example="in a well-made form each label sits closer to its own field than to the field above, so it is clear which label belongs to which field. Cards, a box around an image, title and button, are common region at work."
      />
    </DemoPage>
  )
}

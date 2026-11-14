import { useState } from 'react'
import { Adjuster } from '../../components/Adjuster'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { DotPlot } from '../../components/DotPlot'
import { ResultsTable, resultColumns } from '../../components/ResultsTable'
import { useTrials } from '../../hooks/useTrials'
import {
  BOX_CENTRE,
  CENTRE_RANGE,
  CENTROID,
  MATERIAL_RATIO,
  SAME_AREA,
  SAME_WIDTH,
  SIZE_RANGE,
  VIEW,
  planTrials,
  taskLabel,
  type OpticalTrial,
  type PlannedTrial,
} from './optical'

const pct = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%`
const formatSetting = (task: OpticalTrial['task'], v: number) =>
  task === 'Circle vs square' ? `${v.toFixed(3)} × the side` : `${pct(v)} of its width`

const col = resultColumns<OpticalTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('task', { header: 'Task' }),
  col.accessor('size', { header: 'Shape size (units)' }),
  col.accessor('start', { header: 'Started at', cell: (info) => formatSetting(info.row.original.task, info.getValue()) }),
  col.accessor('setting', { header: 'Your setting', cell: (info) => formatSetting(info.row.original.task, info.getValue()) }),
])

type SceneProps = { trial: PlannedTrial; value: number }

/** Left: the fixed square. Right: the circle you size. Both centred on the same line. */
function SizeScene({ trial, value }: SceneProps) {
  const d = trial.size * value
  return (
    <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-auto w-full rounded-md bg-surface" role="img" aria-label="A dark square on the left and a dark circle on the right.">
      <rect x={110 - trial.size / 2} y={110 - trial.size / 2} width={trial.size} height={trial.size} className="fill-ink" />
      <circle cx={310} cy={110} r={d / 2} className="fill-ink" />
    </svg>
  )
}

/** A round play button; the triangle moves left and right inside it. */
function CentreScene({ trial, value }: SceneProps) {
  const w = trial.size
  const h = w * 1.15
  const r = w * 1.3
  const cx = VIEW.width / 2
  const cy = VIEW.height / 2
  // Bounding box centred at cx when value = 0; shifted right by value × w.
  const left = cx - w / 2 + value * w
  return (
    <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-auto w-full rounded-md bg-surface" role="img" aria-label="A round button with a play triangle inside it.">
      <circle cx={cx} cy={cy} r={r} className="fill-accent" />
      <polygon points={`${left},${cy - h / 2} ${left},${cy + h / 2} ${left + w},${cy}`} className="fill-white" />
    </svg>
  )
}

type TrialProps = {
  trial: PlannedTrial
  position: number
  total: number
  onDone: (value: number) => void
}

/** One adjustment. Rendered with a new key per trial, so its state starts fresh. */
function OpticalTrialView({ trial, position, total, onDone }: TrialProps) {
  const [value, setValue] = useState(trial.start)
  const size = trial.task === 'size'
  const range = size ? SIZE_RANGE : CENTRE_RANGE

  return (
    <div className="grid gap-6 rounded-lg border border-line bg-surface p-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <figure>
        <p className="mb-2 text-sm font-medium">
          {position} of {total}: {size ? 'make the circle look as big as the square' : 'make the triangle look centred in the circle'}
        </p>
        <div className="rounded-md ring-1 ring-line">{size ? <SizeScene trial={trial} value={value} /> : <CentreScene trial={trial} value={value} />}</div>
        <figcaption className="mt-3 text-sm text-muted">
          {size
            ? 'Judge the overall size, the way you would for two icons in a toolbar. There’s no right answer to aim for: set what looks equal to you.'
            : 'Judge it as you would a play button in a video player. Set what looks centred to you, not what you think is mathematically centred.'}
        </figcaption>
      </figure>
      <div className="self-center">
        <Adjuster
          label={size ? 'Size of the circle' : 'Position of the triangle'}
          min={range.min}
          max={range.max}
          step={range.step}
          value={value}
          onChange={setValue}
          valueText={(v) => (size ? `Circle ${Math.round(v * 100)}% of the square's side` : `Triangle shifted ${pct(v)} of its width`)}
          ends={size ? ['Smaller', 'Bigger'] : ['Left', 'Right']}
          steps={[-0.02, -0.005, 0.005, 0.02]}
          stepLabel={(s) => `${size ? (s < 0 ? 'Smaller' : 'Bigger') : s < 0 ? 'Left' : 'Right'} by a ${Math.abs(s) > 0.01 ? 'larger' : 'small'} step`}
          stepText={(s) => (s < 0 ? (Math.abs(s) > 0.01 ? '−−' : '−') : Math.abs(s) > 0.01 ? '++' : '+')}
          hint="Drag, or use the arrow keys. Look away and back if you get used to it."
          submitLabel={size ? 'They look the same size' : 'It looks centred'}
          onSubmit={() => onDone(value)}
          autoFocus
        />
      </div>
    </div>
  )
}

export function OpticalDemo() {
  const [plan, setPlan] = useState<PlannedTrial[]>(planTrials)
  const [started, setStarted] = useState(false)
  const { trials, add, reset } = useTrials<OpticalTrial>()

  const current = started ? plan[trials.length] : undefined
  const finished = started && trials.length >= plan.length

  function done(value: number) {
    if (!current) return
    add({ trial: trials.length + 1, task: taskLabel[current.task], size: current.size, start: current.start, setting: value })
  }

  function again() {
    reset()
    setPlan(planTrials())
    setStarted(true)
  }

  const sizes = trials.filter((t) => t.task === 'Circle vs square').map((t) => t.setting)
  const offsets = trials.filter((t) => t.task === 'Play icon in a circle').map((t) => t.setting)

  let status: string
  if (!started) status = `${plan.length} adjustments, no time limit, about two minutes.`
  else if (!finished) status = `Adjustment ${trials.length + 1} of ${plan.length}.`
  else status = 'Done. Compare your settings with the metric references below.'

  return (
    <DemoPage
      demo="/optical-alignment"
      title="Optical vs metric alignment"
      intro={
        <>
          <p>
            Equal by the numbers doesn&rsquo;t always look equal. A circle as wide as a square can look smaller; a play
            triangle centred by its bounding box can look off-centre. Designers correct for this by eye, and icon grids
            build the corrections in.
          </p>
          <p>Adjust a circle until it looks as big as a square, and a play icon until it looks centred. Three of each.</p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <p role="status" className="text-muted">
          {status}
        </p>
        {!started && <Button onClick={() => setStarted(true)}>Start</Button>}
        {current && (
          <OpticalTrialView key={trials.length} trial={current} position={trials.length + 1} total={plan.length} onDone={done} />
        )}
        {finished && (
          <Button variant="secondary" autoFocus onClick={again}>
            Run again
          </Button>
        )}
      </Section>

      <Section title="Your results" id="results">
        <DotPlot
          categories={[{ key: 'size', label: 'Circle diameter ÷ square side', values: sizes, pointLabels: sizes.map((v) => `${v.toFixed(3)} × the side`) }]}
          yLabel="Diameter ÷ side"
          description="The circle sizes you set to look as big as the square, as a multiple of the square's side, against three references."
          formatY={(v) => v.toFixed(2)}
          fromZero={false}
          references={[
            { value: SAME_WIDTH, label: 'Same width (1.00)' },
            { value: MATERIAL_RATIO, label: 'Material icon keylines (1.11)' },
            { value: SAME_AREA, label: 'Same area (1.13)' },
          ]}
        />
        <DotPlot
          categories={[{ key: 'centre', label: 'Triangle shift', values: offsets, pointLabels: offsets.map((v) => `${pct(v)} of its width`), accent: true }]}
          yLabel="Shift right, share of width"
          description="How far right of its bounding-box centre you placed the triangle to look centred, against two geometric references."
          formatY={(v) => pct(v)}
          fromZero={false}
          references={[
            { value: BOX_CENTRE, label: 'Bounding box centred (0%)' },
            { value: CENTROID, label: 'Centroid centred (+16.7%)' },
          ]}
        />
        <ResultsTable caption="One row per adjustment. The references are geometry, not predictions of what you should see." data={trials} columns={columns} />
      </Section>

      <Notes
        science={
          <>
            <NoteHeading>The rule</NoteHeading>
            <p>
              Perceived size and position don&rsquo;t follow the measurements. Krider, Raghubir and Krishna (2001)
              asked whether a square looks larger or smaller than a circle, and proposed that people compare two
              shapes on one salient dimension first, then adjust too little for the second. Which dimension is salient
              depends on the shapes and their context, so a single linear dimension can wrongly dominate a judgement of
              area.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Their model of how people compare areas starts from buyers&rsquo; questions: does a square look larger
              or smaller than a circle, and how much smaller does an 8-inch pizza look than a 10-inch one? This demo
              uses the method of adjustment instead: you change one shape until it matches the other.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              The evidence here is thinner than for the other demos. For the perceived centre of a triangle, such as a
              play icon, I found no peer-reviewed study I could read, so the two lines on that chart are geometry (the
              bounding box and the centroid), not predictions. What is well documented is design practice: Material
              Design&rsquo;s icon grid gives a circle a 20 dp keyline and a square 18 dp, so that core shapes keep
              consistent visual proportions.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              Three adjustments per task, on plain shapes, at the size your screen draws them. Your settings describe
              your eyes on this screen today; designers make these calls at the real size, in context.
            </p>
          </>
        }
        sources={[
          { label: 'Krider, Raghubir & Krishna (2001), Marketing Science 20(4)', href: 'https://doi.org/10.1287/mksc.20.4.405.9756' },
          { label: 'Material Design 2: System icons, grid and keyline shapes', href: 'https://m2.material.io/design/iconography/system-icons.html' },
        ]}
        ui={
          <>
            <p>Align and size by eye, then make the correction part of the asset, so code can stay simple.</p>
            <NoteList>
              <li>
                Give round icons slightly more room than square ones in an icon set, as Material&rsquo;s keylines do,
                so they read as the same size.
              </li>
              <li>
                Nudge pointed shapes (play triangles, arrows, chevrons) towards their visual weight, then bake the
                offset into the SVG&rsquo;s artwork or viewBox. A centred element then centres correctly everywhere,
                with no magic margins in CSS.
              </li>
              <li>
                Check alignment at the real size and in context: a correction that looks right zoomed in can look wrong
                at 16 px.
              </li>
              <li>
                When text sits next to an icon, centre by appearance: cap height and the icon&rsquo;s visual mass, not
                the line box.
              </li>
            </NoteList>
          </>
        }
        example="Material Design’s 24 dp system icon grid draws a circle at 20 dp across and a square at 18 dp, so the two keyline shapes keep consistent visual proportions instead of equal measurements."
      />
    </DemoPage>
  )
}

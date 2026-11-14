import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { linearFit } from '../../lib/stats'
import {
  BAR_HEIGHT,
  BASES,
  MAX_TRIALS,
  VIEW,
  isFinished,
  makeComparison,
  newStaircase,
  step,
  thresholdOf,
  type Comparison,
  type Staircase,
  type WeberSummary,
  type WeberTrial,
} from './weber'

type Phase = 'idle' | 'gap' | 'show' | 'done'

const BARS_LABEL = 'Two horizontal bars, one above the other, starting at different points.'

const col = resultColumns<WeberSummary>()
const columns = col.columns([
  col.accessor('base', { header: 'Base length' }),
  col.accessor('thresholdUnits', { header: 'Smallest difference you saw', cell: (info) => `${info.getValue().toFixed(1)} units` }),
  col.accessor('fractionPct', { header: 'As a share of the base', cell: (info) => `${info.getValue().toFixed(1)}%` }),
  col.accessor('trials', { header: 'Comparisons' }),
  col.accessor('reversals', { header: 'Reversals' }),
])

const summaries: Summary<WeberSummary>[] = [
  { column: 'fractionPct', values: (rows) => rows.map((r) => r.fractionPct), format: (v) => `${v.toFixed(1)}%` },
]

function pickNext(stairs: readonly Staircase[]): Staircase | undefined {
  const open = stairs.filter((s) => !isFinished(s))
  return open[Math.floor(Math.random() * open.length)]
}

/** One staircase drawn as a small line: the difference shown on each comparison. */
function StaircaseTrace({ stair }: { stair: Staircase }) {
  const w = 220
  const h = 90
  const n = Math.max(stair.history.length, 2)
  const top = Math.max(...stair.history.map((p) => p.delta), 0.3)
  const x = (i: number) => 8 + (i / (n - 1)) * (w - 16)
  const y = (d: number) => 8 + (1 - d / top) * (h - 16)
  const threshold = thresholdOf(stair)
  return (
    <figure className="rounded-md border border-line bg-surface p-3">
      <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" role="img" aria-label={`Staircase for base ${stair.base}: ${stair.history.length} comparisons.`}>
        {threshold !== undefined && (
          <line x1={8} x2={w - 8} y1={y(threshold)} y2={y(threshold)} strokeDasharray="4 4" className="stroke-ink" strokeWidth={1} />
        )}
        <polyline
          points={stair.history.map((p, i) => `${x(i)},${y(p.delta)}`).join(' ')}
          fill="none"
          strokeWidth={1.5}
          className="stroke-data-1"
        />
        {stair.history.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.delta)} r={3} strokeWidth={1.5} className={p.correct ? 'fill-data-1 stroke-data-1' : 'fill-surface stroke-data-2'} />
        ))}
      </svg>
      <figcaption className="mt-2 text-sm text-muted">
        Base {stair.base}
        {threshold !== undefined && `: settled near ${(threshold * 100).toFixed(1)}%`}
      </figcaption>
    </figure>
  )
}

export function WeberDemo() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [stairs, setStairs] = useState<Staircase[]>(() => BASES.map(newStaircase))
  const [current, setCurrent] = useState<Comparison | null>(null)
  const { trials, add, reset } = useTrials<WeberTrial>()
  const stageRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  // A short blank between comparisons, so one pair doesn't blend into the next.
  useEffect(() => {
    if (phase !== 'gap') return
    const timer = window.setTimeout(() => setPhase('show'), 300)
    return () => window.clearTimeout(timer)
  }, [phase, trials.length])

  useEffect(() => {
    if (phase === 'done') resultsRef.current?.focus()
  }, [phase])

  function start() {
    const fresh = BASES.map(newStaircase)
    reset()
    setStairs(fresh)
    setCurrent(makeComparison(pickNext(fresh)!))
    setPhase('gap')
    stageRef.current?.focus()
  }

  function answer(saidTop: boolean) {
    if (phase !== 'show' || !current) return
    const correct = saidTop === current.longerOnTop
    add({ trial: trials.length + 1, base: current.base, differencePct: current.delta * 100, correct })
    const updated = stairs.map((s) => (s.base === current.base ? step(s, correct) : s))
    setStairs(updated)
    const next = pickNext(updated)
    if (next) {
      setCurrent(makeComparison(next))
      setPhase('gap')
    } else {
      setCurrent(null)
      setPhase('done')
    }
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (phase !== 'show' || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      answer(event.key === 'ArrowUp')
    }
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const summary = useMemo<WeberSummary[]>(
    () =>
      stairs.flatMap((s) => {
        const t = thresholdOf(s)
        return t === undefined
          ? []
          : [{ base: s.base, thresholdUnits: t * s.base, fractionPct: t * 100, trials: s.history.length, reversals: s.reversals.length }]
      }),
    [stairs],
  )

  const chart = useMemo(() => {
    const points = summary.map((s) => ({
      x: s.base,
      y: s.thresholdUnits,
      label: `Base ${s.base}: ${s.thresholdUnits.toFixed(1)} units (${s.fractionPct.toFixed(1)}%)`,
    }))
    return { points, fit: linearFit(points) }
  }, [summary])

  const done = trials.length
  const maxTotal = BASES.length * MAX_TRIALS
  const running = phase === 'gap' || phase === 'show'

  let status: string
  switch (phase) {
    case 'idle':
      status = `About ${BASES.length * 20} comparisons, two to three minutes, no time pressure.`
      break
    case 'gap':
    case 'show':
      status = `Comparison ${done + 1} (at most ${maxTotal}). Which bar is longer?`
      break
    case 'done': {
      const first = summary[0]
      const last = summary[summary.length - 1]
      status =
        first && last
          ? `Done. On the shortest bars you needed about ${first.thresholdUnits.toFixed(1)} units of difference; on the longest, about ${last.thresholdUnits.toFixed(1)}.`
          : 'Done.'
      break
    }
  }

  const topLen = current ? current.base * (current.longerOnTop ? 1 + current.delta : 1) : 0
  const bottomLen = current ? current.base * (current.longerOnTop ? 1 : 1 + current.delta) : 0

  return (
    <DemoPage
      demo="/weber"
      title="Just-noticeable difference"
      intro={
        <>
          <p>
            How much longer does a bar have to be before you can tell? Not a fixed number of pixels: the difference you
            need grows with the size of what you&rsquo;re comparing. That&rsquo;s Weber&rsquo;s law, and it&rsquo;s why
            good spacing and type scales grow in ratios, not equal steps.
          </p>
          <p>
            Say which of two bars is longer, at three base lengths. The difference shrinks when you&rsquo;re right and
            grows when you&rsquo;re not, until it settles on your own threshold.
          </p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-muted">
            {status}
          </p>
          {phase === 'idle' && <Button onClick={start}>Start</Button>}
          {phase === 'done' && (
            <Button variant="secondary" onClick={start}>
              Run again
            </Button>
          )}
          {running && (
            <Button variant="secondary" onClick={() => setPhase('idle')}>
              Stop
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-line bg-sunken p-4">
          <div ref={stageRef} tabIndex={-1} className="mx-auto max-w-3xl focus:outline-none">
            <svg
              viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
              className="block h-auto w-full rounded-md bg-surface"
              role="img"
              aria-label={phase === 'show' ? BARS_LABEL : 'The two bars appear here.'}
            >
              {phase === 'show' && current && (
                <>
                  <rect x={current.topX} y={58} width={topLen} height={BAR_HEIGHT} className="fill-ink" />
                  <rect x={current.bottomX} y={124} width={bottomLen} height={BAR_HEIGHT} className="fill-ink" />
                </>
              )}
              {(phase === 'idle' || phase === 'done') && (
                <text x={VIEW.width / 2} y={VIEW.height / 2} textAnchor="middle" className="fill-muted text-[16px]">
                  {phase === 'idle' ? 'Press Start. Two bars appear here.' : 'All done. Your results are below.'}
                </text>
              )}
            </svg>
          </div>
          {running && (
            <div className="mt-4 flex justify-center gap-3">
              <Button variant="secondary" aria-disabled={phase !== 'show'} onClick={() => answer(true)}>
                Top is longer <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">↑</kbd>
              </Button>
              <Button variant="secondary" aria-disabled={phase !== 'show'} onClick={() => answer(false)}>
                Bottom is longer <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">↓</kbd>
              </Button>
            </div>
          )}
        </div>
        <p className="text-sm text-muted">
          A visual task. Take your time; only the answers count. If you can&rsquo;t tell, guess: the staircase needs an
          answer to move. The bars start at different points on purpose, so compare their lengths, not their ends.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <ScatterChart
          points={chart.points}
          fit={chart.fit}
          xTicks={[0, 40, 120, 240, 360]}
          xLabel="Base length (stage units)"
          yLabel="Smallest difference you saw (units)"
          description="The smallest length difference you could tell apart, at each of three base lengths. Weber's law predicts a straight line through zero."
          fitOf="your thresholds"
          fitLabel={(f) => `difference ≈ ${(f.b * 100).toFixed(1)}% of the base`}
          formatY={(v) => String(Math.round(v * 10) / 10)}
        />
        {stairs.some((s) => s.history.length > 0) && (
          <div className="grid max-w-3xl gap-4 md:grid-cols-3">
            {stairs.map((s) => (
              <StaircaseTrace key={s.base} stair={s} />
            ))}
          </div>
        )}
        {stairs.some((s) => s.history.length > 0) && (
          <p className="max-w-3xl text-sm text-muted">
            Each small chart is one staircase: the difference shown on each comparison, filled dots right, hollow dots
            wrong, the dashed line where it settled.
          </p>
        )}
        <ResultsTable
          caption="One row per base length. Units are stage units: the stage is 640 wide and scales with your screen, so the ratios hold at any size. A share of the base that stays about the same across rows is Weber's law."
          data={summary}
          columns={columns}
          summaries={summaries}
        />
      </Section>

      <Notes
        science={
          <>
            <NoteHeading>The rule</NoteHeading>
            <p>
              The just-noticeable difference, or difference threshold, is the smallest change you can detect. Ernst
              Weber proposed in the 1830s that it is a constant fraction of the original stimulus, not a constant
              amount: Weber&rsquo;s law. Gustav Fechner later took it further and argued that perceived change grows
              with the logarithm of physical intensity, Fechner&rsquo;s law.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              The method is the one you just used: compare a standard with a slightly different stimulus many times,
              and find the difference at which you stop being reliably right. For length, Norman and colleagues (1996)
              found observers highly sensitive to small differences between lines lying flat in front of them.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <NoteList>
              <li>
                The fraction is constant over a range of intensities, not everywhere (Holden et al., 2011, in a lab
                exercise on touch).
              </li>
              <li>
                Early studies of brightness already reported violations at low intensities, where the fraction gets
                larger (Penconek, 2025).
              </li>
              <li>
                Context matters: in Norman et al.&rsquo;s experiments, thresholds for length grew by an order of
                magnitude when the lines were shown at random orientations in 3D space.
              </li>
            </NoteList>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              A short staircase per base and a few reversals give a rough threshold. On the shortest bars, the
              difference can be a pixel or less, so your screen&rsquo;s resolution and smoothing play a part there.
              Three base lengths are enough to see the trend, not to test the law.
            </p>
          </>
        }
        sources={[
          { label: 'OpenStax Psychology 2e, 5.1 Sensation versus Perception', href: 'https://openstax.org/books/psychology-2e/pages/5-1-sensation-versus-perception' },
          { label: 'Norman, Todd, Perotti & Tittle (1996), JEP: Human Perception and Performance 22(1)', href: 'https://doi.org/10.1037/0096-1523.22.1.173' },
          { label: 'Holden et al. (2011), J. Undergraduate Neuroscience Education 9(2), full text', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3592720/' },
          { label: 'Penconek (2025), Frontiers in Neuroscience 19, full text', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11861519/' },
        ]}
        ui={
          <>
            <p>
              A 2 px step is obvious between 4 and 6 px and invisible between 40 and 42. If differences are meant to be
              seen, make them proportional.
            </p>
            <NoteList>
              <li>
                Build type and spacing scales as ratios (each step a fixed multiple of the last), so neighbouring steps
                look equally different at the small end and the large end.
              </li>
              <li>
                Don&rsquo;t ask people to compare long bars that differ by a little. Label the values, sort the bars, or
                chart the difference itself.
              </li>
              <li>
                On a long progress bar, the last small steps barely move it. Show a number or the remaining time as
                well.
              </li>
              <li>
                When two sizes must read as different (a heading and body text, a primary and secondary button), make
                the gap clearly bigger than a few percent. Close-but-not-equal looks like a mistake.
              </li>
            </NoteList>
          </>
        }
        example="this site’s own type scale: each step is about 1.25 times the last (16, 20, 25, 31 and 39 px, set in src/index.css), so every step looks like the same jump, from body text to the page title."
      />
    </DemoPage>
  )
}

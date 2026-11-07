import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, Notes, Section } from '../../components/DemoPage'
import { ScatterChart } from '../../components/ScatterChart'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { useTrials } from '../../hooks/useTrials'
import { formatMs, linearFit, mean } from '../../lib/stats'
import {
  HOME_SIZE,
  STAGE,
  indexOfDifficulty,
  planTrials,
  positions,
  type FittsTrial,
  type InputKind,
  type PlannedTrial,
} from './fitts'

/**
 * The demo is a small state machine. A discriminated union makes
 * impossible states impossible: `startedAt` only exists while a target
 * is on screen.
 */
type Phase =
  | { kind: 'idle' }
  | { kind: 'home'; index: number }
  | { kind: 'target'; index: number; startedAt: number; misses: number }
  | { kind: 'done' }

/** A click from the keyboard (Enter/Space) has event.detail === 0. */
const inputOf = (event: MouseEvent): InputKind => (event.detail === 0 ? 'keyboard' : 'pointer')

const pct = (value: number, total: number) => `${(value / total) * 100}%`

// Column definitions live at module scope: TanStack Table expects them
// to keep the same identity between renders.
const col = resultColumns<FittsTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('distance', { header: 'Distance' }),
  col.accessor('width', { header: 'Width' }),
  col.accessor('id', { header: 'Difficulty (bits)', cell: (info) => info.getValue().toFixed(2) }),
  col.accessor('timeMs', { header: 'Time', cell: (info) => formatMs(info.getValue()) }),
  col.accessor('misses', { header: 'Misses' }),
  col.accessor('input', { header: 'Input' }),
])

const summaries: Summary<FittsTrial>[] = [
  { column: 'id', values: (rows) => rows.map((r) => r.id), format: (v) => v.toFixed(2) },
  { column: 'timeMs', values: (rows) => rows.map((r) => r.timeMs), format: formatMs },
  { column: 'misses', values: (rows) => rows.map((r) => r.misses), format: (v) => v.toFixed(1) },
]

export function FittsDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [plan, setPlan] = useState<PlannedTrial[]>([])
  const [lastInput, setLastInput] = useState<InputKind>('pointer')
  const { trials, add, reset } = useTrials<FittsTrial>()

  // Derived data: recomputed only when `trials` changes (like a Vue computed).
  // Keyboard trials measure reaction, not pointing, so they stay out of the fit
  // whenever pointer trials exist.
  const chart = useMemo(() => {
    const pointer = trials.filter((t) => t.input === 'pointer')
    const used = pointer.length > 0 ? pointer : trials
    const points = used.map((t) => ({
      x: t.id,
      y: t.timeMs,
      label: `Trial ${t.trial}: ${t.id.toFixed(2)} bits, ${Math.round(t.timeMs)} ms`,
    }))
    return { points, fit: linearFit(points) }
  }, [trials])

  const homeRef = useRef<HTMLButtonElement>(null)
  const targetRef = useRef<HTMLButtonElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  // Keyboard users: the button they pressed disappears, so move focus to
  // the next one. Pointer users keep their pointer where it is.
  useEffect(() => {
    if (lastInput !== 'keyboard') return
    if (phase.kind === 'home') homeRef.current?.focus()
    if (phase.kind === 'target') targetRef.current?.focus()
    if (phase.kind === 'done') resultsRef.current?.focus()
  }, [phase, lastInput])

  function start(event: MouseEvent) {
    // Start/Run again disappears when pressed, so keyboard users need focus
    // moved to the first circle (the effect above does it).
    setLastInput(inputOf(event))
    reset()
    setPlan(planTrials())
    setPhase({ kind: 'home', index: 0 })
  }

  function handleHome(event: MouseEvent) {
    if (phase.kind !== 'home') return
    setLastInput(inputOf(event))
    setPhase({ kind: 'target', index: phase.index, startedAt: performance.now(), misses: 0 })
  }

  function handleTarget(event: MouseEvent) {
    if (phase.kind !== 'target') return
    const timeMs = performance.now() - phase.startedAt
    const planned = plan[phase.index]
    if (!planned) return
    const input = inputOf(event)
    setLastInput(input)
    add({
      trial: phase.index + 1,
      distance: planned.distance,
      width: planned.width,
      id: indexOfDifficulty(planned.distance, planned.width),
      timeMs,
      misses: phase.misses,
      input,
    })
    const next = phase.index + 1
    setPhase(next < plan.length ? { kind: 'home', index: next } : { kind: 'done' })
  }

  function handleStageClick(event: MouseEvent<HTMLDivElement>) {
    // Only clicks on the empty stage count as misses.
    if (phase.kind === 'target' && event.target === event.currentTarget) {
      setPhase({ ...phase, misses: phase.misses + 1 })
    }
  }

  const current = phase.kind === 'home' || phase.kind === 'target' ? plan[phase.index] : undefined
  const place = current ? positions(current) : undefined

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${plan.length || 18} short trials, about two minutes.`
      break
    case 'home':
      status = `Trial ${phase.index + 1} of ${plan.length}: click the grey circle to start.`
      break
    case 'target':
      status = `Trial ${phase.index + 1} of ${plan.length}: now click the blue target as fast as you can.`
      break
    case 'done':
      status = `Done: ${trials.length} trials, mean time ${formatMs(mean(trials.map((t) => t.timeMs)))}.`
      break
  }

  return (
    <DemoPage
      eyebrow="Demo 1 · Pointing"
      title="Fitts's law"
      intro={
        <p>
          The time it takes to hit a target depends on how far away it is and how big it is. Click the grey circle,
          then the blue target, as fast as you can without missing.
        </p>
      }
    >
      <Section title="Try it" id="try-it">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-muted">
            {status}
          </p>
          {phase.kind === 'idle' && <Button onClick={start}>Start</Button>}
          {phase.kind === 'done' && (
            <Button variant="secondary" onClick={start}>
              Run again
            </Button>
          )}
          {(phase.kind === 'home' || phase.kind === 'target') && (
            <Button variant="secondary" onClick={() => setPhase({ kind: 'idle' })}>
              Stop
            </Button>
          )}
        </div>

        {/* The stage keeps a fixed aspect ratio; sizes use container query units (cqw),
            so the ratio distance / width, and therefore the difficulty, is the same at every screen size. */}
        <div
          onClick={handleStageClick}
          className="@container relative w-full overflow-hidden rounded-lg border border-line bg-sunken"
          style={{ aspectRatio: `${STAGE.width} / ${STAGE.height}` }}
        >
          {phase.kind === 'idle' && (
            <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted">
              Press Start. Targets appear here.
            </p>
          )}
          {phase.kind === 'done' && (
            <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted">
              All done. Your results are below.
            </p>
          )}
          {phase.kind === 'home' && place && (
            <button
              ref={homeRef}
              type="button"
              onClick={handleHome}
              aria-label="Start trial"
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-muted bg-surface"
              style={{
                left: pct(place.homeX, STAGE.width),
                top: pct(place.y, STAGE.height),
                width: `${(HOME_SIZE / STAGE.width) * 100}cqw`,
                height: `${(HOME_SIZE / STAGE.width) * 100}cqw`,
              }}
            />
          )}
          {phase.kind === 'target' && place && current && (
            <button
              ref={targetRef}
              type="button"
              onClick={handleTarget}
              aria-label="Target"
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
              style={{
                left: pct(place.targetX, STAGE.width),
                top: pct(place.y, STAGE.height),
                width: `${(current.width / STAGE.width) * 100}cqw`,
                height: `${(current.width / STAGE.width) * 100}cqw`,
              }}
            />
          )}
        </div>
        <p className="text-sm text-muted">
          Works with a keyboard too (Enter on each circle), but then the times measure your reaction, not your pointing.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <ScatterChart
          points={chart.points}
          fit={chart.fit}
          xTicks={[0, 1, 2, 3, 4, 5]}
          xLabel="Index of difficulty (bits) = log₂(distance / width + 1)"
          yLabel="Movement time (ms)"
          description="Your movement time for each trial plotted against its index of difficulty."
          fitLabel={(f) => `time ≈ ${Math.round(f.a)} + ${Math.round(f.b)} ms × bits`}
        />
        <ResultsTable
          caption="One row per trial. Distance and width are in stage units; time runs from leaving the grey circle to hitting the target."
          data={trials}
          columns={columns}
          summaries={summaries}
        />
      </Section>

      <Notes
        science={
          <>
            <p>
              In 1954 Paul Fitts showed that pointing time grows with the <em>index of difficulty</em>: how far the
              target is, divided by how wide it is. Double the distance or halve the size and you add about one
              &ldquo;bit&rdquo;, and a roughly fixed amount of time.
            </p>
            <p>
              The line on your chart is that law: <code>time = a + b × log₂(D / W + 1)</code>. The slope{' '}
              <code>b</code> is your personal cost per bit; it differs between people and between mouse, trackpad and
              touch.
            </p>
          </>
        }
        sources={[
          {
            label: 'Fitts (1954), Journal of Experimental Psychology 47(6)',
            href: 'https://doi.org/10.1037/h0055392',
          },
          {
            label: 'MacKenzie (1992), Human–Computer Interaction 7(1)',
            href: 'https://doi.org/10.1207/s15327051hci0701_3',
          },
        ]}
        ui={
          <>
            <p>Make the things people click often big, and put them close to where the pointer or thumb already is.</p>
            <p>
              Screen edges and corners are huge targets: the pointer stops there, so you can&rsquo;t overshoot. Tiny
              icons far from the content cost time and cause misses.
            </p>
          </>
        }
        example="the macOS menu bar sits on the top edge of the screen. You can fling the pointer up and it stops on the menu, so the target is in effect infinitely tall."
      />
    </DemoPage>
  )
}


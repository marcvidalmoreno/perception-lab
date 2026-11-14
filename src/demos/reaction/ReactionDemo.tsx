import { useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { DotPlot } from '../../components/DotPlot'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { publishResult, useSessionResult } from '../../lib/sessionResults'
import { formatMs } from '../../lib/stats'
import {
  ANTICIPATION_MS,
  TRIALS,
  countedTimes,
  medianTime,
  randomWait,
  type InputKind,
  type ReactionTrial,
} from './reaction'

type Phase =
  | { kind: 'idle' }
  | { kind: 'wait'; index: number; waitMs: number }
  | { kind: 'go'; index: number; waitMs: number }
  | { kind: 'early'; index: number }
  | { kind: 'done' }

const col = resultColumns<ReactionTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('waitMs', { header: 'Wait before the circle', cell: (info) => formatMs(info.getValue()) }),
  col.accessor('timeMs', { header: 'Reaction time', cell: (info) => formatMs(info.getValue()) }),
  col.accessor('counted', {
    header: 'Counted',
    cell: (info) => (info.getValue() ? 'Yes' : `No: under ${ANTICIPATION_MS} ms`),
  }),
  col.accessor('input', { header: 'Input' }),
])

const summaries: Summary<ReactionTrial>[] = [{ column: 'timeMs', values: countedTimes, format: formatMs }]

export function ReactionDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [early, setEarly] = useState(0)
  const { trials, add, reset } = useTrials<ReactionTrial>()
  const hick = useSessionResult('hick')

  const shownAt = useRef(0)
  const padRef = useRef<HTMLButtonElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  // The random wait. Cleared if the phase changes first (an early press, Stop, leaving the page).
  useEffect(() => {
    if (phase.kind !== 'wait') return
    const timer = window.setTimeout(() => setPhase({ kind: 'go', index: phase.index, waitMs: phase.waitMs }), phase.waitMs)
    return () => window.clearTimeout(timer)
  }, [phase])

  // Start the clock when the circle is in the DOM, then move it to the frame
  // that paints it: requestAnimationFrame runs just before the browser paints,
  // which is closer to the moment the circle reached the screen. (A hidden tab
  // never paints, so the first reading keeps the demo working there too.)
  useEffect(() => {
    if (phase.kind !== 'go') return
    const committed = performance.now()
    shownAt.current = committed
    const frame = requestAnimationFrame(() => {
      // Only trust a frame that comes promptly; a throttled background tab can fire it seconds later.
      const painted = performance.now()
      if (painted - committed < 100) shownAt.current = painted
    })
    return () => cancelAnimationFrame(frame)
  }, [phase])

  // After "Too soon", a short pause, then a fresh random wait for the same trial.
  useEffect(() => {
    if (phase.kind !== 'early') return
    const timer = window.setTimeout(() => setPhase({ kind: 'wait', index: phase.index, waitMs: randomWait() }), 1200)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (phase.kind === 'done') resultsRef.current?.focus()
  }, [phase.kind])

  function start() {
    reset()
    setEarly(0)
    setPhase({ kind: 'wait', index: 0, waitMs: randomWait() })
    // The pad is rendered in every phase, so focus can move to it right away.
    padRef.current?.focus()
  }

  /**
   * One response. `timeStamp` is when the browser received the key or
   * pointer event, on the same clock as performance.now(), so the time
   * React takes to run this handler doesn't count against you.
   */
  function respond(timeStamp: number, input: InputKind) {
    if (phase.kind === 'wait') {
      setEarly((n) => n + 1)
      setPhase({ kind: 'early', index: phase.index })
      return
    }
    if (phase.kind !== 'go' || shownAt.current === 0) return
    const timeMs = timeStamp - shownAt.current
    shownAt.current = 0
    const trial: ReactionTrial = {
      trial: phase.index + 1,
      waitMs: phase.waitMs,
      timeMs,
      counted: timeMs >= ANTICIPATION_MS,
      input,
    }
    add(trial)
    const next = phase.index + 1
    if (next < TRIALS) {
      setPhase({ kind: 'wait', index: next, waitMs: randomWait() })
    } else {
      setPhase({ kind: 'done' })
      const all = [...trials, trial]
      const mid = medianTime(all)
      if (mid !== undefined) publishResult('reaction', { medianMs: mid, trials: countedTimes(all).length })
    }
  }

  // Keys respond on keydown. A native button "clicks" on Space only when the
  // key comes back up, which would add the length of your key press to the time.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (event.repeat) return
    respond(event.timeStamp, 'keyboard')
  }

  // Pointers respond on pointerdown, for the same reason (click waits for the release).
  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    respond(event.timeStamp, 'pointer')
  }

  // Escape stops a run from anywhere on the page. useEffectEvent gives the
  // listener the latest `phase` without re-subscribing it on every render.
  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key === 'Escape' && phase.kind !== 'idle' && phase.kind !== 'done') setPhase({ kind: 'idle' })
  })
  useEffect(() => {
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  const counted = countedTimes(trials)
  const mid = medianTime(trials)
  const running = phase.kind === 'wait' || phase.kind === 'go' || phase.kind === 'early'

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${TRIALS} presses, under two minutes. Wait for the circle, then press as fast as you can.`
      break
    case 'wait':
    case 'go':
      status = `Trial ${phase.index + 1} of ${TRIALS}.`
      break
    case 'early':
      status = `Too soon: the circle hadn’t appeared yet. Trial ${phase.index + 1} starts again.`
      break
    case 'done':
      status = `Done: median ${formatMs(mid)} over ${counted.length} counted presses${early > 0 ? `, ${early} too early` : ''}.`
      break
  }

  const comparison = useMemo(() => {
    if (!hick || counted.length === 0) return undefined
    return [
      {
        name: 'Simple reaction (this demo), one dot per press',
        points: counted.map((t) => ({ x: 0, y: t, label: `Simple reaction: ${Math.round(t)} ms` })),
      },
      {
        name: 'Hick’s law (this visit), mean per round',
        points: hick.byOptions.map((o) => ({
          x: Math.log2(o.options),
          y: o.meanMs,
          label: `${o.options} options: mean ${Math.round(o.meanMs)} ms`,
        })),
      },
    ]
  }, [hick, counted])

  const twoOptions = hick?.byOptions.find((o) => o.options === 2)

  return (
    <DemoPage
      demo="/reaction-time"
      title="Simple reaction time"
      intro={
        <>
          <p>
            Before any choice, any search or any movement, there is the time it takes simply to notice that something
            happened and respond. That floor is your simple reaction time: one signal you expect, one response you have
            ready.
          </p>
          <p>
            Wait for the circle, then press Space or click the pad as fast as you can. The wait is random, so you
            can&rsquo;t time it.
          </p>
        </>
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
          {running && (
            <Button variant="secondary" onClick={() => setPhase({ kind: 'idle' })}>
              Stop
            </Button>
          )}
        </div>

        {/* The pad: one large target, so pointing takes no aim. Responds on key down and pointer down. */}
        <button
          ref={padRef}
          type="button"
          aria-disabled={!running}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          aria-label={running ? 'Response pad: press Space or click when the circle appears' : 'Response pad'}
          aria-describedby="pad-hint"
          className="relative grid aspect-[5/2] w-full touch-manipulation select-none place-items-center rounded-lg border border-line bg-sunken aria-disabled:cursor-default"
        >
          {phase.kind === 'idle' && <span className="text-muted">Press Start. The circle appears here.</span>}
          {phase.kind === 'done' && <span className="text-muted">All done. Your results are below.</span>}
          {phase.kind === 'wait' && <span className="text-muted">Wait for the circle…</span>}
          {phase.kind === 'early' && <span className="text-lg font-semibold">Too soon. Wait for the circle.</span>}
          {phase.kind === 'go' && <span aria-hidden="true" className="block aspect-square h-2/5 rounded-full bg-data-1" />}
        </button>
        <p id="pad-hint" className="text-sm text-muted">
          Space, Enter, a click or a tap all work. The circle appears once and stays until you respond; nothing
          flashes. It&rsquo;s a visual signal only, so this demo needs sight. Escape stops a run.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <DotPlot
          categories={[
            {
              key: 'simple',
              label: 'Simple reaction',
              values: counted,
              pointLabels: counted.map((t) => `${Math.round(t)} ms`),
            },
          ]}
          yLabel="Reaction time (ms)"
          description="Your simple reaction time for each counted press, with the median marked."
          formatY={(v) => `${Math.round(v)}`}
        />

        {comparison ? (
          <>
            <ScatterChart
              series={comparison}
              xTicks={[0, 1, 2, 3, 4]}
              formatX={(v) => String(2 ** v)}
              xLabel="Number of options (doubling each step; 1 = no choice)"
              yLabel="Reaction time (ms)"
              description="Your simple reaction times at one option, next to your mean Hick's law time for 2, 4, 8 and 16 options."
            />
            {twoOptions && mid !== undefined && (
              <p className="max-w-3xl">
                Your median with no choice was {formatMs(mid)}; with two options to choose from, your mean was{' '}
                {formatMs(twoOptions.meanMs)}. The first choice cost you {formatMs(twoOptions.meanMs - mid)}, before
                any searching for the larger sets.
              </p>
            )}
          </>
        ) : (
          <p className="max-w-3xl rounded-lg border border-dashed border-edge p-4 text-muted">
            {hick ? (
              <>
                Your <Link to="/hick">Hick&rsquo;s law</Link> results from this visit are ready: run this demo and the
                two appear side by side here.
              </>
            ) : (
              <>
                Do the <Link to="/hick">Hick&rsquo;s law demo</Link> in this visit and your choice times will appear
                here next to this baseline.
              </>
            )}{' '}
            Nothing is stored: a reload clears both.
          </p>
        )}

        <ResultsTable
          caption={`One row per press on the circle. Presses under ${ANTICIPATION_MS} ms count as anticipations and are left out of the mean, median and chart. Early presses (before the circle) restart the trial and aren’t listed.`}
          data={trials}
          columns={columns}
          summaries={summaries}
        />
      </Section>

      <Notes
        science={
          <>
            <NoteHeading>The rule</NoteHeading>
            <p>
              Simple reaction time is the time from a signal you expect to a response you have ready: no choice, no
              search. It&rsquo;s the floor under every other timing in this lab. In Woods and colleagues&rsquo; 2015
              study, computerised simple reaction times averaged 231 ms, or 213 ms once the delay added by the
              equipment was subtracted.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Woods et al. tested adults across a wide range of ages with a visual stimulus and a mouse button: 20 practice trials,
              then 120 test trials, with the wait between stimuli varying randomly from 1000 to 1800 ms. They measured
              their own equipment: the display added about 11 ms and the mouse about 7 ms.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <NoteList>
              <li>
                <strong className="font-semibold">The wait matters.</strong> Reaction times are strongly influenced by
                the interval before the signal: longer waits gave faster responses, and the shortest gave times about
                15% longer (Woods et al., citing Niemi and Näätänen&rsquo;s 1981 review of the foreperiod).
              </li>
              <li>
                <strong className="font-semibold">Age matters less than people think.</strong> Times rose by about
                0.5 ms per year of age, so forty years add roughly 20 ms.
              </li>
              <li>
                <strong className="font-semibold">Equipment matters a lot.</strong> Hardware and software delays can
                inflate measured reaction times by up to 100 ms, which is why published averages differ so much
                between studies.
              </li>
            </NoteList>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              Your keyboard, mouse, screen and browser each add a delay this page can&rsquo;t measure, so your number
              includes your machine. Compare runs on the same device, not with other people. Twenty presses is a small
              sample, and the {ANTICIPATION_MS} ms cut-off for anticipations is this demo&rsquo;s own choice, not a
              value from the sources.
            </p>
          </>
        }
        sources={[
          {
            label: 'Woods et al. (2015), Frontiers in Human Neuroscience 9, full text',
            href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455/',
          },
          {
            label: 'Niemi & Näätänen (1981), Psychological Bulletin 89(1), a review',
            href: 'https://doi.org/10.1037/0033-2909.89.1.133',
          },
          {
            label: 'Understanding SC 2.2.1 Timing Adjustable',
            href: 'https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html',
          },
          { label: 'Gmail Help: Undo Send', href: 'https://support.google.com/mail/answer/2819488' },
        ]}
        ui={
          <>
            <p>
              A quarter of a second is the best case: someone who is watching, expecting the signal and ready to act.
              Real people are reading, thinking or looking elsewhere. So:
            </p>
            <NoteList>
              <li>
                Never make a task depend on reacting to a brief signal. A message that disappears, an undo that expires
                or a prompt that times out has to allow for someone who wasn&rsquo;t looking.
              </li>
              <li>
                Keep state visible instead of announcing it once: a persistent &ldquo;Saved&rdquo; or
                &ldquo;Offline&rdquo; indicator beats a toast that comes and goes.
              </li>
              <li>
                When a time limit is unavoidable, let people turn it off, adjust it or extend it (WCAG 2.2.1 Timing
                Adjustable, level A).
              </li>
              <li>
                Remember that every interaction pays this floor before anything else: the choice in Hick&rsquo;s law and
                the movement in Fitts&rsquo;s law come on top of it.
              </li>
            </NoteList>
          </>
        }
        example="Gmail’s “Undo send” lets you choose how long the undo stays available, from 5 to 30 seconds, instead of fixing a window that only a fast, attentive person could use."
      />
    </DemoPage>
  )
}

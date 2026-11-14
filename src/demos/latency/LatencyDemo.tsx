import { useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { formatMs } from '../../lib/stats'
import { DELAYS, REPEATS, measureFrame, planDelays, summarise, switchPoint, type Felt, type LatencyTrial } from './latency'

type Phase = 'idle' | 'press' | 'waiting' | 'shown' | 'done'

const col = resultColumns<LatencyTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('requestedMs', { header: 'Delay set', cell: (info) => `${info.getValue()} ms` }),
  col.accessor('measuredMs', {
    header: 'Delay measured',
    cell: (info) => {
      const v = info.getValue()
      return v === null ? '–' : formatMs(v)
    },
  }),
  col.accessor('felt', { header: 'Felt' }),
])

export function LatencyDemo() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [plan, setPlan] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const [frameMs, setFrameMs] = useState<number | undefined>()
  const { trials, add, reset } = useTrials<LatencyTrial>()
  const inputAt = useRef(0)
  const measured = useRef<number | null>(null)
  const switchRef = useRef<HTMLButtonElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  const delay = plan[index] ?? 0
  const on = phase === 'shown'

  // The programmed delay. Its real length is measured below, not assumed.
  useEffect(() => {
    if (phase !== 'waiting') return
    const timer = window.setTimeout(() => setPhase('shown'), delay)
    return () => window.clearTimeout(timer)
  }, [phase, delay])

  // Measure what actually happened: from the input event to the frame that
  // painted the switch in its new position. A frame that comes late (a
  // throttled background tab) is ignored, and the commit time is kept.
  useEffect(() => {
    if (phase !== 'shown') return
    const committed = performance.now()
    measured.current = committed - inputAt.current
    const frame = requestAnimationFrame(() => {
      const painted = performance.now()
      if (painted - committed < 100) measured.current = painted - inputAt.current
    })
    return () => cancelAnimationFrame(frame)
  }, [phase, index])

  useEffect(() => {
    if (phase === 'done') resultsRef.current?.focus()
  }, [phase])

  async function start() {
    reset()
    setPlan(planDelays())
    setIndex(0)
    setPhase('press')
    switchRef.current?.focus()
    setFrameMs(await measureFrame())
  }

  function press(timeStamp: number) {
    if (phase !== 'press') return
    inputAt.current = timeStamp
    measured.current = null
    // No delay: flip in this very event, so nothing but the browser's own frame stands in between.
    setPhase(delay === 0 ? 'shown' : 'waiting')
  }

  function rate(felt: Felt) {
    if (phase !== 'shown') return
    add({ trial: index + 1, requestedMs: delay, measuredMs: measured.current, felt })
    if (index + 1 < plan.length) {
      setIndex(index + 1)
      setPhase('press')
    } else setPhase('done')
  }

  function onSwitchKey(event: ReactKeyboardEvent) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) press(event.timeStamp)
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (phase !== 'shown' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '1') rate('Instant')
    if (event.key === '2') rate('Delayed')
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const summary = useMemo(() => summarise(trials), [trials])
  const point = switchPoint(summary)
  const running = phase === 'press' || phase === 'waiting' || phase === 'shown'
  const total = DELAYS.length * REPEATS

  let status: string
  switch (phase) {
    case 'idle':
      status = `${total} flips of a switch, about two minutes.`
      break
    case 'press':
      status = `Flip ${index + 1} of ${plan.length}: press the switch (Space or a click).`
      break
    case 'waiting':
      status = `Flip ${index + 1} of ${plan.length}.`
      break
    case 'shown':
      status = `Flip ${index + 1} of ${plan.length}: did it feel instant? Press 1 or 2.`
      break
    case 'done':
      status =
        point === undefined
          ? 'Done. Every delay felt instant to you at least half the time.'
          : `Done. Your “instant” answers fell below half at about ${Math.round(point)} ms.`
      break
  }

  return (
    <DemoPage
      demo="/latency"
      title="Perceived latency"
      intro={
        <>
          <p>
            When does a response stop feeling instant? Every tap, click and key press starts a clock, and somewhere
            between a few dozen and a few hundred milliseconds, &ldquo;it reacted&rdquo; becomes &ldquo;I waited&rdquo;.
          </p>
          <p>
            Flip a switch {total} times. Each time it responds after a different delay, from none to 700 ms, in random
            order. Say whether it felt instant or delayed.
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

        <div className="grid gap-6 rounded-lg border border-line bg-sunken p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex items-center justify-center gap-6 py-6">
            <span id="switch-label" className="text-xl font-semibold">
              Notifications
            </span>
            {/* The switch itself is the button: it responds only after the programmed delay, with no animation,
                so the delay is the only thing that changes. */}
            <button
              ref={switchRef}
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby="switch-label"
              aria-disabled={phase !== 'press'}
              onPointerDown={(e) => e.button === 0 && press(e.timeStamp)}
              onKeyDown={onSwitchKey}
              className={`relative h-16 w-32 shrink-0 touch-manipulation rounded-full border-2 transition-none ${on ? 'border-accent bg-accent' : 'border-edge bg-surface'} aria-disabled:cursor-default`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1.5 size-12 rounded-full shadow-card transition-none ${on ? 'left-[4.25rem] bg-white' : 'left-1.5 bg-edge'}`}
              />
            </button>
          </div>

          <div role="group" aria-label="How did it feel?" className="flex flex-col gap-3 md:w-56">
            <Button variant="secondary" aria-disabled={phase !== 'shown'} onClick={() => rate('Instant')}>
              Felt instant <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">1</kbd>
            </Button>
            <Button variant="secondary" aria-disabled={phase !== 'shown'} onClick={() => rate('Delayed')}>
              Felt delayed <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">2</kbd>
            </Button>
          </div>
        </div>
        <p className="max-w-3xl text-sm text-muted">
          {frameMs !== undefined
            ? `Your screen draws a new frame about every ${frameMs.toFixed(1)} ms (about ${Math.round(1000 / frameMs)} Hz), so a delay can only land on one of those steps; the table shows what each delay really measured. `
            : 'A browser can change the screen only once per frame, usually every 16.7 ms on a 60 Hz screen, so the table shows what each delay really measured. '}
          Your keyboard or mouse and your screen add their own delay on top, which no web page can see: even
          &ldquo;0 ms&rdquo; isn&rsquo;t zero.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <ScatterChart
          points={summary.map((s) => ({
            x: s.delay,
            y: (s.instant / s.total) * 100,
            label: `${s.delay} ms: ${s.instant} of ${s.total} felt instant`,
          }))}
          xTicks={[0, 100, 200, 300, 400, 500, 600, 700]}
          yTicks={[0, 25, 50, 75, 100]}
          formatY={(v) => `${v}%`}
          xLabel="Delay set (ms)"
          yLabel="Felt instant (% of flips)"
          description="The share of flips that felt instant to you at each programmed delay, from 0 to 700 ms."
        />
        {point !== undefined && (
          <p className="max-w-3xl">
            Your &ldquo;instant&rdquo; answers fell below half at about {Math.round(point)} ms (interpolated between the
            two delays around it). That describes your answers on this device today; it isn&rsquo;t a threshold from
            the research.
          </p>
        )}
        <ResultsTable
          caption="One row per flip. Delay measured runs from your key press or click to the frame that showed the switch; a dash means the page couldn't paint (for example, a hidden tab)."
          data={trials}
          columns={columns}
        />
      </Section>

      <Notes
        science={
          <>
            <NoteHeading>The rule</NoteHeading>
            <p>
              There isn&rsquo;t a single number. The figures most designers know come from Jakob Nielsen&rsquo;s
              response-time limits: about 0.1 second for a system to feel as if it reacts instantaneously, about 1
              second for the flow of thought to stay uninterrupted, and about 10 seconds to keep attention on the task.
              Nielsen draws them from Robert Miller&rsquo;s 1968 paper and Card, Robertson and Mackinlay&rsquo;s 1991
              work.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Miller&rsquo;s starting point was a question: &ldquo;response time to what?&rdquo; His answer was that
              different human purposes and actions have different acceptable or useful response times, so no single
              limit fits every exchange. Later studies measured specific actions directly, with hardware fast enough to
              go far below what normal devices manage.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <NoteList>
              <li>
                For direct touch, 100 ms is far from instant. Ng and colleagues (2012) note that touch systems
                typically take 50&ndash;200 ms to update the display; with a demonstrator that went down to about 1 ms,
                users greatly preferred lower latencies, and noticeable improvement continued well below 10 ms.
              </li>
              <li>
                Jota and colleagues (2013) report that common commercial touch devices have latency of up to 125 ms,
                and studied how latency affects performance in direct-touch pointing.
              </li>
              <li>
                The often-quoted 400 ms &ldquo;Doherty threshold&rdquo; has no peer-reviewed source I could find and
                read, so this demo leaves it out.
              </li>
            </NoteList>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              A browser updates the screen once per frame (requestAnimationFrame matches the display&rsquo;s refresh
              rate, most commonly 60 Hz), so delays come in steps of about 17 ms on a typical screen. Your input device
              and display add a delay no page can measure. A switch you tap is the easy case: dragging and drawing are
              far more sensitive, as the touch studies show.
            </p>
          </>
        }
        sources={[
          { label: 'Nielsen (1993, updated 2014), Response Times: The 3 Important Limits', href: 'https://www.nngroup.com/articles/response-times-3-important-limits/' },
          { label: 'Miller (1968), AFIPS Fall Joint Computer Conference', href: 'https://doi.org/10.1145/1476589.1476628' },
          { label: 'Ng et al. (2012), UIST ’12', href: 'https://doi.org/10.1145/2380116.2380174' },
          { label: 'Jota et al. (2013), CHI ’13', href: 'https://doi.org/10.1145/2470654.2481317' },
          { label: 'MDN: requestAnimationFrame()', href: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame' },
        ]}
        ui={
          <>
            <p>
              Respond to every input at once with <em>something</em>, even if the real result takes longer. The
              acknowledgement is what feels instant.
            </p>
            <NoteList>
              <li>
                Show the pressed or changed state in the same frame as the input: the switch flips, the button looks
                pressed, the item is marked. Confirm or correct it when the server answers (an optimistic update).
              </li>
              <li>
                Don&rsquo;t put a delay before feedback starts. A short animation that begins immediately feels faster
                than the same change that waits and then snaps.
              </li>
              <li>
                Past about a second, show that work is happening; past about ten, show progress and let people do
                something else (Nielsen&rsquo;s limits).
              </li>
              <li>
                Hold dragging, drawing and scrolling to a much stricter standard than clicks: the hand and the image
                must move together.
              </li>
            </NoteList>
          </>
        }
        example="Ng and colleagues’ own proposal for touch screens: give low-fidelity visual feedback immediately, followed by the high-fidelity result at standard latency. Web apps do the same when they mark a message as sent the moment you press Send and correct it only if the server disagrees."
      />
    </DemoPage>
  )
}

import { useEffect, useEffectEvent, useMemo, useReducer, useRef } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useCueClock } from '../../hooks/useCueClock'
import { useTrials } from '../../hooks/useTrials'
import { formatMs, linearFit } from '../../lib/stats'
import { VIEW, conditionLabel, planBlocks, type Block, type Item, type SearchTrial } from './search'

type Phase = 'idle' | 'break' | 'wait' | 'cue' | 'done'

type State = { phase: Phase; blocks: Block[]; blockIndex: number; trialIndex: number }

type Action = { type: 'start'; blocks: Block[] } | { type: 'continue' } | { type: 'showCue' } | { type: 'respond' } | { type: 'stop' }

const initialState: State = { phase: 'idle', blocks: [], blockIndex: 0, trialIndex: 0 }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'start':
      return { phase: 'break', blocks: action.blocks, blockIndex: 0, trialIndex: 0 }
    case 'continue':
      return state.phase === 'break' ? { ...state, phase: 'wait' } : state
    case 'showCue':
      return state.phase === 'wait' ? { ...state, phase: 'cue' } : state
    case 'respond': {
      if (state.phase !== 'cue') return state
      const block = state.blocks[state.blockIndex]
      if (block && state.trialIndex + 1 < block.trials.length) return { ...state, phase: 'wait', trialIndex: state.trialIndex + 1 }
      if (state.blockIndex + 1 < state.blocks.length) return { ...state, phase: 'break', blockIndex: state.blockIndex + 1, trialIndex: 0 }
      return { ...state, phase: 'done' }
    }
    case 'stop':
      return initialState
  }
}

const col = resultColumns<SearchTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('condition', { header: 'Target defined by' }),
  col.accessor('setSize', { header: 'Items' }),
  col.accessor('present', { header: 'Target there', cell: (info) => (info.getValue() ? 'Yes' : 'No') }),
  col.accessor('correct', { header: 'Correct', cell: (info) => (info.getValue() ? 'Yes' : 'No') }),
  col.accessor('timeMs', { header: 'Time', cell: (info) => formatMs(info.getValue()) }),
])

const summaries: Summary<SearchTrial>[] = [
  { column: 'timeMs', values: (rows) => rows.filter((r) => r.correct).map((r) => r.timeMs), format: formatMs },
  { column: 'correct', values: (rows) => rows.map((r) => (r.correct ? 1 : 0)), format: (v) => `${Math.round(v * 100)}%`, meanOnly: true },
]

/** One bar of the display. Tilt and colour are the two features; the bar's shape never changes. */
function Bar({ item }: { item: Item }) {
  return (
    <rect
      x={item.x - 4}
      y={item.y - 16}
      width={8}
      height={32}
      rx={1.5}
      transform={item.tilted ? `rotate(40 ${item.x} ${item.y})` : undefined}
      className={item.warm ? 'fill-data-2' : 'fill-data-1'}
    />
  )
}

/** The target, drawn on its own for the instructions. */
function TargetSample({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 40 40" className="inline-block size-10 align-middle" role="img" aria-label={label}>
      <rect x={16} y={4} width={8} height={32} rx={1.5} transform="rotate(40 20 20)" className="fill-data-2" />
    </svg>
  )
}

export function SearchDemo() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { trials, add, reset } = useTrials<SearchTrial>()
  const continueRef = useRef<HTMLButtonElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  const block = state.blocks[state.blockIndex]
  const planned = block?.trials[state.trialIndex]
  const perBlock = block?.trials.length ?? 16
  const total = state.blocks.reduce((n, b) => n + b.trials.length, 0) || 32

  const shownAt = useCueClock({
    waiting: state.phase === 'wait',
    showing: state.phase === 'cue',
    trial: state.blockIndex * 100 + state.trialIndex,
    onCue: () => dispatch({ type: 'showCue' }),
    waitMs: [600, 1100],
  })

  useEffect(() => {
    if (state.phase === 'break') continueRef.current?.focus()
    if (state.phase === 'wait' && document.activeElement === document.body) stageRef.current?.focus()
    if (state.phase === 'done') resultsRef.current?.focus()
  }, [state.phase])

  function start() {
    reset()
    dispatch({ type: 'start', blocks: planBlocks() })
  }

  function respond(saidPresent: boolean, timeStamp: number) {
    if (state.phase !== 'cue' || !block || !planned) return
    add({
      trial: state.blockIndex * perBlock + state.trialIndex + 1,
      condition: conditionLabel[block.condition],
      setSize: planned.setSize,
      present: planned.present,
      correct: saidPresent === planned.present,
      timeMs: timeStamp - shownAt.current,
    })
    dispatch({ type: 'respond' })
  }

  // F = not there, J = there: one key under each index finger.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    const key = event.key.toLowerCase()
    if (key !== 'f' && key !== 'j') return
    if (state.phase !== 'cue') return
    event.preventDefault()
    respond(key === 'j', event.timeStamp)
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const chart = useMemo(() => {
    const present = trials.filter((t) => t.present && t.correct)
    const series = (['One feature', 'Combination'] as const).map((name) => {
      const points = present
        .filter((t) => t.condition === name)
        .map((t) => ({ x: t.setSize, y: t.timeMs, label: `${name}, ${t.setSize} items: ${Math.round(t.timeMs)} ms` }))
      return { name, points, fit: linearFit(points) }
    })
    return series
  }, [trials])

  const slopes = chart.map((s) => s.fit?.b)
  const running = state.phase === 'break' || state.phase === 'wait' || state.phase === 'cue'

  let status: string
  switch (state.phase) {
    case 'idle':
      status = `${total} quick looks in two rounds, about three minutes.`
      break
    case 'break':
      status = `Round ${state.blockIndex + 1} of 2: ${block ? conditionLabel[block.condition].toLowerCase() : ''}.`
      break
    case 'wait':
    case 'cue':
      status = `Round ${state.blockIndex + 1} of 2 · display ${state.trialIndex + 1} of ${perBlock}`
      break
    case 'done': {
      const [one, combo] = slopes
      status =
        one !== undefined && combo !== undefined
          ? `Done. Each extra item cost you about ${Math.round(one)} ms with one feature, and ${Math.round(combo)} ms with a combination.`
          : `Done: ${trials.filter((t) => t.correct).length} of ${trials.length} correct.`
      break
    }
  }

  return (
    <DemoPage
      demo="/visual-search"
      title="Visual search and pop-out"
      intro={
        <>
          <p>
            Some things jump out of a screen no matter how crowded it is. Others you have to hunt for, one item at a
            time, and every extra item costs you. The difference is whether one feature is enough to tell the target
            apart.
          </p>
          <p>
            Look for one bar, tilted and orange, in displays of 4 to 32 bars, and say whether it&rsquo;s there. Two
            rounds: first the target differs by tilt alone, then only by tilt and colour together.
          </p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-muted">
            {status}
          </p>
          {state.phase === 'idle' && <Button onClick={start}>Start</Button>}
          {state.phase === 'done' && (
            <Button variant="secondary" onClick={start}>
              Run again
            </Button>
          )}
          {running && (
            <Button variant="secondary" onClick={() => dispatch({ type: 'stop' })}>
              Stop
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-line bg-sunken p-4">
          {state.phase === 'break' && block ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <p className="text-lg">
                Round {state.blockIndex + 1}: the target is <TargetSample label="a bar tilted to the right, orange" />{' '}
                a tilted orange bar.
              </p>
              <p className="max-w-lg text-muted">
                {block.condition === 'feature'
                  ? 'Every other bar stands upright, so the tilt alone gives it away.'
                  : 'Now some other bars are tilted too (but blue) and some are orange (but upright). Only the tilt and the colour together give it away.'}{' '}
                It&rsquo;s there in half the displays. Answer as fast as you can without guessing.
              </p>
              <Button ref={continueRef} onClick={() => dispatch({ type: 'continue' })}>
                {state.blockIndex === 0 ? 'Begin' : 'Continue'}
              </Button>
            </div>
          ) : (
            <div ref={stageRef} tabIndex={-1} className="mx-auto max-w-3xl focus:outline-none">
              <svg
                viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
                className="block h-auto w-full rounded-md bg-surface"
                role="img"
                aria-label={
                  state.phase === 'cue' && planned
                    ? `A display of ${planned.setSize} bars.`
                    : state.phase === 'wait'
                      ? 'Get ready: look at the cross.'
                      : 'The search display appears here.'
                }
              >
                {state.phase === 'wait' && (
                  <g className="stroke-muted" strokeWidth={2}>
                    <line x1={VIEW.width / 2 - 10} x2={VIEW.width / 2 + 10} y1={VIEW.height / 2} y2={VIEW.height / 2} />
                    <line x1={VIEW.width / 2} x2={VIEW.width / 2} y1={VIEW.height / 2 - 10} y2={VIEW.height / 2 + 10} />
                  </g>
                )}
                {state.phase === 'cue' && planned?.items.map((item, i) => <Bar key={i} item={item} />)}
                {(state.phase === 'idle' || state.phase === 'done') && (
                  <text x={VIEW.width / 2} y={VIEW.height / 2} textAnchor="middle" className="fill-muted text-[16px]">
                    {state.phase === 'idle' ? 'Press Start. The displays appear here.' : 'All done. Your results are below.'}
                  </text>
                )}
              </svg>
            </div>
          )}
          {(state.phase === 'wait' || state.phase === 'cue') && (
            <div className="mt-4 flex justify-center gap-3">
              <Button variant="secondary" onClick={(e) => respond(false, e.timeStamp)} aria-disabled={state.phase !== 'cue'}>
                Not there <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">F</kbd>
              </Button>
              <Button variant="secondary" onClick={(e) => respond(true, e.timeStamp)} aria-disabled={state.phase !== 'cue'}>
                It&rsquo;s there <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs">J</kbd>
              </Button>
            </div>
          )}
        </div>
        <p className="text-sm text-muted">
          A visual task: the target is told apart by tilt and, in round 2, by colour. The two colours were chosen to
          stay distinct for the common kinds of colour blindness. Keys F and J are the fastest way to answer.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <ScatterChart
          series={chart}
          xTicks={[0, 4, 8, 16, 32]}
          xLabel="Number of bars in the display"
          yLabel="Time to find the target (ms)"
          description="Your time to find the target against the number of bars, one line for a target defined by one feature, one for a combination of two."
          fitLabel={(f, name) => `${name}: ${Math.round(f.b) || 0} ms per item`}
        />
        <ResultsTable
          caption="One row per display. The chart uses displays where the target was there and you said so; mean and median times use correct answers."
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
              When a target differs from everything around it by one basic feature, such as colour or orientation, it
              pops out: the number of other items has little or no effect on how fast you find it. When only a
              combination of features sets it apart, you search, and time grows with each item added. Anne Treisman and
              Garry Gelade put this at the centre of their 1980 feature integration theory: basic features are
              processed in parallel, and binding them together needs attention, item by item.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Search experiments plot response time against the number of items, the <em>set size</em>, and read the
              slope: milliseconds per item. In Jeremy Wolfe&rsquo;s 2021 summary, pop-out slopes sit near, and usually
              a little above, 0 ms per item; a hard search such as a T among Ls runs at about 250&ndash;350 ms per item
              when the target is absent, and about half that when it&rsquo;s present, because on average you find it
              halfway through.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              The clean split into two kinds of search didn&rsquo;t survive. Conjunction searches were often more
              efficient than feature integration theory predicted, and Wolfe&rsquo;s Guided Search model explains why:
              basic features guide attention, and colour and orientation can both guide it in a search for a colour
              &times; orientation conjunction. Efficiency is a continuum. Wolfe and Horowitz (2017) list five things
              that guide search: bottom-up salience, top-down feature guidance, scene structure and meaning, search
              history, and the value of what you&rsquo;re looking for.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              Two answers per set size and condition is a small sample, so the lines are rough. The chart uses only
              present-and-found trials; absent trials are in the table. Plain bars on a blank field are far simpler
              than a real screen, where layout and meaning guide your eyes too.
            </p>
          </>
        }
        sources={[
          { label: 'Treisman & Gelade (1980), Cognitive Psychology 12(1)', href: 'https://doi.org/10.1016/0010-0285(80)90005-5' },
          { label: 'Wolfe (2021), Guided Search 6.0, Psychonomic Bulletin & Review 28, full text', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8965574/' },
          { label: 'Wolfe & Horowitz (2017), Nature Human Behaviour 1', href: 'https://doi.org/10.1038/s41562-017-0058' },
          { label: 'Understanding SC 1.4.1 Use of Color', href: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html' },
        ]}
        ui={
          <>
            <p>
              Pop-out is a budget: one unique feature per screen buys you instant attention. Spend it on the one thing
              that matters.
            </p>
            <NoteList>
              <li>
                Give the important item a feature nothing else on the screen uses: an unread badge, an error, the
                current step. If it shares its colour, weight or shape with other elements, finding it becomes a
                search.
              </li>
              <li>
                Don&rsquo;t spend the budget twice. When many things are bold, red or badged, none of them pops out
                any more, and every one costs time per item again.
              </li>
              <li>
                Combine colour with shape or an icon. Colour pops out only for people who can see the difference;
                WCAG 1.4.1 asks that colour is never the only way information is conveyed.
              </li>
              <li>
                For errors, mark each field with an icon, colour and text, and list them in a summary at the top, so
                no one has to scan a long form item by item.
              </li>
            </NoteList>
          </>
        }
        example="Google Calendar marks today with a filled circle behind the date: the only filled shape in a grid of plain numbers, so your eye lands on it however full the month is."
      />
    </DemoPage>
  )
}

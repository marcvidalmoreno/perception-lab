import { useEffect, useMemo, useReducer, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { publishResult, useSessionResult } from '../../lib/sessionResults'
import { formatMs, linearFit, mean } from '../../lib/stats'
import { KEYS, SET_SIZES, TRIALS_PER_BLOCK, planBlocks, type Block, type HickTrial } from './hick'

// ---------------------------------------------------------------------------
// State: one reducer owns the whole run.

type Phase = 'idle' | 'break' | 'wait' | 'cue' | 'done'

type State = {
  phase: Phase
  blocks: Block[]
  blockIndex: number
  trialInBlock: number
}

type Action =
  | { type: 'start'; blocks: Block[] }
  | { type: 'continue' }
  | { type: 'showCue' }
  | { type: 'respond' }
  | { type: 'stop' }

const initialState: State = { phase: 'idle', blocks: [], blockIndex: 0, trialInBlock: 0 }

/** Pure: same state + action in, same state out. No timers, no randomness, no clock. */
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'start':
      return { phase: 'break', blocks: action.blocks, blockIndex: 0, trialInBlock: 0 }
    case 'continue':
      return state.phase === 'break' ? { ...state, phase: 'wait' } : state
    case 'showCue':
      return state.phase === 'wait' ? { ...state, phase: 'cue' } : state
    case 'respond': {
      if (state.phase !== 'cue') return state
      if (state.trialInBlock + 1 < TRIALS_PER_BLOCK) {
        return { ...state, phase: 'wait', trialInBlock: state.trialInBlock + 1 }
      }
      if (state.blockIndex + 1 < state.blocks.length) {
        return { ...state, phase: 'break', blockIndex: state.blockIndex + 1, trialInBlock: 0 }
      }
      return { ...state, phase: 'done' }
    }
    case 'stop':
      return initialState
  }
}

// ---------------------------------------------------------------------------
// Table and summary definitions (module scope: stable identities).

const col = resultColumns<HickTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('options', { header: 'Options' }),
  col.accessor('bits', { header: 'Bits' }),
  col.accessor('command', { header: 'Asked for' }),
  col.accessor('correct', { header: 'Correct', cell: (info) => (info.getValue() ? 'Yes' : 'No') }),
  col.accessor('timeMs', { header: 'Reaction time', cell: (info) => formatMs(info.getValue()) }),
  col.accessor('input', { header: 'Input' }),
])

const summaries: Summary<HickTrial>[] = [
  { column: 'timeMs', values: (rows) => rows.filter((r) => r.correct).map((r) => r.timeMs), format: formatMs },
  {
    column: 'correct',
    values: (rows) => rows.map((r) => (r.correct ? 1 : 0)),
    format: (v) => `${Math.round(v * 100)}%`,
    meanOnly: true,
  },
]

const TOTAL = SET_SIZES.length * TRIALS_PER_BLOCK

// ---------------------------------------------------------------------------

export function HickDemo() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { trials, add, reset } = useTrials<HickTrial>()
  const baseline = useSessionResult('reaction')

  // Values that must survive renders but never cause one: refs.
  const cueShownAt = useRef(0)
  const resultsRef = useRef<HTMLHeadingElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const cueRef = useRef<HTMLDivElement>(null)

  const block = state.blocks[state.blockIndex]
  const target = block?.targets[state.trialInBlock]
  const trialNumber = state.blockIndex * TRIALS_PER_BLOCK + state.trialInBlock + 1

  // Foreperiod: wait a random 0.8–1.6 s before showing the cue, so you
  // can't anticipate it. The cleanup cancels the timer if the phase
  // changes first (Stop, or leaving the page).
  useEffect(() => {
    if (state.phase !== 'wait') return
    const timer = window.setTimeout(() => dispatch({ type: 'showCue' }), 800 + Math.random() * 800)
    return () => window.clearTimeout(timer)
  }, [state.phase, state.trialInBlock])

  // Start the clock once the cue is committed to the screen. Effects run
  // after React has updated the DOM, so this is closer to what you saw
  // than reading the clock inside the event that requested the cue.
  useEffect(() => {
    if (state.phase === 'cue') cueShownAt.current = performance.now()
  }, [state.phase, state.trialInBlock])

  // Focus management between blocks and at the end.
  useEffect(() => {
    if (state.phase === 'break') continueRef.current?.focus()
    // Begin/Continue just unmounted: park focus on the cue box, a neutral
    // spot where Enter does nothing and Tab leads straight to the options.
    if (state.phase === 'wait' && document.activeElement === document.body) cueRef.current?.focus()
    if (state.phase === 'done') resultsRef.current?.focus()
  }, [state.phase])

  function respond(choice: string, input: HickTrial['input']) {
    if (state.phase !== 'cue' || !block || !target) return
    const trial: HickTrial = {
      trial: trialNumber,
      options: block.size,
      bits: Math.log2(block.size),
      command: target,
      correct: choice === target,
      timeMs: performance.now() - cueShownAt.current,
      input,
    }
    add(trial)
    dispatch({ type: 'respond' })
    // Last choice of the run: share the per-round means with the reaction-time demo.
    if (trialNumber === TOTAL) {
      const correct = [...trials, trial].filter((t) => t.correct)
      const byOptions = SET_SIZES.map((options) => ({
        options,
        meanMs: mean(correct.filter((t) => t.options === options).map((t) => t.timeMs)),
      })).filter((o): o is { options: (typeof SET_SIZES)[number]; meanMs: number } => o.meanMs !== undefined)
      publishResult('hick', { byOptions, trials: correct.length })
    }
  }

  // Keyboard answers: a global listener while a trial is running.
  // `respond` changes every render, so the effect re-subscribes with the
  // fresh one; the cleanup removes the old listener first.
  useEffect(() => {
    if (state.phase !== 'cue' || !block) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const index = KEYS.indexOf(event.key.toLowerCase() as (typeof KEYS)[number])
      const choice = index >= 0 ? block?.options[index] : undefined
      if (choice) {
        event.preventDefault()
        respond(choice, 'keyboard')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function start() {
    reset()
    dispatch({ type: 'start', blocks: planBlocks() })
  }

  const chart = useMemo(() => {
    const points = trials
      .filter((t) => t.correct)
      .map((t) => ({ x: t.bits, y: t.timeMs, label: `${t.options} options: ${Math.round(t.timeMs)} ms` }))
    return { points, fit: linearFit(points) }
  }, [trials])

  const running = state.phase === 'wait' || state.phase === 'cue' || state.phase === 'break'
  const cols = block && block.size >= 4 ? 'grid-cols-4' : 'grid-cols-2'

  let status: string
  switch (state.phase) {
    case 'idle':
      status = `${TOTAL} quick choices in four rounds, about three minutes.`
      break
    case 'break':
      status = `Round ${state.blockIndex + 1} of ${SET_SIZES.length}: ${block?.size} options.`
      break
    case 'wait':
    case 'cue':
      status = `Round ${state.blockIndex + 1} of ${SET_SIZES.length} · choice ${state.trialInBlock + 1} of ${TRIALS_PER_BLOCK}`
      break
    case 'done': {
      const correct = trials.filter((t) => t.correct)
      status = `Done: ${correct.length} of ${trials.length} correct, mean ${formatMs(mean(correct.map((t) => t.timeMs)))}.`
      break
    }
  }

  return (
    <DemoPage
      demo="/hick"
      title="Hick's law"
      intro={
        <>
          <p>
            The more options you have, the longer it takes to choose one, but not in a straight line. William Hick and
            Ray Hyman found in the early 1950s that each doubling of the options adds about the same amount of time, and
            the law is still treated as a basic principle of interface design.
          </p>
          <p>A word appears; pick the matching command as fast as you can. Four rounds: 2, 4, 8 and 16 options.</p>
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

        <div className="rounded-lg border border-line bg-sunken p-6">
          {state.phase === 'idle' && (
            <p className="py-16 text-center text-muted">Press Start. The options appear here.</p>
          )}
          {state.phase === 'done' && (
            <p className="py-16 text-center text-muted">All done. Your results are below.</p>
          )}
          {state.phase === 'break' && block && (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="text-lg">
                Next round: <strong className="font-semibold">{block.size} options</strong>.
              </p>
              <p className="max-w-md text-muted">
                Click the matching command, or press the key shown on it. Accuracy first, then speed.
              </p>
              <Button ref={continueRef} onClick={() => dispatch({ type: 'continue' })}>
                {state.blockIndex === 0 ? 'Begin' : 'Continue'}
              </Button>
            </div>
          )}
          {(state.phase === 'wait' || state.phase === 'cue') && block && (
            <div className="space-y-6">
              <div
                ref={cueRef}
                tabIndex={-1}
                className="grid min-h-24 place-items-center rounded-md bg-surface p-4 focus:outline-none"
                aria-live="assertive"
              >
                {state.phase === 'cue' && target ? (
                  <p className="text-3xl font-semibold">{target}</p>
                ) : (
                  <p className="text-muted">Get ready…</p>
                )}
              </div>
              <ul className={`mx-auto grid max-w-3xl gap-3 ${cols}`}>
                {block.options.map((option, index) => (
                  <li key={option}>
                    <button
                      type="button"
                      onClick={(event) => respond(option, event.detail === 0 ? 'keyboard' : 'pointer')}
                      className="flex min-h-14 w-full items-center justify-between gap-2 rounded-md border border-edge bg-surface px-4 py-3 text-left hover:border-accent"
                    >
                      <span>{option}</span>
                      <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs uppercase text-muted">
                        {KEYS[index]}
                      </kbd>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <ScatterChart
          points={chart.points}
          fit={chart.fit}
          xTicks={[0, 1, 2, 3, 4]}
          xLabel="Information in the choice (bits) = log₂(number of options)"
          yLabel="Reaction time (ms)"
          description="Your reaction time for each correct choice plotted against the number of options, in bits."
          fitLabel={(f) => `time ≈ ${Math.round(f.a)} + ${Math.round(f.b)} ms × bits`}
        />
        <p className="max-w-3xl text-muted">
          {baseline ? (
            <>
              For comparison, your simple reaction time in this visit, with no choice at all, was a median of{' '}
              {formatMs(baseline.medianMs)}. The <Link to="/reaction-time">reaction-time demo</Link> plots the two side
              by side.
            </>
          ) : (
            <>
              For a baseline with no choice at all, try the <Link to="/reaction-time">simple reaction-time demo</Link>{' '}
              in this visit; it then shows your times next to these.
            </>
          )}
        </p>
        <ResultsTable
          caption="One row per choice. Mean and median times use correct answers only."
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
              In 1952 William Hick, and a year later Ray Hyman, found that choice reaction time grows with the{' '}
              <em>logarithm</em> of the number of equally likely options. Going from 2 to 4 options costs about as much
              as going from 8 to 16: each doubling adds one bit and a fixed slice of time. Hyman&rsquo;s title frames
              the cause as <em>stimulus information</em>: how much the signal tells you, measured in bits.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Hick linked choice reaction time to the number of possible stimulus&ndash;response pairs: a signal
              appears, and the person makes the response that belongs to it as fast as possible. The original
              experiments used lamps and keys.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              Proctor and Schneider&rsquo;s 2018 review calls Hick&rsquo;s law a fundamental principle in
              human&ndash;computer interaction design, and also discusses the findings that challenge it:
            </p>
            <NoteList>
              <li>
                <strong className="font-semibold">Stimulus&ndash;response compatibility:</strong> how naturally each
                response maps onto its signal.
              </li>
              <li>
                <strong className="font-semibold">Practice:</strong> how well people have learned the mapping.
              </li>
              <li>
                <strong className="font-semibold">Very large set sizes:</strong> many more options than the classic
                experiments used.
              </li>
              <li>
                <strong className="font-semibold">Sequential dependencies:</strong> the effect of what came on the
                previous trials.
              </li>
            </NoteList>
            <p>So the law is a good first approximation, not a fixed cost you can calculate for any menu.</p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              Here you find a named command in a grid, so part of the extra time is visual search, which also grows
              with the number of options. The rounds always run from 2 to 16 options, so practice builds up as the
              sets grow, and eight choices per round is a small sample. Treat your slope as a rough personal estimate.
            </p>
          </>
        }
        sources={[
          { label: 'Hick (1952), Quarterly Journal of Experimental Psychology 4(1)', href: 'https://doi.org/10.1080/17470215208416600' },
          { label: 'Hyman (1953), Journal of Experimental Psychology 45(3)', href: 'https://doi.org/10.1037/h0056940' },
          {
            label: 'Proctor & Schneider (2018), Quarterly Journal of Experimental Psychology 71(6), a review',
            href: 'https://doi.org/10.1080/17470218.2017.1322622',
          },
        ]}
        ui={
          <>
            <p>Every option is a small cost for everyone who has to read past it. To keep decisions fast:</p>
            <NoteList>
              <li>
                Cut options nobody needs, and make the likely choice the default or the most prominent one, so most
                people don&rsquo;t have to choose at all.
              </li>
              <li>
                Group and order options in a way people can predict (by task, alphabetically, by frequency), so they know
                where to look instead of reading every item.
              </li>
              <li>
                Keep options in the same place every time. A familiar layout turns a search into a habit; menus that
                reorder themselves undo it.
              </li>
              <li>
                Show advanced options on request (progressive disclosure), but don&rsquo;t bury common ones: a submenu
                adds a second decision and a second movement.
              </li>
              <li>
                Remember the curve is logarithmic: going from 16 options to 8 saves about as much as going from 4 to 2.
                Clear labels and order often help more than removing items.
              </li>
            </NoteList>
          </>
        }
        example="Google's search homepage shows one field and two buttons. Dozens of other products wait behind the apps menu, so the common task needs no decision."
      />
    </DemoPage>
  )
}

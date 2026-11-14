import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { DotPlot } from '../../components/DotPlot'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { useCueClock } from '../../hooks/useCueClock'
import { useTrials } from '../../hooks/useTrials'
import { formatMs, median } from '../../lib/stats'
import { INKS, PANEL, PER_CONDITION, conditionLabel, inkOf, planTrials, type InkId, type PlannedTrial, type StroopTrial } from './stroop'

type Phase = { kind: 'idle' } | { kind: 'wait'; index: number } | { kind: 'cue'; index: number } | { kind: 'done' }

const col = resultColumns<StroopTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('condition', { header: 'Kind' }),
  col.accessor('word', { header: 'Word' }),
  col.accessor('ink', { header: 'Ink' }),
  col.accessor('answer', { header: 'You said' }),
  col.accessor('correct', { header: 'Correct', cell: (info) => (info.getValue() ? 'Yes' : 'No') }),
  col.accessor('timeMs', { header: 'Time', cell: (info) => formatMs(info.getValue()) }),
])

const summaries: Summary<StroopTrial>[] = [
  { column: 'timeMs', values: (rows) => rows.filter((r) => r.correct).map((r) => r.timeMs), format: formatMs },
  { column: 'correct', values: (rows) => rows.map((r) => (r.correct ? 1 : 0)), format: (v) => `${Math.round(v * 100)}%`, meanOnly: true },
]

const KINDS = ['XXXX', 'Matching word', 'Conflicting word'] as const

function timesOf(trials: readonly StroopTrial[], kind: StroopTrial['condition']) {
  return trials.filter((t) => t.correct && t.condition === kind).map((t) => t.timeMs)
}

export function StroopDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [plan, setPlan] = useState<PlannedTrial[]>([])
  const { trials, add, reset } = useTrials<StroopTrial>()
  const panelRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  const index = phase.kind === 'wait' || phase.kind === 'cue' ? phase.index : 0
  const current = plan[index]

  const shownAt = useCueClock({
    waiting: phase.kind === 'wait',
    showing: phase.kind === 'cue',
    trial: index,
    onCue: () => setPhase((p) => (p.kind === 'wait' ? { kind: 'cue', index: p.index } : p)),
    waitMs: [500, 900],
  })

  useEffect(() => {
    if (phase.kind === 'done') resultsRef.current?.focus()
  }, [phase.kind])

  function start() {
    reset()
    setPlan(planTrials())
    setPhase({ kind: 'wait', index: 0 })
    // Park focus on the panel: Start disappears, and keys 1–4 answer from anywhere.
    panelRef.current?.focus()
  }

  function respond(answer: InkId, timeStamp: number) {
    if (phase.kind !== 'cue' || !current) return
    add({
      trial: phase.index + 1,
      condition: conditionLabel[current.condition],
      word: current.word,
      ink: inkOf(current.ink).name,
      answer: inkOf(answer).name,
      correct: answer === current.ink,
      timeMs: timeStamp - shownAt.current,
    })
    const next = phase.index + 1
    setPhase(next < plan.length ? { kind: 'wait', index: next } : { kind: 'done' })
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    const ink = INKS.find((i) => i.key === event.key)
    if (!ink || phase.kind !== 'cue') return
    event.preventDefault()
    respond(ink.id, event.timeStamp)
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const neutral = median(timesOf(trials, 'XXXX'))
  const conflict = median(timesOf(trials, 'Conflicting word'))
  const running = phase.kind === 'wait' || phase.kind === 'cue'

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${PER_CONDITION * 3} words, about two minutes. Name the ink, not the word.`
      break
    case 'wait':
    case 'cue':
      status = `Word ${phase.index + 1} of ${plan.length}`
      break
    case 'done':
      status =
        neutral !== undefined && conflict !== undefined
          ? `Done. A conflicting word cost you ${formatMs(conflict - neutral)} over XXXX (medians, correct answers).`
          : `Done: ${trials.filter((t) => t.correct).length} of ${trials.length} correct.`
      break
  }

  return (
    <DemoPage
      demo="/stroop"
      title="Stroop interference"
      intro={
        <>
          <p>
            Reading is so automatic you can&rsquo;t switch it off. When a word says one colour and is printed in
            another, the word gets in the way of naming the colour, and you can measure the cost.
          </p>
          <p>
            Name the ink colour of each word as fast as you can, with keys 1&ndash;4 or the buttons. Ignore what the
            word says.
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

        <div className="space-y-4 rounded-lg border border-line bg-sunken p-4">
          <div
            ref={panelRef}
            tabIndex={-1}
            className="grid min-h-48 place-items-center rounded-md p-6 focus:outline-none"
            style={{ background: PANEL }}
          >
            {phase.kind === 'cue' && current ? (
              <p
                className="text-[clamp(2.5rem,7vw,4.5rem)] font-bold tracking-wide"
                style={{ color: inkOf(current.ink).hex }}
                aria-label={`The word ${current.word.toLowerCase()} in ${inkOf(current.ink).name.toLowerCase()} ink`}
              >
                {current.word}
              </p>
            ) : (
              <p className="text-center text-[#c9d1d3]">
                {phase.kind === 'idle' && 'Press Start. The words appear here.'}
                {phase.kind === 'wait' && <span aria-hidden="true" className="text-2xl">+</span>}
                {phase.kind === 'done' && 'All done. Your results are below.'}
              </p>
            )}
          </div>

          <div role="group" aria-label="Ink colour" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {INKS.map((ink) => (
              <button
                key={ink.id}
                type="button"
                aria-disabled={phase.kind !== 'cue'}
                onPointerDown={(e) => e.button === 0 && respond(ink.id, e.timeStamp)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    respond(ink.id, e.timeStamp)
                  }
                }}
                className="flex min-h-12 items-center justify-between gap-2 rounded-md border border-edge bg-surface px-4 py-2 text-left hover:border-accent aria-disabled:cursor-default"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block size-4 rounded-full ring-1 ring-edge"
                    style={{ background: ink.hex }}
                  />
                  {ink.name}
                </span>
                <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs text-muted">{ink.key}</kbd>
              </button>
            ))}
          </div>
        </div>
        <div className="max-w-3xl space-y-2 text-sm text-muted">
          <p>
            <strong className="font-semibold text-ink">Who this works for.</strong> The four inks were picked by
            simulating the three common kinds of colour blindness: every pair stays clearly apart in each. Blue and red
            have the same lightness, though, so the demo won&rsquo;t work for people who see no colour at all. It also
            needs sight, and it assumes you read English words fluently, because the effect comes from reading
            automatically.
          </p>
        </div>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <DotPlot
          categories={KINDS.map((kind) => {
            const values = timesOf(trials, kind)
            return {
              key: kind,
              label: kind,
              values,
              pointLabels: values.map((v) => `${kind}: ${Math.round(v)} ms`),
              accent: kind === 'Conflicting word',
            }
          })}
          yLabel="Time to name the ink (ms)"
          description="Your time to name the ink for each correct answer: XXXX, a matching colour word, and a conflicting colour word, with medians."
          formatY={(v) => `${Math.round(v)}`}
        />
        <ResultsTable
          caption="One row per word. The chart and the mean and median times use correct answers only."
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
              Naming the ink of a colour word that names a different colour is slower than naming a plain patch of
              colour. In J. Ridley Stroop&rsquo;s 1935 experiments, the time for 100 responses rose from 63.3 to 110.3
              seconds, an increase of 74 percent. The reverse hardly happens: reading the words aloud when they were
              printed in conflicting inks was slowed by a difference Stroop called not reliable.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Stroop timed students reading whole cards of 100 items aloud: colour words printed in black or in
              conflicting inks, colour patches, and words to be named by their ink. His first experiment used 70
              undergraduates and five colours: red, blue, green, brown and purple.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              The effect itself is one of the most studied in psychology: Colin MacLeod&rsquo;s 1991 review covered
              some 400 studies over 50 years and isolated 18 reliable findings any theory has to explain. Why it
              happens is less settled. MacLeod found the two leading explanations, that words are processed faster
              than colours and that reading is automatic, both wanting, and favoured theories in which the word and
              the colour are processed in parallel.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              You press a key instead of speaking, and each word is timed on its own instead of a whole card. Mapping
              four keys to four colours adds a step of its own, and the first few answers are slower while you learn
              it. Twelve words per kind is a small sample.
            </p>
          </>
        }
        sources={[
          { label: 'Stroop (1935), Journal of Experimental Psychology 18(6), full text', href: 'https://psychclassics.yorku.ca/Stroop/' },
          { label: 'MacLeod (1991), Psychological Bulletin 109(2), a review', href: 'https://doi.org/10.1037/0033-2909.109.2.163' },
          { label: 'MedlinePlus Genetics: colour vision deficiency', href: 'https://medlineplus.gov/genetics/condition/color-vision-deficiency/' },
        ]}
        ui={
          <>
            <p>
              Colour, icon and label are read at different speeds, and the fast signal arrives first. When they
              disagree, people slow down or act on the wrong one.
            </p>
            <NoteList>
              <li>
                Never let the signals contradict each other: a red &ldquo;Saved&rdquo;, a green &ldquo;Delete&rdquo;,
                a tick icon on an error message.
              </li>
              <li>
                Give each colour one meaning across the product. If red means error, don&rsquo;t also use it for the
                brand&rsquo;s primary button.
              </li>
              <li>
                Watch reused components: a success-styled toast reused for a failure message keeps its green and its
                tick.
              </li>
              <li>
                Keep the word as the source of truth and make colour and icon agree with it. About 1 in 12 men and 1
                in 200 women of Northern European ancestry have red&ndash;green colour vision deficiency (MedlinePlus),
                so the colour may not even reach them.
              </li>
            </NoteList>
          </>
        }
        example="GitHub shows pull-request status with colour, icon and word together: green with an open icon for “Open”, purple with a merge icon for “Merged”, red for “Closed”. The three always agree, so a glance at any one of them is enough."
      />
    </DemoPage>
  )
}

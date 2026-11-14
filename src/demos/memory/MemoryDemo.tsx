import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { DotPlot } from '../../components/DotPlot'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { useTrials } from '../../hooks/useTrials'
import {
  MAX_LENGTH,
  MIN_LENGTH,
  MS_PER_DIGIT,
  START_LENGTH,
  digitsOnly,
  groupDigits,
  layoutLabel,
  planLayouts,
  randomDigits,
  type Layout,
  type MemoryTrial,
} from './memory'

type Phase =
  | { kind: 'idle' }
  | { kind: 'ready' }
  | { kind: 'show' }
  | { kind: 'recall' }
  | { kind: 'feedback'; correct: boolean; typed: string }
  | { kind: 'done' }

const col = resultColumns<MemoryTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('layout', { header: 'Shown' }),
  col.accessor('length', { header: 'Digits' }),
  col.accessor('shown', { header: 'The string', cell: (info) => <span className="font-mono">{info.getValue()}</span> }),
  col.accessor('typed', { header: 'You typed', cell: (info) => <span className="font-mono">{info.getValue() || '–'}</span> }),
  col.accessor('correct', { header: 'Correct', cell: (info) => (info.getValue() ? 'Yes' : 'No') }),
])

const summaries: Summary<MemoryTrial>[] = [
  { column: 'correct', values: (rows) => rows.map((r) => (r.correct ? 1 : 0)), format: (v) => `${Math.round(v * 100)}%`, meanOnly: true },
]

const LAYOUTS = ['Ungrouped', 'Grouped in threes'] as const

/** The digits as shown: evenly spaced, or in groups with clear gaps between them. */
function DigitString({ digits, layout }: { digits: string; layout: Layout }) {
  if (layout === 'ungrouped') {
    return <p className="font-mono text-[clamp(1.75rem,4.5vw,3rem)] font-semibold tracking-[0.35em]">{digits}</p>
  }
  return (
    <p className="flex flex-wrap justify-center gap-x-[1.1em] font-mono text-[clamp(1.75rem,4.5vw,3rem)] font-semibold tracking-[0.06em]">
      {groupDigits(digits).map((g, i) => (
        <span key={i}>{g}</span>
      ))}
    </p>
  )
}

export function MemoryDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [layouts, setLayouts] = useState<Layout[]>([])
  const [index, setIndex] = useState(0)
  const [lengths, setLengths] = useState<Record<Layout, number>>({ ungrouped: START_LENGTH, grouped: START_LENGTH })
  const [digits, setDigits] = useState('')
  const [typed, setTyped] = useState('')
  const { trials, add, reset } = useTrials<MemoryTrial>()
  const inputId = useId()
  const stageRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)

  const layout = layouts[index] ?? 'ungrouped'

  // A short pause, then the digits for 600 ms each, then the answer box.
  useEffect(() => {
    if (phase.kind === 'ready') {
      const timer = window.setTimeout(() => setPhase({ kind: 'show' }), 700)
      return () => window.clearTimeout(timer)
    }
    if (phase.kind === 'show') {
      const timer = window.setTimeout(() => setPhase({ kind: 'recall' }), digits.length * MS_PER_DIGIT)
      return () => window.clearTimeout(timer)
    }
  }, [phase.kind, digits])

  useEffect(() => {
    if (phase.kind === 'recall') inputRef.current?.focus()
    if (phase.kind === 'feedback') nextRef.current?.focus()
    if (phase.kind === 'done') resultsRef.current?.focus()
  }, [phase.kind])

  function begin(trialIndex: number, plan: Layout[], current: Record<Layout, number>) {
    const l = plan[trialIndex] ?? 'ungrouped'
    setIndex(trialIndex)
    setDigits(randomDigits(current[l]))
    setTyped('')
    setPhase({ kind: 'ready' })
    stageRef.current?.focus()
  }

  function start() {
    const plan = planLayouts()
    const fresh = { ungrouped: START_LENGTH, grouped: START_LENGTH }
    reset()
    setLayouts(plan)
    setLengths(fresh)
    begin(0, plan, fresh)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (phase.kind !== 'recall') return
    const answer = digitsOnly(typed)
    const correct = answer === digits
    add({ trial: index + 1, layout: layoutLabel[layout], length: digits.length, shown: digits, typed: answer, correct })
    // One staircase per layout: one digit longer after a right answer, one shorter after a wrong one.
    setLengths((l) => ({
      ...l,
      [layout]: Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, l[layout] + (correct ? 1 : -1))),
    }))
    setPhase({ kind: 'feedback', correct, typed: answer })
  }

  function next() {
    if (index + 1 < layouts.length) begin(index + 1, layouts, lengths)
    else setPhase({ kind: 'done' })
  }

  const best = useMemo(
    () =>
      Object.fromEntries(
        LAYOUTS.map((l) => [l, Math.max(0, ...trials.filter((t) => t.layout === l && t.correct).map((t) => t.length))]),
      ) as Record<(typeof LAYOUTS)[number], number>,
    [trials],
  )

  const running = phase.kind !== 'idle' && phase.kind !== 'done'

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${layouts.length || 14} strings of digits, about three minutes. Keyboard only, or type on screen.`
      break
    case 'ready':
    case 'show':
      status = `String ${index + 1} of ${layouts.length}: ${digits.length} digits, ${layout === 'grouped' ? 'grouped' : 'ungrouped'}. Remember them.`
      break
    case 'recall':
      status = `String ${index + 1} of ${layouts.length}: type the digits in order.`
      break
    case 'feedback':
      status = phase.correct ? `String ${index + 1}: right.` : `String ${index + 1}: not quite.`
      break
    case 'done':
      status = `Done. Longest string you got right: ${best.Ungrouped || 'none'} digits ungrouped, ${best['Grouped in threes'] || 'none'} grouped.`
      break
  }

  return (
    <DemoPage
      demo="/memory-span"
      title="Memory span and chunking"
      intro={
        <>
          <p>
            How many digits can you hold in your head for a few seconds? Fewer than you&rsquo;d hope, and the limit is
            set by chunks, not digits: group the same digits into threes and you can carry more of them.
          </p>
          <p>
            A string of digits appears for a moment, then disappears; type it back. Strings get one digit longer when
            you&rsquo;re right and one shorter when you&rsquo;re not, separately for ungrouped and grouped strings.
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

        <div ref={stageRef} tabIndex={-1} className="grid min-h-56 focus:outline-none place-items-center rounded-lg border border-line bg-sunken p-6 text-center">
          {phase.kind === 'idle' && <p className="text-muted">Press Start. The digits appear here.</p>}
          {phase.kind === 'ready' && (
            <p className="text-muted">
              <span aria-hidden="true" className="text-2xl">+</span>
              <span className="sr-only">Get ready.</span>
            </p>
          )}
          {phase.kind === 'show' && <DigitString digits={digits} layout={layout} />}
          {phase.kind === 'recall' && (
            <form onSubmit={submit} className="flex w-full max-w-md flex-col items-stretch gap-3">
              <label htmlFor={inputId} className="font-medium">
                Type the {digits.length} digits in order
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                aria-describedby={`${inputId}-hint`}
                className="rounded-md border border-edge bg-surface px-4 py-3 text-center font-mono text-2xl tracking-[0.2em]"
              />
              <p id={`${inputId}-hint`} className="text-sm text-muted">
                Spaces are fine; only the digits count. Press Enter when done.
              </p>
              <Button type="submit">Check</Button>
            </form>
          )}
          {phase.kind === 'feedback' && (
            <div className="space-y-4">
              <p className="text-lg">
                {phase.correct ? 'Right: ' : 'Not quite. It was '}
                <span className="font-mono font-semibold tracking-wider">{digits}</span>
                {!phase.correct && (
                  <>
                    ; you typed <span className="font-mono tracking-wider">{phase.typed || 'nothing'}</span>
                  </>
                )}
                .
              </p>
              <Button ref={nextRef} onClick={next}>
                {index + 1 < layouts.length ? 'Next string' : 'See your results'}
              </Button>
            </div>
          )}
        </div>
        <p className="text-sm text-muted">
          Each digit stays on screen for {MS_PER_DIGIT} ms, the same for both layouts, so only the grouping differs.
          A visual task: the digits are not read aloud.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <DotPlot
          categories={LAYOUTS.map((l, i) => {
            const values = trials.filter((t) => t.layout === l && t.correct).map((t) => t.length)
            return { key: l, label: l, values, pointLabels: values.map((v) => `${v} digits, right`), accent: i === 1 }
          })}
          yLabel="Digits recalled correctly"
          description="The length of every string you recalled correctly, ungrouped and grouped in threes, with medians."
          formatY={(v) => String(Math.round(v * 10) / 10)}
        />
        <ResultsTable
          caption="One row per string. The chart shows the strings you got right; the staircase means lengths hover around your limit."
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
              In 1956 George Miller found that the span of immediate memory is about seven items, and that it seems
              almost independent of how much information each item carries: what counts is the number of chunks.
              Recoding many small items into fewer, bigger chunks is, in his words, an extremely powerful weapon for
              holding more.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              Span tasks present a list, such as digits, and ask for it back in order; the longest list recalled
              correctly is the span. Nelson Cowan&rsquo;s 2010 review argues that when rehearsal and chunking are
              controlled, a central store holds only about 3 to 5 meaningful items in young adults; when rehearsal was
              blocked, adults remembered about 3.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              So &ldquo;seven, plus or minus two&rdquo; is what people manage with all their strategies, not a fixed
              size of memory. Cowan stresses that the smaller limit can be observed only if rehearsal is prevented,
              and that in tasks where the list length is unpredictable, people recall only the last 3 to 5 digits.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              You see the whole string at once and can rehearse it silently, so your span here mixes both effects.
              Groups of three are this demo&rsquo;s choice. Seven strings per layout and a simple one-up, one-down
              staircase give a rough estimate, and the first strings warm you up.
            </p>
          </>
        }
        sources={[
          { label: 'Miller (1956), Psychological Review 63(2), full text', href: 'https://psychclassics.yorku.ca/Miller/' },
          { label: 'Cowan (2010), Current Directions in Psychological Science 19(1), full text', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034/' },
          { label: 'Understanding SC 3.3.7 Redundant Entry', href: 'https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html' },
          {
            label: 'Understanding SC 3.3.8 Accessible Authentication (Minimum)',
            href: 'https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html',
          },
        ]}
        ui={
          <>
            <p>
              Working memory is small and easily wiped by the next thing on screen. Design so people don&rsquo;t have
              to use it:
            </p>
            <NoteList>
              <li>
                Show codes and long numbers in groups (reference numbers, IBANs, confirmation codes), and accept them
                back with or without spaces.
              </li>
              <li>
                Never make people carry data from one screen to another. Offer a copy button, prefill what they already
                gave you (WCAG 3.3.7 Redundant Entry, level A), and keep the reference visible where they need it.
              </li>
              <li>
                Let people paste one-time codes and use password managers. WCAG 3.3.8 Accessible Authentication
                (Minimum), level AA, counts remembering or transcribing information as a cognitive function test, and
                says it must be possible at least to paste a verification code.
              </li>
              <li>
                Keep things that must be compared side by side on one screen, instead of asking people to remember one
                option while they look at the next.
              </li>
            </NoteList>
          </>
        }
        example="payment cards print the 16-digit number in four groups of four. The digits are the same; the groups turn sixteen items into four chunks you can read out and check."
      />
    </DemoPage>
  )
}

import { useEffect, useEffectEvent, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { DotPlot } from '../../components/DotPlot'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { useTrials } from '../../hooks/useTrials'
import {
  CHANGES,
  FADE_MS,
  SPLASH_MS,
  TIMEOUT_MS,
  planTrials,
  techniqueLabel,
  type ChangeId,
  type ChangeTrial,
  type Outcome,
  type PlannedTrial,
} from './change'
import { DashboardScene } from './DashboardScene'

type Phase =
  | { kind: 'idle' }
  | { kind: 'before'; index: number }
  | { kind: 'after'; index: number; startAt: number }
  | { kind: 'pick'; index: number; seconds: number }
  | { kind: 'reveal'; index: number; outcome: Outcome; seconds: number | null }
  | { kind: 'done' }

const col = resultColumns<ChangeTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Scene' }),
  col.accessor('technique', { header: 'How it changed' }),
  col.accessor('change', { header: 'What changed' }),
  col.accessor('interest', { header: 'Interest' }),
  col.accessor('outcome', { header: 'You' }),
  col.accessor('seconds', {
    header: 'Time to notice',
    cell: (info) => {
      const v = info.getValue()
      return v === null ? '–' : `${v.toFixed(1)} s`
    },
  }),
])

const summaries: Summary<ChangeTrial>[] = [
  {
    column: 'outcome',
    values: (rows) => rows.map((r) => (r.outcome === 'Found' ? 1 : 0)),
    format: (v) => `${Math.round(v * 100)}% found`,
    meanOnly: true,
  },
  {
    column: 'seconds',
    values: (rows) => rows.filter((r) => r.outcome === 'Found' && r.seconds !== null).map((r) => r.seconds!),
    format: (v) => `${v.toFixed(1)} s`,
  },
]

const TECHNIQUES = ['Sudden', 'Mudsplash', 'Slow fade'] as const

export function ChangeDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [plan, setPlan] = useState<PlannedTrial[]>([])
  const [now, setNow] = useState(0)
  const [note, setNote] = useState('')
  const [choice, setChoice] = useState<ChangeId | 'unsure' | null>(null)
  const { trials, add, reset } = useTrials<ChangeTrial>()
  const stageRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const resultsRef = useRef<HTMLHeadingElement>(null)
  const choiceName = useId()

  const index = 'index' in phase ? phase.index : 0
  const current = plan[index]

  function record(outcome: Outcome, seconds: number | null) {
    if (!current) return
    add({
      trial: index + 1,
      technique: techniqueLabel[current.technique],
      change: current.change.label,
      interest: current.change.interest === 'central' ? 'Central' : 'Marginal',
      outcome,
      seconds,
    })
    setPhase({ kind: 'reveal', index, outcome, seconds })
  }

  // Before the change: a random wait with the dashboard on screen.
  useEffect(() => {
    if (phase.kind !== 'before' || !current) return
    const timer = window.setTimeout(() => {
      const startAt = performance.now()
      setNow(startAt)
      setPhase({ kind: 'after', index: phase.index, startAt })
    }, current.beforeMs)
    return () => window.clearTimeout(timer)
  }, [phase, current])

  // After the change starts: a 10-per-second clock drives the fade, hides
  // the mudsplashes and ends the trial as missed after the time-out. A
  // timer instead of a CSS transition, because the reduced-motion rule
  // would make a transition instant, and a slow fade isn't motion.
  const tick = useEffectEvent(() => {
    if (phase.kind !== 'after') return
    const t = performance.now()
    setNow(t)
    if (t - phase.startAt > TIMEOUT_MS) record('Missed', null)
  })
  useEffect(() => {
    if (phase.kind !== 'after') return
    const timer = window.setInterval(tick, 100)
    return () => window.clearInterval(timer)
  }, [phase.kind])

  useEffect(() => {
    if (phase.kind === 'reveal') nextRef.current?.focus()
    if (phase.kind === 'done') resultsRef.current?.focus()
  }, [phase.kind])

  function start() {
    reset()
    setPlan(planTrials())
    setNote('')
    setPhase({ kind: 'before', index: 0 })
    stageRef.current?.focus()
  }

  function seeIt() {
    if (phase.kind === 'before') {
      setNote('Nothing has changed yet. Keep watching.')
      return
    }
    if (phase.kind !== 'after') return
    setNote('')
    setChoice(null)
    setPhase({ kind: 'pick', index: phase.index, seconds: (performance.now() - phase.startAt) / 1000 })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (phase.kind !== 'pick' || !current || choice === null) return
    record(choice === 'unsure' ? 'Not sure' : choice === current.change.id ? 'Found' : 'Wrong part', phase.seconds)
  }

  function next() {
    const n = index + 1
    if (n < plan.length) {
      setPhase({ kind: 'before', index: n })
      stageRef.current?.focus()
    } else setPhase({ kind: 'done' })
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== ' ' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (phase.kind !== 'before' && phase.kind !== 'after') return
    // Leave Space alone on real controls (Stop, links): only the stage and the page body answer.
    const target = event.target as HTMLElement
    if (target.closest('button, a, input, select, textarea') && target !== stageRef.current) return
    event.preventDefault()
    seeIt()
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // What the scene shows right now.
  let progress = 0
  let splashes: PlannedTrial['splashes'] = []
  if (current && phase.kind === 'after') {
    const elapsed = Math.max(0, now - phase.startAt)
    progress = current.technique === 'fade' ? elapsed / FADE_MS : 1
    if (current.technique === 'mudsplash' && elapsed < SPLASH_MS) splashes = current.splashes
  }
  if (phase.kind === 'reveal') progress = 1

  const watching = phase.kind === 'before' || phase.kind === 'after'
  const running = watching || phase.kind === 'pick' || phase.kind === 'reveal'
  const found = (t: (typeof TECHNIQUES)[number]) => trials.filter((r) => r.technique === t && r.outcome === 'Found')

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${CHANGES.length} short scenes, about three minutes.`
      break
    case 'before':
    case 'after':
      status = note || `Scene ${index + 1} of ${plan.length}: watch the dashboard. Press Space the moment something changes.`
      break
    case 'pick':
      status = `Scene ${index + 1} of ${plan.length}: what changed?`
      break
    case 'reveal':
      status = `Scene ${index + 1} of ${plan.length}: ${phase.outcome === 'Found' ? 'found' : phase.outcome === 'Missed' ? 'missed' : 'not quite'}.`
      break
    case 'done':
      status = `Done: you found ${trials.filter((t) => t.outcome === 'Found').length} of ${trials.length} changes. ${TECHNIQUES.map((t) => `${t}: ${found(t).length} of ${trials.filter((r) => r.technique === t).length}`).join(', ')}.`
      break
  }

  return (
    <DemoPage
      demo="/change-blindness"
      title="Change blindness"
      intro={
        <>
          <p>
            You feel you see the whole screen. You don&rsquo;t: you see what you attend to, and a change elsewhere can
            go unnoticed if nothing draws your eye to it, even when it&rsquo;s large and in plain view.
          </p>
          <p>
            Watch a dashboard. In each scene one thing changes: suddenly, during a brief splash of blobs, or as a slow
            fade. Press Space the moment you notice, then say what changed.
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

        <div className="rounded-lg border border-line bg-sunken p-4">
          <div ref={stageRef} tabIndex={-1} className="mx-auto max-w-4xl focus:outline-none">
            {phase.kind === 'pick' && current ? (
              <form onSubmit={submit} className="rounded-md bg-surface p-5">
                <fieldset>
                  <legend className="font-semibold">What changed? You noticed it after {phase.seconds.toFixed(1)} s.</legend>
                  <div className="mt-3 grid gap-x-6 gap-y-1 md:grid-cols-2 lg:grid-cols-3">
                    {CHANGES.map((c, i) => (
                      <label key={c.id} className="flex items-center gap-2 rounded-sm px-1 py-1 hover:bg-sunken">
                        <input
                          type="radio"
                          name={choiceName}
                          value={c.id}
                          checked={choice === c.id}
                          onChange={() => setChoice(c.id)}
                          autoFocus={i === 0}
                          className="accent-accent"
                        />
                        {c.label}
                      </label>
                    ))}
                    <label className="flex items-center gap-2 rounded-sm px-1 py-1 hover:bg-sunken">
                      <input
                        type="radio"
                        name={choiceName}
                        value="unsure"
                        checked={choice === 'unsure'}
                        onChange={() => setChoice('unsure')}
                        className="accent-accent"
                      />
                      I&rsquo;m not sure
                    </label>
                  </div>
                </fieldset>
                <Button type="submit" className="mt-4" aria-disabled={choice === null}>
                  Answer
                </Button>
              </form>
            ) : (
              <DashboardScene
                active={phase.kind === 'after' || phase.kind === 'reveal' ? current?.change.id : undefined}
                progress={progress}
                highlight={phase.kind === 'reveal'}
                splashes={splashes}
                label={
                  phase.kind === 'reveal' && current
                    ? `The dashboard, with the change outlined: ${current.change.label.toLowerCase()}.`
                    : 'A mock operations dashboard with figures, a bar chart and a table of orders.'
                }
              />
            )}
          </div>

          {watching && (
            <div className="mt-4 flex justify-center">
              <Button onClick={seeIt}>
                I see a change <kbd className="rounded-sm border border-white/40 px-1.5 font-mono text-xs">Space</kbd>
              </Button>
            </div>
          )}

          {phase.kind === 'reveal' && current && (
            <div className="mx-auto mt-4 max-w-2xl space-y-3 rounded-md bg-surface p-4">
              <p>
                {phase.outcome === 'Found' && `Yes. You noticed it after ${phase.seconds?.toFixed(1)} s. `}
                {phase.outcome === 'Wrong part' && 'Something did change, but not that. '}
                {phase.outcome === 'Not sure' && 'Here’s what it was. '}
                {phase.outcome === 'Missed' && `It changed ${(TIMEOUT_MS / 1000).toFixed(0)} seconds ago and stayed changed. `}
                <strong className="font-semibold">{current.change.label}</strong>: {current.change.before} became{' '}
                {current.change.after}
                {current.technique === 'mudsplash' && ', at the moment the blobs appeared'}
                {current.technique === 'fade' && `, fading over ${FADE_MS / 1000} seconds`}
                {current.technique === 'sudden' && ', all at once'}. It&rsquo;s outlined above.
              </p>
              <Button ref={nextRef} onClick={next}>
                {index + 1 < plan.length ? 'Next scene' : 'See your results'}
              </Button>
            </div>
          )}
        </div>
        <p className="text-sm text-muted">
          No flicker: the blobs appear once, for under half a second, and the fade is gradual. It&rsquo;s a visual
          task and needs sight. Knowing that a change is coming makes it easier than in real life.
        </p>
      </Section>

      <Section title="Your results" id="results" headingRef={resultsRef}>
        <DotPlot
          categories={TECHNIQUES.map((t) => {
            const f = found(t)
            const missed = trials.filter((r) => r.technique === t && r.outcome !== 'Found').length
            return {
              key: t,
              label: missed > 0 ? `${t} (${missed} not found)` : t,
              values: f.map((r) => r.seconds ?? 0),
              pointLabels: f.map((r) => `${r.change}: ${(r.seconds ?? 0).toFixed(1)} s`),
              accent: t !== 'Sudden',
            }
          })}
          yLabel="Seconds to notice"
          description="Seconds from the start of each change to your press, for changes you found, by how the change happened."
          formatY={(v) => `${Math.round(v * 10) / 10} s`}
        />
        <ResultsTable
          caption="One row per scene. Time runs from the start of the change (for a fade, its very first step) to your press. Central or marginal is this demo's own judgement of what a dashboard user looks at first."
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
              A change usually draws attention through its own signal: the movement or flash at the spot where
              something changed. Hide that signal, and large changes in plain view go unnoticed. That&rsquo;s change
              blindness. Rensink, O&rsquo;Regan and Clark (1997) concluded that observers never form a complete,
              detailed representation of their surroundings, and that attention is needed to perceive a change.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <NoteList>
              <li>
                <strong className="font-semibold">Blank fields (1997).</strong> An original and a modified scene
                alternated with brief blanks between them. Identifying the change became extremely difficult, even when
                it was large and made repeatedly. It was much faster with a verbal cue, so poor visibility was not the
                cause, and faster for objects considered important in the scene.
              </li>
              <li>
                <strong className="font-semibold">Mudsplashes (1999).</strong> O&rsquo;Regan, Rensink and Clark showed
                that a few small, high-contrast marks spattered over a scene, without covering the change, were enough
                for large changes to go unnoticed.
              </li>
              <li>
                <strong className="font-semibold">Gradual change (2000).</strong> Simons, Franconeri and Reimer found
                that when a change is gradual enough, the change signal doesn&rsquo;t seem to draw attention at all: no
                disruption is needed. In one experiment, people even detected more changes with a disruption than
                without.
              </li>
            </NoteList>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <p>
              Simons and colleagues stress that these changes would consistently be detected if they happened
              instantly, which is why the sudden scenes here are the control. They also discuss their results in terms
              of what people believe about their own ability to notice changes: most of us expect to catch far more
              than we do.
            </p>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              The classic flicker method alternates scenes several times a second; this demo avoids it on purpose and
              uses only single splashes and slow fades. You know a change is coming and you&rsquo;re watching for it,
              which real users aren&rsquo;t. Four scenes per technique is a small sample, and which elements count as
              central is this demo&rsquo;s judgement.
            </p>
          </>
        }
        sources={[
          { label: 'Rensink, O’Regan & Clark (1997), Psychological Science 8(5)', href: 'https://doi.org/10.1111/j.1467-9280.1997.tb00427.x' },
          { label: 'O’Regan, Rensink & Clark (1999), Nature 398, abstract on the author’s page', href: 'https://www2.psych.ubc.ca/~rensink/publications/abs.99.5.html' },
          { label: 'Simons, Franconeri & Reimer (2000), Perception 29(10)', href: 'https://doi.org/10.1068/p3104' },
        ]}
        ui={
          <>
            <p>
              Anything that updates away from where people are looking, or that changes slowly, can go unseen.
              Interfaces cause both all the time: a full-page refresh is a mudsplash, and a number that drifts is a
              slow fade.
            </p>
            <NoteList>
              <li>
                Update only what changed and keep the rest of the screen still. Re-rendering a whole panel, or flashing
                a loading state over it, hides which value moved.
              </li>
              <li>
                Mark changes in a way that lasts: an &ldquo;updated&rdquo; marker until the person has seen it, or a
                summary such as &ldquo;3 values changed since your last visit&rdquo;. A brief highlight alone is easy to
                miss for someone looking elsewhere.
              </li>
              <li>
                Show the change itself, not just the new value: a delta, a trend arrow, the old value struck through.
              </li>
              <li>
                Put critical updates where attention already is, and announce them to screen-reader users with a polite
                live region.
              </li>
            </NoteList>
          </>
        }
        example="Slack draws a line labelled “New” above the first message you haven’t read, so messages that arrived while you were looking elsewhere aren’t lost in the scroll."
      />
    </DemoPage>
  )
}

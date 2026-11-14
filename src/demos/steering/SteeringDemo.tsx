import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, NoteHeading, NoteList, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { formatMs, linearFit, mean } from '../../lib/stats'
import { CENTRE_Y, STAGE, START_ZONE, planTrials, tunnelOf, type PlannedTrial, type SteeringTrial } from './steering'

type Phase =
  | { kind: 'idle' }
  | { kind: 'ready'; index: number; errors: number; message?: string }
  | { kind: 'steering'; index: number; errors: number; startAt: number | null }
  | { kind: 'done' }

const col = resultColumns<SteeringTrial>()
const columns = col.columns([
  col.accessor('trial', { header: 'Trial' }),
  col.accessor('length', { header: 'Length' }),
  col.accessor('width', { header: 'Width' }),
  col.accessor('id', { header: 'Length ÷ width', cell: (info) => info.getValue().toFixed(1) }),
  col.accessor('timeMs', { header: 'Time', cell: (info) => formatMs(info.getValue()) }),
  col.accessor('errors', { header: 'Failed attempts' }),
  col.accessor('input', { header: 'Pointer' }),
])

const summaries: Summary<SteeringTrial>[] = [
  { column: 'timeMs', values: (rows) => rows.map((r) => r.timeMs), format: formatMs },
  { column: 'errors', values: (rows) => rows.map((r) => r.errors), format: (v) => v.toFixed(1) },
]

export function SteeringDemo() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [plan, setPlan] = useState<PlannedTrial[]>([])
  const [path, setPath] = useState<string>('')
  const { trials, add, reset } = useTrials<SteeringTrial>()
  const stageRef = useRef<SVGSVGElement>(null)
  // Pointer moves can arrive faster than React re-renders, so the live attempt
  // lives in a ref: the start time is set once and a finish is recorded once.
  const attempt = useRef<{ active: boolean; startAt: number | null }>({ active: false, startAt: null })

  const index = phase.kind === 'ready' || phase.kind === 'steering' ? phase.index : 0
  const current = plan[index]
  const tunnel = current ? tunnelOf(current) : undefined

  /** Pointer position in stage units. */
  function toStage(event: PointerEvent): { x: number; y: number } {
    const rect = stageRef.current!.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    }
  }

  function fail(message: string) {
    if (phase.kind !== 'steering' || !attempt.current.active) return
    attempt.current.active = false
    setPhase({ kind: 'ready', index: phase.index, errors: phase.errors + 1, message })
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (phase.kind !== 'ready' || !current || !tunnel) return
    const p = toStage(event)
    const inStart = p.x >= tunnel.start - START_ZONE && p.x <= tunnel.start && Math.abs(p.y - CENTRE_Y) <= Math.max(current.width, 70) / 2
    if (!inStart) return
    // Keep receiving moves even if the pointer strays outside the stage.
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Capture is an enhancement: without it, moves still arrive while the pointer is over the stage.
    }
    setPath(`M${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    attempt.current = { active: true, startAt: null }
    setPhase({ kind: 'steering', index: phase.index, errors: phase.errors, startAt: null })
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    if (phase.kind !== 'steering' || !current || !tunnel || !attempt.current.active) return
    const p = toStage(event)
    setPath((d) => `${d} L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    const inside = Math.abs(p.y - CENTRE_Y) <= current.width / 2
    const { startAt } = attempt.current
    if (startAt === null) {
      // The clock starts when you cross into the tunnel, inside its walls.
      if (p.x >= tunnel.start) {
        if (!inside) return fail('You entered outside the tunnel. Press in the start area to try again.')
        attempt.current.startAt = event.timeStamp
        setPhase({ ...phase, startAt: event.timeStamp })
      }
      return
    }
    if (p.x >= tunnel.end) {
      attempt.current.active = false
      const next = phase.index + 1
      add({
        trial: next,
        length: current.length,
        width: current.width,
        id: current.length / current.width,
        timeMs: event.timeStamp - startAt,
        errors: phase.errors,
        input: event.pointerType || 'mouse',
      })
      setPath('')
      setPhase(next < plan.length ? { kind: 'ready', index: next, errors: 0 } : { kind: 'done' })
      return
    }
    if (!inside || p.x < tunnel.start - START_ZONE) fail('You touched the wall. Press in the start area to try again.')
  }

  function onPointerUp() {
    if (phase.kind === 'steering') fail('You let go before the finish. Press in the start area to try again.')
  }

  function start() {
    reset()
    setPlan(planTrials())
    setPath('')
    setPhase({ kind: 'ready', index: 0, errors: 0 })
  }

  const chart = useMemo(() => {
    const points = trials.map((t) => ({ x: t.id, y: t.timeMs, label: `${t.length} ÷ ${t.width} = ${t.id.toFixed(1)}: ${Math.round(t.timeMs)} ms` }))
    return { points, fit: linearFit(points) }
  }, [trials])

  let status: string
  switch (phase.kind) {
    case 'idle':
      status = `${plan.length || 12} tunnels, about two minutes.`
      break
    case 'ready':
      status = phase.message ?? `Tunnel ${phase.index + 1} of ${plan.length}: press in the start area and drag to the finish.`
      break
    case 'steering':
      status = `Tunnel ${phase.index + 1} of ${plan.length}: stay inside the walls.`
      break
    case 'done': {
      const failedCount = trials.reduce((n, t) => n + t.errors, 0)
      status = `Done: ${trials.length} tunnels, mean ${formatMs(mean(trials.map((t) => t.timeMs)))}, ${failedCount} failed attempt${failedCount === 1 ? '' : 's'}.`
      break
    }
  }

  const failed = phase.kind === 'ready' && phase.message !== undefined

  return (
    <DemoPage
      demo="/steering"
      title="Steering law"
      intro={
        <>
          <p>
            Fitts&rsquo;s law is about reaching a target. Much of what we do with a pointer is different: following a
            path without leaving it, along a menu row, a slider or a scrubber. The narrower and longer the path, the
            slower you have to go.
          </p>
          <p>
            Press in the start area, then drag through the tunnel to the finish without touching the walls. Twelve
            tunnels, two lengths and three widths.
          </p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <div className="max-w-3xl rounded-lg border border-accent bg-accent-soft p-4">
          <p>
            <strong className="font-semibold">This one needs a pointer:</strong> a mouse, trackpad, pen or finger.
            Steering with arrow keys would measure something else. WCAG 2.1.1 Keyboard makes an exception for input that
            depends on the path of the movement, not just its endpoints, which is exactly what the law is about.
            Everything else on this page, including the results and the notes, works with a keyboard.
          </p>
        </div>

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
          {(phase.kind === 'ready' || phase.kind === 'steering') && (
            <Button variant="secondary" onClick={() => setPhase({ kind: 'idle' })}>
              Stop
            </Button>
          )}
        </div>

        <svg
          ref={stageRef}
          viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="block h-auto w-full touch-none select-none rounded-lg border border-line bg-sunken"
          role="img"
          aria-label={
            current && tunnel && (phase.kind === 'ready' || phase.kind === 'steering')
              ? `A horizontal tunnel ${current.length} units long and ${current.width} wide, with a start area on the left.`
              : 'The tunnel appears here.'
          }
        >
          {current && tunnel && (phase.kind === 'ready' || phase.kind === 'steering') ? (
            <>
              <rect
                x={tunnel.start - START_ZONE}
                y={CENTRE_Y - Math.max(current.width, 70) / 2}
                width={START_ZONE}
                height={Math.max(current.width, 70)}
                rx={8}
                className="fill-accent-soft stroke-accent"
                strokeWidth={2}
              />
              <text x={tunnel.start - START_ZONE / 2} y={CENTRE_Y - Math.max(current.width, 70) / 2 - 10} textAnchor="middle" className="fill-ink text-[16px] font-semibold">
                Start
              </text>
              <rect x={tunnel.start} y={CENTRE_Y - current.width / 2} width={current.length} height={current.width} className="fill-surface" />
              <line x1={tunnel.start} x2={tunnel.end} y1={CENTRE_Y - current.width / 2} y2={CENTRE_Y - current.width / 2} strokeWidth={3} className={failed ? 'stroke-warm' : 'stroke-ink'} />
              <line x1={tunnel.start} x2={tunnel.end} y1={CENTRE_Y + current.width / 2} y2={CENTRE_Y + current.width / 2} strokeWidth={3} className={failed ? 'stroke-warm' : 'stroke-ink'} />
              <line x1={tunnel.end} x2={tunnel.end} y1={CENTRE_Y - current.width / 2 - 24} y2={CENTRE_Y + current.width / 2 + 24} strokeWidth={3} strokeDasharray="6 5" className="stroke-accent" />
              <text x={tunnel.end} y={CENTRE_Y - current.width / 2 - 32} textAnchor="middle" className="fill-ink text-[16px] font-semibold">
                Finish
              </text>
              {path && phase.kind === 'steering' && <path d={path} fill="none" strokeWidth={2} className="stroke-data-1" />}
            </>
          ) : (
            <text x={STAGE.width / 2} y={CENTRE_Y} textAnchor="middle" className="fill-muted text-[18px]">
              {phase.kind === 'done' ? 'All done. Your results are below.' : 'Press Start. The tunnel appears here.'}
            </text>
          )}
        </svg>
        <p className="text-sm text-muted">
          The clock runs from entering the tunnel to crossing the finish line. Touch a wall or let go, and the attempt
          is counted as failed and starts again, as in the original experiments, where trials with errors didn&rsquo;t
          count.
        </p>
      </Section>

      <Section title="Your results" id="results">
        <ScatterChart
          points={chart.points}
          fit={chart.fit}
          xLabel="Index of difficulty = tunnel length ÷ width"
          yLabel="Steering time (ms)"
          description="Your steering time for each tunnel against its length divided by its width."
          fitLabel={(f) => `time ≈ ${Math.round(f.a)} + ${Math.round(f.b)} ms × (length ÷ width)`}
        />
        <ResultsTable
          caption="One row per tunnel, in stage units (the stage is 1000 wide and scales with your screen, so length ÷ width is the same everywhere)."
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
              The time to steer through a straight tunnel grows in a straight line with its length divided by its width:{' '}
              <code>time = a + b × (A / W)</code>. Johnny Accot and Shumin Zhai used Fitts&rsquo;s law to develop this
              model for path-following tasks in 1997 and called it the steering law. For a curved or narrowing tunnel,
              the difficulty is the sum of the length divided by the width along the way: <code>∫ ds / W(s)</code>.
            </p>

            <NoteHeading>How it was measured</NoteHeading>
            <p>
              As Kulikov and colleagues describe the original study, Accot and Zhai&rsquo;s participants steered
              through tunnels, and a trial in which they made an error was rendered invalid, as failed attempts are
              here.
            </p>

            <NoteHeading>Where it holds, and where it&rsquo;s less clear</NoteHeading>
            <NoteList>
              <li>
                Kulikov, MacKenzie and Stuerzlinger (2005) point out that the steering law does not account for errors,
                and that the simple length-over-width form applies only to straight tunnels.
              </li>
              <li>
                David Ahlström (2005) modelled selection in cascading pull-down menus with Fitts&rsquo;s law and the
                steering law combined, with correlations better than r² = 0.90 for a mouse, a track point and a touch
                pad. Adding &ldquo;force fields&rdquo; that pull the cursor towards the submenu cut selection times by
                18% on average.
              </li>
            </NoteList>

            <NoteHeading>What this demo simplifies</NoteHeading>
            <p>
              Only straight, horizontal tunnels; you start from rest in a start area rather than crossing a start line
              at speed; two repeats per tunnel. A mouse, a trackpad and a finger give very different times, so compare
              runs on the same device.
            </p>
          </>
        }
        sources={[
          { label: 'Accot & Zhai (1997), CHI ’97', href: 'https://doi.org/10.1145/258549.258760' },
          { label: 'Kulikov, MacKenzie & Stuerzlinger (2005), CHI ’05 extended abstracts, author’s full text', href: 'http://www.yorku.ca/mack/chi05.html' },
          { label: 'Ahlström (2005), CHI ’05', href: 'https://doi.org/10.1145/1054972.1054982' },
          { label: 'Laubheimer (2019), Nielsen Norman Group: the steering law', href: 'https://www.nngroup.com/articles/steering-law/' },
          { label: 'Understanding SC 2.1.1 Keyboard', href: 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html' },
          { label: 'Understanding SC 2.5.7 Dragging Movements', href: 'https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html' },
        ]}
        ui={
          <>
            <p>
              Every hover menu with submenus is a set of tunnels: down the parent menu, then sideways along one narrow
              row into the submenu. Widen the tunnels or remove them:
            </p>
            <NoteList>
              <li>
                Give menu rows generous padding above and below, which widens the sideways tunnel into a submenu.
              </li>
              <li>
                Add a short delay before a submenu switches on hover, or a diagonal safe zone, so a slightly off path
                doesn&rsquo;t open the wrong submenu.
              </li>
              <li>
                For deep hierarchies, consider a mega menu: it lets people move freely in two dimensions instead of
                steering along a path.
              </li>
              <li>
                Sliders and scrubbers are tunnels too: make their hit area taller than the visible track. And when
                dragging isn&rsquo;t essential, offer a single-pointer alternative (WCAG 2.5.7 Dragging Movements, level
                AA), such as clicking a point on the track.
              </li>
            </NoteList>
          </>
        }
        example="Nielsen Norman Group describes moving diagonally from “Find” towards its submenu in a macOS menu: the pointer crosses “Spelling and Grammar” on the way, and that submenu opens instead. A hover delay or a diagonal safe zone prevents it."
      />
    </DemoPage>
  )
}

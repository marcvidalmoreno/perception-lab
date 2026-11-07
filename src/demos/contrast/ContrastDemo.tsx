import { useMemo, useState } from 'react'
import { Button } from '../../components/Button'
import { DemoPage, Notes, Section } from '../../components/DemoPage'
import { ResultsTable, resultColumns, type Summary } from '../../components/ResultsTable'
import { ScatterChart } from '../../components/ScatterChart'
import { useTrials } from '../../hooks/useTrials'
import { contrastRatio, formatRatio, grey, relativeLuminance, toHex } from '../../lib/contrast'
import { linearFit } from '../../lib/stats'
import { ContrastChecker, type Pair } from './ContrastChecker'
import { Matcher } from './Matcher'
import {
  BACKGROUNDS,
  NEUTRAL,
  TARGET_LEVELS,
  css,
  makeRound,
  signed,
  toTrial,
  type Condition,
  type ContrastTrial,
} from './contrast'

const ROUND = BACKGROUNDS.length

const col = resultColumns<ContrastTrial>()
const columns = col.columns([
  col.accessor('trial', { header: '#' }),
  col.accessor('background', { header: 'Background' }),
  col.accessor('backgroundLuminance', { header: 'Background luminance', cell: (info) => info.getValue().toFixed(3) }),
  col.accessor('trueGrey', { header: 'True grey' }),
  col.accessor('chosenGrey', { header: 'Your match' }),
  col.accessor('error', { header: 'Error', cell: (info) => signed(info.getValue()) }),
  col.accessor('absError', { header: 'Size of error' }),
  col.accessor('ratio', { header: 'WCAG ratio', cell: (info) => formatRatio(info.getValue()) }),
])

const summaries: Summary<ContrastTrial>[] = [
  { column: 'error', values: (rows) => rows.map((r) => r.error), format: (v) => signed(v, 1) },
  { column: 'absError', values: (rows) => rows.map((r) => r.absError), format: (v) => v.toFixed(1) },
]

/** "14 levels lighter", "9 levels darker", "exactly right". */
function describeError(error: number): string {
  if (error === 0) return 'exactly the true grey'
  const n = Math.abs(error)
  return `a grey ${n} level${n === 1 ? '' : 's'} ${error > 0 ? 'lighter' : 'darker'} than the truth`
}

function pairFor(condition: Condition): Pair {
  return { text: toHex(grey(condition.target)), background: toHex(condition.background.rgb) }
}

export function ContrastDemo() {
  // Lazy initial state: pass the function itself, so the shuffle runs only
  // on the first render (useState(makeRound()) would reshuffle every render
  // and throw the result away).
  const [queue, setQueue] = useState<Condition[]>(makeRound)
  const [hasActed, setHasActed] = useState(false)
  const { trials, add, reset } = useTrials<ContrastTrial>()

  const current = queue[0]
  const position = ROUND - queue.length + 1
  const round = Math.floor(trials.length / ROUND) + 1

  function match(level: number) {
    if (!current) return
    add(toTrial(trials.length + 1, current, level))
    setQueue((q) => q.slice(1))
    setHasActed(true)
  }

  function anotherRound() {
    setQueue(makeRound())
    setHasActed(true)
  }

  function clear() {
    reset()
    setQueue(makeRound())
    setHasActed(true)
  }

  // useMemo: the chart data only changes when a trial is added.
  const chart = useMemo(() => {
    const points = trials.map((t) => ({
      x: t.backgroundLuminance,
      y: t.error,
      label: `${t.background}: you chose ${t.chosenGrey}, true ${t.trueGrey} (${signed(t.error)})`,
    }))
    return { points, fit: linearFit(points) }
  }, [trials])

  let status: string
  if (current && trials.length === 0)
    status = `Move the right-hand square until it looks the same as the left-hand one, then choose “They look the same”. ${ROUND} backgrounds, no time limit.`
  else if (current) status = `Round ${round}: background ${position} of ${ROUND}.`
  else status = `Round done: ${trials.length} matches recorded. Your results and the maths are below.`

  // Data-derived feedback for the round just finished: what you did, not what you "should" have seen.
  const lastRound = trials.slice(-ROUND)
  const onBlack = lastRound.find((t) => t.background === 'Black')
  const onWhite = lastRound.find((t) => t.background === 'White')

  const presets = [
    { label: current ? 'This trial’s colours' : 'Last trial’s colours', pair: pairFor(current ?? lastCondition(trials)) },
    { label: 'This site’s muted text', pair: { text: '#4b5659', background: '#f7f5f0' } },
    { label: '#777777 on white', pair: { text: '#777777', background: '#ffffff' } },
  ] as const satisfies readonly { label: string; pair: Pair }[]

  return (
    <DemoPage
      eyebrow="Demo 4 · Lightness"
      title="Contrast illusions and WCAG contrast"
      intro={
        <>
          <p>
            The same grey can look lighter on a dark background and darker on a light one. Match a grey square across
            seven backgrounds and measure how far your eyes drift.
          </p>
          <p>Then see what the WCAG contrast formula says about the very same colours.</p>
        </>
      }
    >
      <Section title="Try it" id="try-it">
        <p role="status" className="text-muted">
          {status}
        </p>

        {current ? (
          <Matcher key={trials.length} condition={current} autoFocus={hasActed} onMatch={match} />
        ) : (
          <div className="space-y-4 rounded-lg border border-line bg-surface p-5">
            {onBlack && onWhite && (
              <p>
                On black you picked {describeError(onBlack.error)}; on white, {describeError(onWhite.error)}.
              </p>
            )}
            <Button autoFocus onClick={anotherRound}>
              Do another round
            </Button>
          </div>
        )}

        {trials.length > 0 && (
          <Button variant="secondary" onClick={clear}>
            Clear results and start again
          </Button>
        )}
      </Section>

      <Section title="The maths behind it" id="maths">
        <div className="max-w-3xl space-y-3">
          <p>
            WCAG 2.2 turns each colour into a <strong className="font-semibold">relative luminance</strong>: undo the
            sRGB gamma on red, green and blue, then weight them 0.2126, 0.7152 and 0.0722 (green counts most). The{' '}
            <strong className="font-semibold">contrast ratio</strong> is (L1 + 0.05) ÷ (L2 + 0.05), lighter over darker,
            from 1:1 to 21:1.
          </p>
          <p>
            Both numbers come from the colours alone. Each target grey has one luminance on every background, so the
            formula can&rsquo;t see the shift you just matched.
          </p>
        </div>

        <SamplesTable />

        <h3 className="pt-2 text-lg font-semibold">Check a colour pair</h3>
        <ContrastChecker presets={presets} />
      </Section>

      <Section title="Your results" id="results">
        <ResultsTable
          caption="One row per match. Grey levels go from 0 (black) to 255 (white); a positive error means you picked a lighter grey than the truth. WCAG ratio: the target against its background."
          data={trials}
          columns={columns}
          summaries={summaries}
        />
        <ScatterChart
          points={chart.points}
          fit={chart.fit}
          xLabel="Background relative luminance (0 = black, 1 = white)"
          yLabel="Error (grey levels)"
          description="Your matching error, in grey levels, against the relative luminance of the target's background. Above zero means you picked a lighter grey."
          xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
          formatY={(v) => signed(v)}
          fitOf="your errors"
          fitLabel={(f) => `error ≈ ${signed(f.a, 1)} ${f.b < 0 ? '−' : '+'} ${Math.abs(f.b).toFixed(1)} × luminance`}
        />
      </Section>

      <Notes
        science={
          <>
            <p>
              <strong className="font-semibold">What it is.</strong> In simultaneous contrast, a grey square on a black
              background looks lighter than an identical grey square on a white one. Economou, Zdravković and Gilchrist
              (2007) call it the oldest lightness illusion. Researchers separate <em>lightness</em>, perceived
              reflectance (how light the surface itself looks), from <em>brightness</em>, perceived luminance (Kingdom,
              2011). This demo doesn&rsquo;t try to separate the two: it asks which grey looks the same.
            </p>
            <p>
              <strong className="font-semibold">Why it happens: still debated.</strong> For over a century it has mostly
              been put down to lateral inhibition, or spatial filtering: cells responding to the grey on white are strongly
              inhibited by neighbours responding to the bright background. Anchoring theory (Gilchrist et al., 1999)
              says instead that each surface is judged against the highest luminance in its local framework and in the
              whole scene, then takes a weighted average of the two; the illusion comes mostly from the grey on black rising toward
              white. Economou et al. pitted the two accounts against each other in six experiments, and the results
              favoured anchoring. Kingdom&rsquo;s 2011 review still counts multi-scale filtering models with contrast
              normalisation among the most promising, and lists how lightness gets anchored as unresolved. Both camps
              agree on the effect; they disagree on the mechanism.
            </p>
            <p>
              <strong className="font-semibold">What WCAG measures.</strong> Relative luminance is computed from the
              colour values alone, and the contrast ratio from two colours. Nothing else on the page enters the
              formula. The 4.5:1 minimum has a stated rationale: 3:1, the minimum for normal vision in an ANSI standard,
              times about 1.5, the contrast sensitivity loss that goes with 20/40 acuity. The same reasoning for 20/80
              gives about 7:1, the AAA level.
            </p>
            <p>
              <strong className="font-semibold">What it doesn&rsquo;t mean.</strong> The illusion doesn&rsquo;t make
              the ratio wrong: the ratio is a legibility threshold, not a description of how a colour looks in context.
              And your errors here describe you, on this layout and this screen, not a rule for every design. WCAG 3 is
              still a working draft (10 September 2026); its text contrast requirement says the contrast algorithm is
              yet to be determined, and it doesn&rsquo;t name APCA or any other method. W3C says WCAG 3 won&rsquo;t be
              a finished standard for a few more years, and won&rsquo;t replace WCAG 2.
            </p>
          </>
        }
        sources={[
          {
            label: 'Economou, Zdravković & Gilchrist (2007), Journal of Vision 7(12)',
            href: 'https://doi.org/10.1167/7.12.2',
          },
          { label: 'Gilchrist et al. (1999), Psychological Review 106(4)', href: 'https://doi.org/10.1037/0033-295X.106.4.795' },
          { label: 'Kingdom (2011), Vision Research 51(7), a review', href: 'https://doi.org/10.1016/j.visres.2010.09.012' },
          { label: 'WCAG 2.2: relative luminance', href: 'https://www.w3.org/TR/WCAG22/#dfn-relative-luminance' },
          {
            label: 'Understanding SC 1.4.3 Contrast (Minimum)',
            href: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',
          },
          { label: 'WCAG 3.0 Working Draft', href: 'https://www.w3.org/TR/wcag-3.0/' },
          { label: 'WCAG 3 Introduction', href: 'https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/' },
        ]}
        ui={
          <>
            <p>
              Check contrast against the background the text actually sits on, in every theme and state. A token that
              passes on white can fail on a tinted card or a dark header.
            </p>
            <p>
              Passing the ratio is the floor, not the finish. The same colour can look like two shades on two surfaces,
              so if two elements must read as the same state, give them the same colour <em>and</em> the same
              background. If they must read as different, change the colour itself and add a cue that isn&rsquo;t
              colour (WCAG 1.4.1).
            </p>
          </>
        }
        example="a grey “Draft” badge reused in a white table and on a dark toolbar. Same hex code, but the two can look like different shades, and so like different states. Defining the badge colour per surface, one token for light surfaces and one for dark, keeps both the look and the ratio under control."
      />
    </DemoPage>
  )
}

function lastCondition(trials: readonly ContrastTrial[]): Condition {
  const last = trials[trials.length - 1]
  const background = BACKGROUNDS.find((b) => b.name === last?.background) ?? BACKGROUNDS[0]
  return { background, target: last?.trueGrey ?? 128 }
}

/** Every background with its luminance and its contrast ratio against each target grey. */
function SamplesTable() {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-left text-sm tabular-nums">
        <caption className="px-4 pt-4 pb-2 text-left text-muted">
          The samples in this demo. Target greys: {TARGET_LEVELS.map((l) => `${l} → luminance ${relativeLuminance(grey(l)).toFixed(3)}`).join(', ')}, the
          same on every background. Your square&rsquo;s background is mid grey ({toHex(NEUTRAL)}).
        </caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="px-4 py-2 font-semibold">
              Background
            </th>
            <th scope="col" className="px-4 py-2 font-semibold">
              Hex
            </th>
            <th scope="col" className="px-4 py-2 font-semibold">
              Relative luminance
            </th>
            {TARGET_LEVELS.map((level) => (
              <th key={level} scope="col" className="px-4 py-2 font-semibold">
                Ratio with grey {level}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {BACKGROUNDS.map((b) => (
            <tr key={b.id} className="border-b border-line last:border-0 even:bg-paper">
              <th scope="row" className="px-4 py-2 font-normal">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="inline-block size-4 rounded-sm ring-1 ring-edge" style={{ background: css(b.rgb) }} />
                  {b.name}
                </span>
              </th>
              <td className="px-4 py-2 font-mono">{toHex(b.rgb)}</td>
              <td className="px-4 py-2">{relativeLuminance(b.rgb).toFixed(3)}</td>
              {TARGET_LEVELS.map((level) => (
                <td key={level} className="px-4 py-2">
                  {formatRatio(contrastRatio(grey(level), b.rgb))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

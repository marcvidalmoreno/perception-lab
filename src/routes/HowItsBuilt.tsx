import { DemoPage, NoteList, Section } from '../components/DemoPage'
import { ResultsTable, resultColumns, type ResultColumn } from '../components/ResultsTable'
import { catalogue, concepts, flows, folders, stack, type Concept } from './howItsBuiltContent'

const sections = [
  { id: 'why', title: 'Why this project' },
  { id: 'stack', title: 'Stack' },
  { id: 'map', title: 'Folder map and data flow' },
  { id: 'components', title: 'Component catalogue' },
  { id: 'flows', title: 'How each demo flows' },
  { id: 'concepts', title: 'Concept index' },
  { id: 'quality', title: 'Quality and accessibility decisions' },
  { id: 'run', title: 'Run it' },
] as const

type SectionId = (typeof sections)[number]['id']

/** Look up a section title by id, so the contents list and the headings can't drift apart. */
const titleOf = (id: SectionId) => sections.find((s) => s.id === id)?.title ?? id

const col = resultColumns<Concept>()
const conceptColumns: ResultColumn<Concept>[] = [
  col.accessor('area', { header: 'Area' }),
  col.accessor('concept', { header: 'Concept' }),
  col.accessor('where', { header: 'Where in this repo' }),
  col.accessor('vue', { header: 'Vue equivalent' }),
  col.accessor('lesson', { header: 'Lesson' }),
]

const tableClass = 'w-full border-collapse text-left text-sm'
const thClass = 'px-4 py-2 font-semibold'
const tdClass = 'px-4 py-2 align-top'

export function HowItsBuilt() {
  return (
    <DemoPage
      eyebrow="Behind the demos"
      title="How it’s built"
      intro={
        <p>
          The stack, the code map and the React, TanStack and TypeScript concepts behind each demo, each with its Vue
          equivalent. Written for the record, and as a study guide.
        </p>
      }
    >
      <nav aria-label="On this page" className="rounded-lg border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">On this page</h2>
        <ol className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <Section id="why" title={titleOf('why')}>
        <div className="max-w-3xl space-y-3">
          <p>
            Perception Lab is a learning project. I&rsquo;m a UX designer and a Vue 3 developer learning React,
            TanStack and stricter TypeScript, and I learn best by building something I care about: small experiments
            where you feel a perception law on yourself.
          </p>
          <p>
            Every commit introduces one concept and explains it in its message, with the Vue equivalent. Those messages
            are collected, in reading order, in <code>LEARNING.md</code>; the lesson numbers in the concept index below
            point there.
          </p>
        </div>
      </Section>

      <Section id="stack" title={titleOf('stack')}>
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className={tableClass}>
            <caption className="sr-only">Tools, installed versions, their role here and the Vue-world equivalent</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={thClass}>Tool</th>
                <th scope="col" className={thClass}>Version</th>
                <th scope="col" className={thClass}>Role here</th>
                <th scope="col" className={thClass}>In the Vue world</th>
              </tr>
            </thead>
            <tbody>
              {stack.map((row) => (
                <tr key={row.tool} className="border-b border-line last:border-0 even:bg-paper">
                  <th scope="row" className={thClass}>{row.tool}</th>
                  <td className={`${tdClass} tabular-nums`}>{row.version}</td>
                  <td className={tdClass}>{row.role}</td>
                  <td className={tdClass}>{row.vue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="max-w-3xl text-muted">
          No chart library and no state library: charts are plain SVG, and state lives in components, a few reducers,
          custom hooks and one small in-memory store for results shared between demos.
        </p>
      </Section>

      <Section id="map" title={titleOf('map')}>
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-5 text-sm">
          <code>{folders}</code>
        </pre>
        <p className="max-w-3xl">Every demo follows the same path, from the address bar to the closing notes:</p>
        <ol className="max-w-3xl list-decimal space-y-2 pl-6">
          <li>
            <strong className="font-semibold">Route.</strong> <code>router.tsx</code> maps the path, for example{' '}
            <code>/fitts</code>, to a demo component inside <code>Layout</code>&rsquo;s <code>&lt;Outlet /&gt;</code>.
          </li>
          <li>
            <strong className="font-semibold">DemoPage.</strong> The demo renders the shared frame: title, intro, then
            its sections.
          </li>
          <li>
            <strong className="font-semibold">State machine.</strong> The demo&rsquo;s own state (a union, a reducer or
            a queue) decides what&rsquo;s on screen; pure helpers in <code>demos/&lt;name&gt;/&lt;name&gt;.ts</code> plan
            the trials.
          </li>
          <li>
            <strong className="font-semibold">useTrials.</strong> Each finished trial is added to a typed list.
          </li>
          <li>
            <strong className="font-semibold">ResultsTable, ScatterChart and DotPlot.</strong> All three read that
            list: the table sorts it and adds mean and median; the scatter chart plots it and fits a line with{' '}
            <code>lib/stats.ts</code>; the dot plot compares categories, every trial a dot, with the median.
          </li>
          <li>
            <strong className="font-semibold">Notes and neighbours.</strong> The science and UI notes close the page,
            with their sources, followed by links to the previous and next demo in the catalogue&rsquo;s reading order.
          </li>
        </ol>
      </Section>

      <Section id="components" title={titleOf('components')}>
        <dl className="grid gap-4 md:grid-cols-2">
          {catalogue.map((entry) => (
            <div key={entry.name} className="rounded-lg border border-line bg-surface p-5">
              <dt>
                <span className="font-semibold">{entry.name}</span>{' '}
                <code className="text-sm text-muted">{entry.file}</code>
              </dt>
              <dd className="mt-2 text-muted">{entry.does}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="flows" title={titleOf('flows')}>
        <div className="grid gap-4 md:grid-cols-2">
          {flows.map((flow) => (
            <section key={flow.demo} aria-labelledby={`flow-${flow.demo}`} className="rounded-lg border border-line bg-surface p-5">
              <h3 id={`flow-${flow.demo}`} className="font-semibold">
                {flow.demo}: {flow.title}
              </h3>
              <p className="mt-2 text-muted">{flow.text}</p>
            </section>
          ))}
        </div>
      </Section>

      <Section id="concepts" title={titleOf('concepts')}>
        <p className="max-w-3xl">
          The concepts this repo uses, where to find them, what you&rsquo;d write in Vue, and the{' '}
          <code>LEARNING.md</code> lesson that introduces them. It&rsquo;s the same results table the demos use; sort by
          area to group them, or by lesson to read in order.
        </p>
        <ResultsTable caption={`${concepts.length} concepts.`} data={concepts} columns={conceptColumns} />
      </Section>

      <Section id="quality" title={titleOf('quality')}>
        <NoteList>
          <li>
            <strong className="font-semibold">Keyboard first.</strong> Every control is a native button, input or link.
            When the focused element disappears (between trials, rounds and pages), focus moves on purpose; buttons
            that are unavailable for a moment use aria-disabled so they keep focus. One visible focus style, and a skip
            link.
          </li>
          <li>
            <strong className="font-semibold">One honest exception.</strong> The steering demo needs a pointer, because
            the law is about the path of a movement. WCAG 2.1.1 Keyboard exempts path-dependent input; the page says so,
            and everything else on it works with a keyboard.
          </li>
          <li>
            <strong className="font-semibold">Timing told straight.</strong> Times run from the input event to the frame
            that painted the stimulus; the pages say what a browser can&rsquo;t measure (input devices, displays) and
            that a frame is about 17 ms on a 60 Hz screen.
          </li>
          <li>
            <strong className="font-semibold">Contrast computed, not eyeballed.</strong> Each colour token&rsquo;s ratio
            is noted next to it in <code>index.css</code>, at WCAG AA or better.
          </li>
          <li>
            <strong className="font-semibold">Calm motion.</strong> No flashing or flickering content: change blindness
            uses single splashes and slow fades, never the classic flicker method;{' '}
            <code>prefers-reduced-motion</code> turns off every transition.
          </li>
          <li>
            <strong className="font-semibold">Never colour alone.</strong> Verdicts and states carry an icon or a word;
            a second chart series also changes marker shape and dash. The Stroop inks were chosen by simulating the
            three common kinds of colour blindness, and the page says who the demo won&rsquo;t work for.
          </li>
          <li>
            <strong className="font-semibold">Every state designed.</strong> Empty, in progress and finished, for every
            demo; status lines use <code>role=&quot;status&quot;</code>.
          </li>
          <li>
            <strong className="font-semibold">768 to 1920 px.</strong> Layouts were tested across that range; long text
            stays in one column below 1024 px.
          </li>
          <li>
            <strong className="font-semibold">Nothing invented.</strong> Every science claim comes from a source read on
            a real page, and the demos record what you do instead of predicting it. Where the evidence is thin (the
            centre of a triangle, the popular 400 ms latency threshold), the page says so instead of filling the gap.
          </li>
        </NoteList>
      </Section>

      <Section id="run" title={titleOf('run')}>
        <p className="max-w-3xl">
          Needs Node 20 or later. On Windows, use <code>npm.cmd</code> in PowerShell.
        </p>
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-5 text-sm">
          <code>{`npm.cmd install
npm.cmd run dev        # http://localhost:5173
npm.cmd run build      # type-check, then build into dist/
npm.cmd run typecheck`}</code>
        </pre>
      </Section>
    </DemoPage>
  )
}

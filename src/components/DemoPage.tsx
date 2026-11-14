import type { ReactNode, Ref } from 'react'
import { Link } from '@tanstack/react-router'
import { demoMeta, groupOf, neighbours, type DemoPath } from '../demos/catalog'
import { usePageTitle } from '../hooks/usePageTitle'

/**
 * A demo passes its path, and the eyebrow and the previous / next links
 * come from the catalogue. Any other page passes its own eyebrow.
 * `never` makes the two props mutually exclusive: passing both is a type error.
 */
type Framing = { demo: DemoPath; eyebrow?: never } | { eyebrow: string; demo?: never }

type DemoPageProps = Framing & {
  title: string
  intro: ReactNode
  children: ReactNode
}

/** Shared frame for every demo: heading, intro, then the demo itself, then links to its neighbours. */
export function DemoPage({ demo, eyebrow, title, intro, children }: DemoPageProps) {
  usePageTitle(title)
  const label = demo ? `${groupOf(demo).title} · ${demoMeta(demo).law}` : eyebrow

  return (
    <article>
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-4 space-y-3 text-lg text-muted">{intro}</div>
      </header>
      <div className="mt-8 space-y-10">{children}</div>
      {demo && <DemoNeighbours demo={demo} />}
    </article>
  )
}

const neighbourClass =
  'group flex flex-col rounded-lg border border-line bg-surface px-5 py-4 text-ink no-underline hover:border-accent'

/** Previous and next demo in reading order, so the end of one demo leads into the next. */
function DemoNeighbours({ demo }: { demo: DemoPath }) {
  const { previous, next } = neighbours(demo)
  return (
    <nav aria-label="More demos" className="mt-12 grid gap-4 border-t border-line pt-8 md:grid-cols-2">
      {previous ? (
        <Link to={previous.path} className={neighbourClass}>
          <span className="text-sm text-muted">
            <span aria-hidden="true">← </span>Previous
          </span>
          <span className="font-semibold group-hover:text-accent">{previous.title}</span>
        </Link>
      ) : (
        <Link to="/" className={neighbourClass}>
          <span className="text-sm text-muted">
            <span aria-hidden="true">← </span>Back to
          </span>
          <span className="font-semibold group-hover:text-accent">All demos</span>
        </Link>
      )}
      {next ? (
        <Link to={next.path} className={`${neighbourClass} md:items-end md:text-right`}>
          <span className="text-sm text-muted">
            Next<span aria-hidden="true"> →</span>
          </span>
          <span className="font-semibold group-hover:text-accent">{next.title}</span>
        </Link>
      ) : (
        <Link to="/how-its-built" className={`${neighbourClass} md:items-end md:text-right`}>
          <span className="text-sm text-muted">
            Last demo. Next<span aria-hidden="true"> →</span>
          </span>
          <span className="font-semibold group-hover:text-accent">How it&rsquo;s built</span>
        </Link>
      )}
    </nav>
  )
}

type SectionProps = {
  title: string
  children: ReactNode
  id?: string
  /** Lets a demo move keyboard focus to this heading (e.g. when results are ready). */
  headingRef?: Ref<HTMLHeadingElement>
}

export function Section({ title, children, id, headingRef }: SectionProps) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** A subheading inside a note card (h3: the card itself is headed by an h2). */
export function NoteHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 text-base font-semibold first:pt-0">{children}</h3>
}

/** A list of concrete guidelines inside a note card. */
export function NoteList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>
}

type Source = { label: string; href: string }

type NotesProps = {
  science: ReactNode
  sources: readonly Source[]
  ui: ReactNode
  example: ReactNode
}

/** The two closing notes every demo ends with: the science, and what it means for UI. */
export function Notes({ science, sources, ui, example }: NotesProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="science-note" className="rounded-lg border border-line bg-surface p-6">
        <h2 id="science-note" className="text-lg font-semibold">
          The science
        </h2>
        <div className="mt-3 space-y-3">{science}</div>
        <p className="mt-4 text-sm text-muted">
          {sources.length > 1 ? 'Sources: ' : 'Source: '}
          {sources.map((source, i) => (
            <span key={source.href}>
              {i > 0 && '; '}
              <a href={source.href} rel="noreferrer" target="_blank">
                {source.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </span>
          ))}
        </p>
      </section>
      <section aria-labelledby="ui-note" className="rounded-lg border border-accent bg-accent-soft p-6">
        <h2 id="ui-note" className="text-lg font-semibold">
          What this means for UI
        </h2>
        <div className="mt-3 space-y-3">{ui}</div>
        <p className="mt-4 rounded-md bg-surface p-4 text-sm">
          <strong className="font-semibold">Real-world example: </strong>
          {example}
        </p>
      </section>
    </div>
  )
}

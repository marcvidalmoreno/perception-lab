import type { ReactNode, Ref } from 'react'
import { usePageTitle } from '../hooks/usePageTitle'

type DemoPageProps = {
  eyebrow: string
  title: string
  intro: ReactNode
  children: ReactNode
}

/** Shared frame for every demo: heading, intro, then the demo itself. */
export function DemoPage({ eyebrow, title, intro, children }: DemoPageProps) {
  usePageTitle(title)

  return (
    <article>
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-4 space-y-3 text-lg text-muted">{intro}</div>
      </header>
      <div className="mt-8 space-y-10">{children}</div>
    </article>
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

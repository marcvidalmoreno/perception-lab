import { Link } from '@tanstack/react-router'
import { demos, demosByGroup } from '../demos/catalog'
import { usePageTitle } from '../hooks/usePageTitle'

export function Home() {
  usePageTitle()
  const groups = demosByGroup()

  return (
    <>
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Feel the laws behind good interfaces</h1>
        <p className="mt-4 text-lg text-muted">
          Designers quote Fitts, Hick and Gestalt all the time. Here you can try {demos.length} perception laws on
          yourself: each demo takes a few minutes, measures you, and ends with what it means for the screens we build.
        </p>
      </section>

      {/* Grouped by theme so a long list stays scannable: four headed groups instead of one grid of cards. */}
      <div className="mt-12 space-y-12">
        {groups.map(({ group, demos: inGroup }) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <div className="max-w-2xl">
              <h2 id={`group-${group.id}`} className="text-xl font-semibold">
                {group.title}
              </h2>
              <p className="mt-1 text-muted">{group.blurb}</p>
            </div>
            <ul className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {inGroup.map((demo) => (
                <li key={demo.path}>
                  <Link
                    to={demo.path}
                    className="group flex h-full flex-col rounded-lg border border-line bg-surface p-6 text-ink no-underline shadow-card hover:border-accent"
                  >
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted">{demo.law}</span>
                    <span className="mt-2 text-xl font-semibold group-hover:text-accent">{demo.title}</span>
                    <span className="mt-3 flex-1 text-muted">{demo.summary}</span>
                    <span className="mt-6 text-sm text-muted">About {demo.minutes} min</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Link
        to="/how-its-built"
        className="group mt-14 block max-w-2xl rounded-lg border border-line bg-surface p-6 text-ink no-underline hover:border-accent"
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Behind the demos</span>
        <span className="mt-2 block text-lg font-semibold group-hover:text-accent">How it&rsquo;s built</span>
        <span className="mt-2 block text-muted">
          The stack, the code map, how each demo flows, and an index of the React, TanStack and TypeScript concepts
          used, each with its Vue equivalent.
        </span>
      </Link>

      <p className="mt-10 max-w-2xl text-sm text-muted">
        Everything runs in your browser and nothing is recorded or sent anywhere. There is no flashing or flickering
        content.
      </p>
    </>
  )
}

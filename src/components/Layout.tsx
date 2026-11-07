import { useEffect, useRef } from 'react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { demos } from '../demos/catalog'

const navLinkClass = 'rounded-sm px-2 py-1 text-sm text-muted no-underline hover:text-ink'
const activeProps = { className: 'text-ink font-semibold bg-accent-soft' }

export function Layout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const mainRef = useRef<HTMLElement>(null)
  const isFirstRender = useRef(true)

  // After a client-side navigation, move focus to the new page's main
  // region so screen-reader and keyboard users land on the new content
  // (a full page load does this by itself; a single-page app has to).
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    mainRef.current?.focus()
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold text-ink no-underline">
            <span aria-hidden="true" className="inline-block size-4 rounded-full border-4 border-accent" />
            Perception Lab
          </Link>
          <nav aria-label="Main">
            <ul className="flex flex-wrap items-center gap-2">
              {demos.map((demo) => (
                <li key={demo.path}>
                  <Link to={demo.path} className={navLinkClass} activeProps={activeProps}>
                    {demo.title}
                  </Link>
                </li>
              ))}
              {/* A divider sets the page about the project apart from the demos (proximity at work). */}
              <li className="ml-2 border-l border-line pl-4">
                <Link to="/how-its-built" className={navLinkClass} activeProps={activeProps}>
                  How it&rsquo;s built
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 focus:outline-none"
      >
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-muted">
          Built by Marc Vidal Moreno to feel the science behind everyday interface decisions. Nothing you do here
          leaves your browser.
        </div>
      </footer>
    </div>
  )
}

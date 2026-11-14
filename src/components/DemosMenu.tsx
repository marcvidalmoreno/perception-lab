import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { demosByGroup } from '../demos/catalog'

const activeProps = { className: 'font-semibold text-ink bg-accent-soft' }

type DemosMenuProps = {
  /** True on a demo page, so the button shows where you are. */
  current: boolean
  buttonClass: string
}

/**
 * A disclosure, not an ARIA menu: a native button with aria-expanded that
 * shows and hides a panel of ordinary links. Tab moves through the links in
 * reading order, Escape closes the panel and returns focus to the button,
 * and leaving the panel (focus or a click elsewhere) closes it.
 */
export function DemosMenu({ current, buttonClass }: DemosMenuProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // A click outside closes the panel. The listener exists only while it's open.
  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
  }

  // Focus moving out of the whole widget (Tab past the last link) closes it.
  function onBlur(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (next && !rootRef.current?.contains(next)) setOpen(false)
  }

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${buttonClass} inline-flex items-center gap-1 ${current ? 'bg-accent-soft font-semibold text-ink' : ''}`}
      >
        All demos
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={`size-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-6 top-full z-20 mt-2 rounded-lg border border-line bg-surface p-6 shadow-card"
      >
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-4">
          {demosByGroup().map(({ group, demos }) => (
            <section key={group.id} aria-labelledby={`${panelId}-${group.id}`}>
              <h2 id={`${panelId}-${group.id}`} className="text-xs font-semibold uppercase tracking-wider text-muted">
                {group.title}
              </h2>
              <ul className="mt-2 space-y-1">
                {demos.map((demo) => (
                  <li key={demo.path}>
                    <Link
                      to={demo.path}
                      onClick={() => setOpen(false)}
                      className="-mx-2 block rounded-sm px-2 py-1 text-ink no-underline hover:bg-sunken"
                      activeProps={activeProps}
                    >
                      {demo.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-6 border-t border-line pt-4 text-sm">
          <Link to="/" onClick={() => setOpen(false)}>
            Home: every demo with a short description
          </Link>
        </p>
      </div>
    </div>
  )
}

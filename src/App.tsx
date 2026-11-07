import { useState } from 'react'

export function App() {
  const [clicks, setClicks] = useState(0)

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Perception Lab</h1>
      <p className="mt-2 text-muted">Design tokens are live.</p>
      <button
        type="button"
        onClick={() => setClicks((n) => n + 1)}
        className="mt-6 rounded-md bg-accent px-4 py-2 text-white hover:bg-accent-strong"
      >
        Clicked {clicks} times
      </button>
    </main>
  )
}

import { useState } from 'react'

export function App() {
  const [clicks, setClicks] = useState(0)

  return (
    <main>
      <h1>Perception Lab</h1>
      <button type="button" onClick={() => setClicks((n) => n + 1)}>
        Clicked {clicks} times
      </button>
    </main>
  )
}

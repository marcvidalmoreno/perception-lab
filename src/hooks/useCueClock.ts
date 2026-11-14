import { useEffect, useEffectEvent, useRef } from 'react'

type CueClockOptions = {
  /** True while waiting for the cue (the foreperiod). */
  waiting: boolean
  /** True while the cue is on screen and the clock runs. */
  showing: boolean
  /** Changes on every trial, so a new trial gets a new random wait even if `waiting` stays true. */
  trial: number
  /** Called when the random wait is over: show the cue. */
  onCue: () => void
  /** Shortest and longest wait in ms. A random wait stops you anticipating the cue. */
  waitMs?: readonly [min: number, max: number]
}

/**
 * The trial loop shared by the timed demos: wait a random time, show the
 * cue, and start the clock on the frame that paints it. Returns a ref
 * holding the time the cue appeared (performance.now() clock); subtract it
 * from an event's timeStamp to get the response time.
 */
export function useCueClock({ waiting, showing, trial, onCue, waitMs = [800, 1600] }: CueClockOptions) {
  const shownAt = useRef(0)
  const [min, max] = waitMs
  // The latest onCue without making it a dependency: the timer must not restart when the parent re-renders.
  const fireCue = useEffectEvent(onCue)

  useEffect(() => {
    if (!waiting) return
    const timer = window.setTimeout(fireCue, min + Math.random() * (max - min))
    return () => window.clearTimeout(timer)
  }, [waiting, trial, min, max])

  useEffect(() => {
    if (!showing) return
    // In the DOM now; requestAnimationFrame refines it to the frame that paints it
    // (hidden tabs never paint, so the first reading keeps the demo working there).
    const committed = performance.now()
    shownAt.current = committed
    const frame = requestAnimationFrame(() => {
      // Only trust a frame that comes promptly; a throttled background tab can fire it seconds later.
      const painted = performance.now()
      if (painted - committed < 100) shownAt.current = painted
    })
    return () => cancelAnimationFrame(frame)
  }, [showing, trial])

  return shownAt
}

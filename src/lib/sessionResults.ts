import { useSyncExternalStore } from 'react'

/**
 * Summaries one demo publishes so another can compare against them, for
 * this visit only. The store lives in memory: nothing is written to
 * storage or sent anywhere, and a reload clears it.
 */
export type SessionResults = {
  /** Simple reaction time: one stimulus, one response. */
  reaction: { medianMs: number; trials: number }
  /** Hick: mean correct reaction time per number of options. */
  hick: { byOptions: { options: number; meanMs: number }[]; trials: number }
}

type Key = keyof SessionResults

const results: Partial<SessionResults> = {}
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function publishResult<K extends Key>(key: K, value: SessionResults[K]) {
  results[key] = value
  listeners.forEach((listener) => listener())
}

/**
 * Read one summary and re-render when it changes. useSyncExternalStore is
 * React's way to subscribe to state that lives outside React: it calls
 * `subscribe` once, and `getSnapshot` on every render to read the value.
 * The snapshot must return the same object until the value changes, which
 * holds here because publishResult replaces the entry, never mutates it.
 */
export function useSessionResult<K extends Key>(key: K): SessionResults[K] | undefined {
  return useSyncExternalStore(subscribe, () => results[key])
}

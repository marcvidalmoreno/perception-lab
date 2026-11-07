import { useCallback, useState } from 'react'

/**
 * A growing list of trial results with add and reset.
 * Generic over the trial shape, so every demo reuses it with its own type.
 */
export function useTrials<T>() {
  const [trials, setTrials] = useState<T[]>([])

  // useCallback keeps the same function identity between renders, so
  // children or effects that receive `add` don't re-run needlessly.
  const add = useCallback((trial: T) => {
    setTrials((previous) => [...previous, trial])
  }, [])

  const reset = useCallback(() => setTrials([]), [])

  return { trials, add, reset } as const
}

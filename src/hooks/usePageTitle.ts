import { useEffect } from 'react'

const SITE = 'Perception Lab'

/** Sets document.title while the calling page is on screen. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])
}

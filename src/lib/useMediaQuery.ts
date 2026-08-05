import { useEffect, useState } from 'react'

/**
 * Tracks a CSS media query in JS. The post editor uses this to decide whether the
 * live preview is a permanent side pane or a tab, so the preview is mounted exactly
 * once either way.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  )

  useEffect(() => {
    const mql = window.matchMedia(query)
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches)
    setMatches(mql.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [query])

  return matches
}

/** The breakpoint at which the editor becomes two columns. Matches Tailwind's `lg`. */
export const WIDE_EDITOR_QUERY = '(min-width: 1024px)'

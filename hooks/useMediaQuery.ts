'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Live result of a CSS media query (false during server rendering). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** Same breakpoint as the `compact:` variant in globals.css (phone layout). */
export const COMPACT_QUERY = '(max-width: 767.98px), (max-height: 499.98px)';

export function useIsCompact(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

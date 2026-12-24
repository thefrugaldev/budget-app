"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * One URL search param as client state: the raw value (`null` when absent) and
 * a setter. Setting `null` removes the param; other params are kept. The URL
 * is the source of truth, so bookmarks, sharing and reloads restore the view.
 *
 * Writes use `window.history.replaceState`, a shallow update Next syncs into
 * `useSearchParams` (the App Router SPA guide), for the same reason as
 * `useTransactionFilterParams`: `router.replace` would re-run the page's
 * server component on every change for nothing, when the control's effect is
 * computed on the client. No history entry is added per change.
 *
 * Callers parse the raw value with a domain parser that falls back to a
 * default, and write `null` when the user picks the default, so the plain page
 * keeps a clean URL. Components using this need a `<Suspense>` boundary.
 */
export function useSearchParam(key: string): [string | null, (next: string | null) => void] {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // Key off the string: the searchParams object isn't guaranteed stable.
  const search = searchParams.toString();
  const value = new URLSearchParams(search).get(key);

  const setValue = useCallback(
    (next: string | null) => {
      const params = new URLSearchParams(search);
      if (next === null) params.delete(key);
      else params.set(key, next);
      const query = params.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
    [key, search, pathname],
  );

  return [value, setValue];
}

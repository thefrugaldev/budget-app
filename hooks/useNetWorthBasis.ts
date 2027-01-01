"use client";

import { useCallback, useState } from "react";

import { serializeNetWorthBasisCookie } from "@/lib/net-worth/basis-preference";
import type { NetWorthBasis } from "@/types/net-worth";

/**
 * The remembered net worth basis (#257, story 7), shared by Trends and the Net
 * worth page. `initial` is what the server read from the cookie and painted, so
 * seeding from it avoids a hydration mismatch or a flash. Changing the basis
 * writes the cookie directly, with no server round trip; the next page load
 * reads it back. A reading preference, so viewers use it too (story 23).
 * Same shape as `useViewPreference`.
 */
export function useNetWorthBasis(initial: NetWorthBasis): {
  basis: NetWorthBasis;
  setBasis: (next: NetWorthBasis) => void;
} {
  const [basis, setBasisState] = useState<NetWorthBasis>(initial);

  const setBasis = useCallback((next: NetWorthBasis) => {
    try {
      document.cookie = serializeNetWorthBasisCookie(next);
    } catch {
      // Cookies disabled: the switch still works for this page view.
    }
    setBasisState(next);
  }, []);

  return { basis, setBasis };
}

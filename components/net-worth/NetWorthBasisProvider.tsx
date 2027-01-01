"use client";

import { useMemo, type ReactNode } from "react";

import { NetWorthBasisContext } from "@/hooks/net-worth-basis-context";
import { useCookiePreference } from "@/hooks/useCookiePreference";
import { seriesForBasis } from "@/lib/net-worth/basis";
import { serializeNetWorthBasisCookie } from "@/lib/net-worth/basis-preference";
import type { NetWorthBasis, NetWorthBasisSeries } from "@/types/net-worth";

/**
 * Holds the net worth basis for everything under it (#257): the toggle and
 * every chart that follows it. Both histories arrive from the server, so a
 * switch redraws at once with no round trip. The basis is remembered in a
 * cookie (`useCookiePreference`, story 7), and `initialBasis` is the server's
 * read of it, so the first paint is already right. A reading preference, so
 * viewers use it too (story 23).
 */
export function NetWorthBasisProvider({
  series,
  initialBasis,
  children,
}: {
  series: NetWorthBasisSeries;
  initialBasis: NetWorthBasis;
  children: ReactNode;
}) {
  const { value: basis, setValue: setBasis } = useCookiePreference(initialBasis, serializeNetWorthBasisCookie);
  const value = useMemo(
    () => ({ basis, setBasis, series: seriesForBasis(series, basis), homeFromYm: series.homeFromYm }),
    [basis, setBasis, series],
  );
  return <NetWorthBasisContext.Provider value={value}>{children}</NetWorthBasisContext.Provider>;
}

"use client";

import { useMemo, type ReactNode } from "react";

import { NetWorthBasisContext } from "@/hooks/net-worth-basis-context";
import { useNetWorthBasis } from "@/hooks/useNetWorthBasis";
import { seriesForBasis } from "@/lib/net-worth/basis";
import type { NetWorthBasis, NetWorthBasisSeries } from "@/types/net-worth";

/**
 * Holds the net worth basis for everything under it (#257): the toggle and
 * every chart that follows it. Both histories arrive from the server, so a
 * switch redraws at once with no round trip. `initialBasis` is the server's
 * read of the remembered cookie, so the first paint is already right.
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
  const { basis, setBasis } = useNetWorthBasis(initialBasis);
  const value = useMemo(
    () => ({ basis, setBasis, series: seriesForBasis(series, basis), homeFromYm: series.homeFromYm }),
    [basis, setBasis, series],
  );
  return <NetWorthBasisContext.Provider value={value}>{children}</NetWorthBasisContext.Provider>;
}

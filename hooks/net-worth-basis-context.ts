"use client";

import { createContext } from "react";

import { DEFAULT_NET_WORTH_BASIS } from "@/lib/net-worth/basis-preference";
import type { NetWorthBasisView } from "@/types/net-worth";

/**
 * The net worth basis a surface's toggle and charts share (#257). Lives beside
 * `useNetWorthBasisView`, like `RoleContext` beside `useCanEdit`, so the hook
 * doesn't depend on the provider component. Outside a provider it reads as
 * liquid with nothing to draw.
 */
export const NetWorthBasisContext = createContext<NetWorthBasisView>({
  basis: DEFAULT_NET_WORTH_BASIS,
  setBasis: () => {},
  series: [],
  homeFromYm: null,
});

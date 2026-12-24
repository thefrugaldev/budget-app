"use client";

import { createContext } from "react";

import type { NetWorthPoint } from "@/types/net-worth";

/**
 * The net-worth series the Trends charts draw, after the liabilities switch
 * (#216 chunk 10). Lives beside `useTrendsNetWorthSeries`, like `RoleContext`
 * beside `useCanEdit`, so the hook doesn't depend on the provider component.
 * Defaults to an empty series: a chart outside the provider draws nothing.
 */
export const TrendsNetWorthContext = createContext<NetWorthPoint[]>([]);

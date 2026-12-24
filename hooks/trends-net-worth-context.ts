"use client";

import { createContext } from "react";

import type { TrendsNetWorthView } from "@/types/trends";

/**
 * What the Trends net-worth charts draw after the liabilities switch (#216
 * chunk 10). Lives beside `useTrendsNetWorthView`, like `RoleContext` beside
 * `useCanEdit`, so the hook doesn't depend on the provider component.
 * Defaults to an empty series: a chart outside the provider draws nothing.
 */
export const TrendsNetWorthContext = createContext<TrendsNetWorthView>({ series: [], assetsOnly: false });

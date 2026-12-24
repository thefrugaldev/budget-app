"use client";

import { useContext } from "react";

import type { TrendsNetWorthView } from "@/types/trends";

import { TrendsNetWorthContext } from "./trends-net-worth-context";

/**
 * What a Trends net-worth chart (C1–C5) draws: the monthly series the
 * section's liabilities switch selects, and whether it is assets only, so the
 * chart can say so beside its figures (#216 chunk 10, story 31). Provided by
 * `TrendsNetWorthProvider`.
 */
export function useTrendsNetWorthView(): TrendsNetWorthView {
  return useContext(TrendsNetWorthContext);
}

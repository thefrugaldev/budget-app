"use client";

import { useContext } from "react";

import type { NetWorthPoint } from "@/types/net-worth";

import { TrendsNetWorthContext } from "./trends-net-worth-context";

/**
 * The monthly net-worth series for a Trends chart (C1–C5): assets only, or
 * with liabilities, as the section's switch says (#216 chunk 10, story 31).
 * Provided by `TrendsNetWorthProvider`.
 */
export function useTrendsNetWorthSeries(): NetWorthPoint[] {
  return useContext(TrendsNetWorthContext);
}

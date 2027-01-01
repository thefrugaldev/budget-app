"use client";

import { useContext } from "react";

import type { NetWorthBasisView } from "@/types/net-worth";

import { NetWorthBasisContext } from "./net-worth-basis-context";

/**
 * The chosen net worth basis and the history it draws (#257), provided by
 * `NetWorthBasisProvider`. Charts read `series`; the toggle reads and sets
 * `basis`.
 */
export function useNetWorthBasisView(): NetWorthBasisView {
  return useContext(NetWorthBasisContext);
}

"use client";

import { serializeViewCookie } from "@/lib/view";
import type { ViewPreference } from "@/types/view";

import { useCookiePreference } from "./useCookiePreference";

/**
 * The shared card/list view preference (#203), backing every `ViewToggle`: a
 * {@link useCookiePreference} on the view cookie (`lib/view`). `initial` is the
 * server's read of that cookie, so the first paint is already right.
 *
 * Controlled-surface pattern: one surface owns this hook and feeds `view` to
 * both its `ViewToggle` and its rendered content, so the toggle and the layout
 * never disagree. Usable by everyone, viewers included (story 6).
 */
export function useViewPreference(initial: ViewPreference): {
  view: ViewPreference;
  setView: (next: ViewPreference) => void;
} {
  const { value, setValue } = useCookiePreference(initial, serializeViewCookie);
  return { view: value, setView: setValue };
}

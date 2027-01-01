import { serializePreferenceCookie } from "@/lib/preference-cookie";
import type { NetWorthBasis } from "@/types/net-worth";

/**
 * Cookie holding the remembered {@link NetWorthBasis} (#257, story 7). A cookie,
 * not localStorage, so a server render reads it and paints the chosen basis on
 * the first frame, with no flash. One cookie, so every surface with the
 * toggle shares it: Trends now, the Net worth page from #257 chunk 4. Written
 * by `useCookiePreference`, like the card/list view cookie in `lib/view`.
 */
export const NET_WORTH_BASIS_COOKIE = "budget-net-worth-basis";

/** The basis when none is remembered: liquid (#257, story 3). */
export const DEFAULT_NET_WORTH_BASIS: NetWorthBasis = "liquid";

/**
 * Coerce a stored value into a basis, falling back to
 * {@link DEFAULT_NET_WORTH_BASIS} for anything unrecognised (missing cookie,
 * tampering, a future value). The server and the client seed from the same
 * parse, so the first paint and hydration agree.
 */
export function parseNetWorthBasis(raw: string | null | undefined): NetWorthBasis {
  return raw === "liquid" || raw === "including-home" ? raw : DEFAULT_NET_WORTH_BASIS;
}

/** The `document.cookie` assignment that remembers a basis for every page of the app. */
export function serializeNetWorthBasisCookie(basis: NetWorthBasis): string {
  return serializePreferenceCookie(NET_WORTH_BASIS_COOKIE, basis);
}

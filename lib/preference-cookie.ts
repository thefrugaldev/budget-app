/** A year, in seconds: a remembered reading preference outlives the session. */
const PREFERENCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * The `document.cookie` assignment that remembers a reading preference (the
 * card/list view, the net worth basis). Preferences live in plain cookies, not
 * localStorage, so a server render reads them and paints the chosen state on
 * the first frame; they carry no secret, so the client writes them directly.
 * A root path and `SameSite=Lax` keep each one readable by every server render
 * of the app. Pure (no DOM), so it's unit-testable; `useCookiePreference`
 * assigns the result.
 */
export function serializePreferenceCookie(name: string, value: string): string {
  return `${name}=${value}; path=/; max-age=${PREFERENCE_COOKIE_MAX_AGE}; samesite=lax`;
}

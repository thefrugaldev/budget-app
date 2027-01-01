"use client";

import { useCallback, useState } from "react";

/**
 * A reading preference remembered in a cookie (the card/list view, the net
 * worth basis). `initial` is what the server read from the cookie and painted,
 * so seeding state from it avoids a hydration mismatch and a flash-then-switch.
 * Changing the value writes the cookie (`serialize`, built on
 * `serializePreferenceCookie`) directly, with no server round trip; the next
 * full load reads it back server-side. A read affordance, so viewers use it
 * too: nothing here changes household data.
 */
export function useCookiePreference<T extends string>(
  initial: T,
  serialize: (value: T) => string,
): { value: T; setValue: (next: T) => void } {
  const [value, setValueState] = useState<T>(initial);

  const setValue = useCallback(
    (next: T) => {
      try {
        document.cookie = serialize(next);
      } catch {
        // Cookies disabled: the switch still works for this page view.
      }
      setValueState(next);
    },
    [serialize],
  );

  return { value, setValue };
}

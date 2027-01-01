import { describe, expect, it } from "vitest";

import { serializePreferenceCookie } from "./preference-cookie";

describe("serializePreferenceCookie", () => {
  it("writes the value under the name, rooted for the whole app, for a year", () => {
    expect(serializePreferenceCookie("budget-x", "on")).toBe(
      "budget-x=on; path=/; max-age=31536000; samesite=lax",
    );
  });
});

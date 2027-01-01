import { describe, expect, it } from "vitest";

import {
  DEFAULT_NET_WORTH_BASIS,
  NET_WORTH_BASIS_COOKIE,
  parseNetWorthBasis,
  serializeNetWorthBasisCookie,
} from "./basis-preference";

describe("parseNetWorthBasis", () => {
  it("reads a remembered basis", () => {
    expect(parseNetWorthBasis("liquid")).toBe("liquid");
    expect(parseNetWorthBasis("including-home")).toBe("including-home");
  });

  it("falls back to liquid when missing or unknown", () => {
    for (const raw of [null, undefined, "", "include", "exclude", "Liquid"]) {
      expect(parseNetWorthBasis(raw)).toBe("liquid");
    }
  });

  it("liquid is the default", () => {
    expect(DEFAULT_NET_WORTH_BASIS).toBe("liquid");
  });
});

describe("serializeNetWorthBasisCookie", () => {
  it("writes an app-wide, year-long, lax cookie that parses back", () => {
    const cookie = serializeNetWorthBasisCookie("including-home");
    expect(cookie).toBe(`${NET_WORTH_BASIS_COOKIE}=including-home; path=/; max-age=31536000; samesite=lax`);
    expect(parseNetWorthBasis(cookie.split(";")[0].split("=")[1])).toBe("including-home");
  });
});

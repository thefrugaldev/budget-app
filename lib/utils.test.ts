import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("keeps the type-scale tokens beside a text colour", () => {
    expect(cn("text-hero", "text-foreground")).toBe("text-hero text-foreground");
    expect(cn("text-display", "text-signal-good-foreground")).toBe("text-display text-signal-good-foreground");
  });

  it("still lets a later size replace an earlier one", () => {
    expect(cn("text-hero", "text-sm")).toBe("text-sm");
  });
});

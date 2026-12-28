import { describe, expect, it } from "vitest";

import { netWorthPointDetail } from "./point-detail";

describe("netWorthPointDetail", () => {
  it("titles the month with its net worth", () => {
    expect(netWorthPointDetail({ ym: "2026-06", net: 1500 }, undefined).title).toBe("June 2026 · $1,500");
  });

  it("titles the month in progress so far", () => {
    expect(netWorthPointDetail({ ym: "2026-12", net: 1500 }, undefined, true).title).toBe("December 2026 so far · $1,500");
  });

  it("marks the first month, which has nothing to compare with", () => {
    expect(netWorthPointDetail({ ym: "2019-05", net: 100 }, undefined).detail).toBe("First recorded month");
  });

  it("states a rise with a sign, a percentage and the good tone", () => {
    const d = netWorthPointDetail({ ym: "2026-06", net: 1100 }, { ym: "2026-05", net: 1000 });
    expect(d.detail).toBe("+$100 (+10.0%) vs May");
    expect(d.detailClassName).toBe("text-signal-good-foreground");
  });

  it("states a fall with a minus sign and the bad tone", () => {
    const d = netWorthPointDetail({ ym: "2026-06", net: 900 }, { ym: "2026-05", net: 1000 });
    expect(d.detail).toBe("−$100 (−10.0%) vs May");
    expect(d.detailClassName).toBe("text-signal-bad-foreground");
  });

  it("never prints a signed zero for a change that rounds away", () => {
    const d = netWorthPointDetail({ ym: "2026-06", net: 1_413_000 }, { ym: "2026-05", net: 1_414_000 });
    expect(d.detail).toBe("−$1,000 (−0.1%) vs May");
    const tiny = netWorthPointDetail({ ym: "2026-06", net: 1_413_900 }, { ym: "2026-05", net: 1_414_000 });
    expect(tiny.detail).toBe("−$100 (0.0%) vs May");
  });

  it("leaves a flat month untoned", () => {
    const d = netWorthPointDetail({ ym: "2026-06", net: 1000 }, { ym: "2026-05", net: 1000 });
    expect(d.detail).toBe("+$0.00 (0.0%) vs May");
    expect(d.detailClassName).toBeUndefined();
  });

  it("drops the percentage when the prior month isn't positive", () => {
    expect(netWorthPointDetail({ ym: "2026-06", net: 50 }, { ym: "2026-05", net: -100 }).detail).toBe(
      "+$150 vs May",
    );
    expect(netWorthPointDetail({ ym: "2026-06", net: 50 }, { ym: "2026-05", net: 0 }).detail).toBe(
      "+$50.00 vs May",
    );
  });
});

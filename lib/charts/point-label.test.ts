import { describe, expect, it } from "vitest";

import { pointAriaLabel } from "./point-label";

describe("pointAriaLabel", () => {
  it("is just the title when there is no detail", () => {
    expect(pointAriaLabel({ title: "June 2026" })).toBe("June 2026");
  });

  it("joins title and detail with a full stop", () => {
    expect(pointAriaLabel({ title: "June 2026", detail: "Up $1,200" })).toBe("June 2026. Up $1,200");
  });

  it("joins detail lines with commas", () => {
    expect(pointAriaLabel({ title: "Apr", detail: "2026 $16,000\n2025 $15,200" })).toBe(
      "Apr. 2026 $16,000, 2025 $15,200",
    );
  });
});

describe("pointAriaLabel with table rows", () => {
  const rows = [
    { key: "a", label: "Savings", value: "$12,000", note: "+$300" },
    { key: "b", label: "Brokerage", value: "$40,000" },
  ];

  it("reads the title, subtitle, then each row as label, value and note", () => {
    expect(pointAriaLabel({ title: "November 2026", subtitle: "vs Oct", rows })).toBe(
      "November 2026, vs Oct. Savings $12,000 +$300, Brokerage $40,000",
    );
  });

  it("reads the footer last", () => {
    expect(
      pointAriaLabel({ title: "Nov", rows, footer: { key: "t", label: "Total shown", value: "$52,000" } }),
    ).toBe("Nov. Savings $12,000 +$300, Brokerage $40,000, Total shown $52,000");
  });

  it("ignores the text detail when rows are set", () => {
    expect(pointAriaLabel({ title: "Nov", detail: "ignored", rows: [rows[1]] })).toBe("Nov. Brokerage $40,000");
  });

  it("is just the title when there are no rows", () => {
    expect(pointAriaLabel({ title: "Nov", rows: [] })).toBe("Nov");
  });
});

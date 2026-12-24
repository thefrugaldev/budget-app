import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * One Trends page section (Net worth, Spending, Saving): a ruled heading over
 * its chart cards. `controls` are section-wide settings that apply to every
 * chart in it, such as the Net worth section's liabilities switch (#216 chunk 10).
 */
export function TrendsSection({
  title,
  controls,
  children,
}: {
  title: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-10 first:mt-0">
      <SectionHeading variant="divider">{title}</SectionHeading>
      {controls && <div className="mb-4">{controls}</div>}
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

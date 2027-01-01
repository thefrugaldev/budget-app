import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * One Trends page section (Net worth, Spending, Saving): a ruled heading over
 * its chart cards. `controls` are settings for every chart in the section, such
 * as the Net worth section's basis toggle (#257).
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

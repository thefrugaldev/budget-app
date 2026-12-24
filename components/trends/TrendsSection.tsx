import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/SectionHeading";

/** One Trends page section (Net worth, Spending, Saving): a ruled heading over its chart cards. */
export function TrendsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <SectionHeading variant="divider">{title}</SectionHeading>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useNetWorthBasisView } from "@/hooks/useNetWorthBasisView";
import { NET_WORTH_BASIS_OPTIONS, netWorthBasisNote } from "@/lib/net-worth/basis";

/**
 * The Liquid / Including home switch (#257, stories 5, 8, 25, 27): a labelled
 * radio group, so a screen reader hears "Net worth basis" and the checked
 * option. The line under it names what the figures count, and is announced when
 * it changes. Usable by every role; it changes what is shown, not any data.
 */
export function NetWorthBasisControl() {
  const { basis, setBasis, homeFromYm } = useNetWorthBasisView();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-xs text-muted-foreground" aria-hidden>
        Net worth basis
      </span>
      <SegmentedControl label="Net worth basis" options={NET_WORTH_BASIS_OPTIONS} value={basis} onChange={setBasis} />
      <p className="basis-full text-xs text-muted-foreground" aria-live="polite">
        {netWorthBasisNote(basis, homeFromYm)}
      </p>
    </div>
  );
}

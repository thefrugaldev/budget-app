"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, liabilitiesNote, parseLiabilitiesParam } from "@/lib/trends";
import type { LiabilitiesMode } from "@/types/trends";

const OPTIONS: readonly { value: LiabilitiesMode; label: string }[] = [
  { value: "exclude", label: "Exclude" },
  { value: "include", label: "Include" },
];

/**
 * The Net worth section's liabilities switch (#216 chunk 10, story 31), kept
 * in the URL; Exclude is the default and leaves the URL clean. The note under
 * it says what the charts now show and why, so the difference from the Net
 * worth page's headline is never a surprise. The page omits it when there are
 * no liabilities.
 */
export function LiabilitiesControl({ liabilitiesFromYm }: { liabilitiesFromYm: string }) {
  const [raw, setRaw] = useSearchParam(TRENDS_PARAMS.liabilities);
  const mode = parseLiabilitiesParam(raw);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-xs text-muted-foreground" aria-hidden>
        Liabilities
      </span>
      <SegmentedControl
        label="Liabilities"
        options={OPTIONS}
        value={mode}
        onChange={(next) => setRaw(next === "exclude" ? null : next)}
      />
      <p className="basis-full text-xs text-muted-foreground" aria-live="polite">
        {liabilitiesNote(mode, liabilitiesFromYm)}
      </p>
    </div>
  );
}

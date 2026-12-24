import { COLLECTIONS } from "@/lib/db/collections";
import type { NetWorthTotalDocument } from "@/lib/db/documents";
import { scopedCollection } from "@/lib/db/household-scope";
import { toNetWorthTotal } from "@/lib/db/mappers";
import type { NetWorthTotal } from "@/types/net-worth";

/**
 * The household's imported month-level net-worth totals (#216), in month order —
 * the pre-check-in history `monthlyNetWorthSeries` merges beneath recorded
 * snapshots. Read-only here: the archive importer is the only writer.
 */
export async function listNetWorthTotals(): Promise<NetWorthTotal[]> {
  const totals = await scopedCollection<NetWorthTotalDocument>(COLLECTIONS.netWorthTotals);
  const docs = await totals.find().sort({ ym: 1 }).toArray();
  return docs.map(toNetWorthTotal);
}

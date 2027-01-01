"use client";

import { useMemo, useState } from "react";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { MultiLineChart } from "@/components/charts/MultiLineChart";
import { useLocalTodayIso } from "@/hooks/useLocalTodayIso";
import { useNetWorthBasisView } from "@/hooks/useNetWorthBasisView";
import { fmt, monthLabel, monthLabelShort, monthShortYear } from "@/lib/budget";
import { seriesDash } from "@/lib/charts/path";
import { yearTicks } from "@/lib/charts/year-ticks";
import { accountHistorySeries } from "@/lib/net-worth/account-history";
import { accountPointDetail } from "@/lib/net-worth/account-point-detail";
import {
  accountLineLabels,
  accountRecordsStartYm,
  accountSelectorGroups,
  defaultAccountSelection,
  hasLiquidHistoryBefore,
  sameAccountSelection,
  toggleAccountSelection,
} from "@/lib/net-worth/account-selection";
import { rangeSlice } from "@/lib/net-worth/range-window";
import type { LineSeries } from "@/types/charts";
import type { Account, AccountHistory, NetWorthRange, Snapshot } from "@/types/net-worth";

import { NetWorthAccountPicker } from "./NetWorthAccountPicker";
import { NetWorthRangeControl } from "./NetWorthRangeControl";

// Line tones, in the order accounts take them. Cycles past six; the dash
// pattern (`seriesDash`) and the end label tell repeats apart.
const LINE_COLORS = [
  "text-chart-5",
  "text-chart-1",
  "text-chart-2",
  "text-chart-6",
  "text-chart-4",
  "text-chart-3",
] as const;

/**
 * The By account chart (#263): each account's recorded balance over time, one
 * line per account, below Trajectory on the Net worth page.
 *
 * - **Default accounts follow the net worth basis** (story 3): the open
 *   accounts it counts (`defaultAccountSelection`), so the lines add up to the
 *   Trajectory above. The picker (`NetWorthAccountPicker`, stories 4–7)
 *   narrows or widens that; a basis switch then leaves the pick alone, and
 *   Reset returns to the default. A liability is drawn as the amount owed
 *   and named "(owed)" (story 10).
 * - **Built for short history** (stories 11, 12): a dot marks each month an
 *   account was actually recorded, and a note says when account-by-account
 *   records start if earlier history exists only as a combined total.
 * - **Honest wording** (story 17): the caption says balances include deposits
 *   and transfers, so a rise isn't read as investment growth.
 * - Hover or focus shows every shown account's balance and its change from its
 *   previous recorded month (story 15). The same window is mirrored in a
 *   hidden data table (story 20).
 */
export function NetWorthByAccount({ accounts, snapshots }: { accounts: Account[]; snapshots: Snapshot[] }) {
  const { basis } = useNetWorthBasisView();
  const [range, setRange] = useState<NetWorthRange>("12m");
  // Local calendar month for YTD ("" until hydrated, like Trajectory; the
  // default range is 12M, which ignores it).
  const currentYm = useLocalTodayIso().slice(0, 7);

  const labels = useMemo(() => accountLineLabels(accounts), [accounts]);
  const recordsNote = useMemo(() => {
    const start = accountRecordsStartYm(accounts, snapshots);
    if (start === null || !hasLiquidHistoryBefore(accounts, snapshots, start)) return null;
    return `Account-by-account records start ${monthShortYear(start)}. Before then, only the combined total was recorded.`;
  }, [accounts, snapshots]);
  // The owner's pick, or null to follow the basis default (story 7). Once
  // picked, a basis switch leaves it alone; Reset returns to the default.
  // Stored as null whenever it matches the default, so "picked" means changed.
  const [picked, setPicked] = useState<string[] | null>(null);
  const defaultSelection = useMemo(() => defaultAccountSelection(accounts, basis), [accounts, basis]);
  const selected = picked ?? defaultSelection;
  // Tones follow an account's place among all accounts, so a line keeps its
  // look when the range or the selection changes.
  const order = useMemo(() => {
    const { open, closed } = accountSelectorGroups(accounts);
    return new Map([...open, ...closed].map((a, i) => [a.id, i]));
  }, [accounts]);
  const history = useMemo(() => {
    const chosen = new Set(selected);
    return accountHistorySeries(
      accounts.filter((a) => chosen.has(a.id)),
      snapshots,
    );
  }, [accounts, snapshots, selected]);

  const enoughForChart = history.yms.length >= 2;
  // Picked accounts never checked in have no line in any range, so they're
  // named here rather than in the window's no-records note.
  const neverRecorded = selected
    .filter((id) => !history.lines.some((l) => l.accountId === id))
    .map((id) => labels.get(id) ?? id);

  return (
    <section aria-labelledby="nw-by-account-title" className="rounded-3xl bg-card p-5 ring-1 ring-border sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="nw-by-account-title" className="font-heading text-xl font-semibold tracking-tight">
            By account
          </h2>
          <p className="text-xs text-muted-foreground">
            How each balance moved at each check-in, deposits and transfers included
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NetWorthAccountPicker
            accounts={accounts}
            labels={labels}
            selected={selected}
            onToggle={(id, on) => {
              // A pick put back to the default counts as untouched again, so
              // it follows the basis and Reset hides.
              const next = toggleAccountSelection(accounts, selected, id, on);
              setPicked(sameAccountSelection(next, defaultSelection) ? null : next);
            }}
            onReset={picked === null ? null : () => setPicked(null)}
          />
          {enoughForChart && <NetWorthRangeControl value={range} onChange={setRange} />}
        </div>
      </div>

      {!enoughForChart ? (
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          {picked === null
            ? "Each account gets a line once two months have been recorded. Record again next month to see them."
            : "Not enough recorded for the accounts picked yet. Pick another account, or reset."}
        </p>
      ) : (
        renderWindow(history, labels, order, rangeSlice(history.yms, range, currentYm))
      )}

      {neverRecorded.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">No records yet for {neverRecorded.join(", ")}.</p>
      )}
      {recordsNote && <p className="mt-3 text-xs text-muted-foreground">{recordsNote}</p>}
    </section>
  );
}

// The chart and data table for one range window. Split out so the window's
// lines are built only once the whole history has two or more months.
function renderWindow(
  history: AccountHistory,
  labels: Map<string, string>,
  order: Map<string, number>,
  [start, end]: [number, number],
) {
  const yms = history.yms.slice(start, end);
  // Lines with a value somewhere in the window; an account recorded only
  // outside it is left out rather than drawn as nothing.
  const lines = history.lines.filter((l) => l.values.slice(start, end).some((v) => v !== null));

  if (yms.length < 2 || lines.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Not enough recorded in this range yet. Switch to 12M or All to see each account.
      </p>
    );
  }

  // Colour and dash both follow an account's place among all accounts, so a
  // line keeps its look when the range or selection changes, and the pair
  // (6 tones, 4 dashes) repeats only every 12 accounts.
  const series: LineSeries[] = lines.map((line) => {
    const i = order.get(line.accountId) ?? 0;
    return {
      key: line.accountId,
      label: labels.get(line.accountId) ?? line.accountId,
      colorClass: LINE_COLORS[i % LINE_COLORS.length],
      dash: seriesDash(i),
      values: line.values.slice(start, end),
      markers: line.recorded.slice(start, end),
    };
  });
  // The tooltip reads the full history, so a window's first month still
  // reports its change from the check-in before the window.
  const shown: AccountHistory = { yms: history.yms, lines };
  // Picked accounts with records only outside this window (a home sold years
  // ago, under 12M) are named, so a pick never silently draws nothing.
  const outside = history.lines
    .filter((l) => !lines.includes(l))
    .map((l) => labels.get(l.accountId) ?? l.accountId);
  const ariaLabel =
    `Recorded balance of ${lines.length} ${lines.length === 1 ? "account" : "accounts"}, ` +
    `${monthLabel(yms[0])} to ${monthLabel(yms[yms.length - 1])}.`;

  return (
    <>
      <div className="mt-4">
        <MultiLineChart
          labels={yms.map(monthLabelShort)}
          series={series}
          ariaLabel={ariaLabel}
          baseline="fit"
          xTicks={yearTicks(yms)}
          detail={(i) => accountPointDetail(shown, labels, start + i)}
          endLabels
        />
      </div>
      {outside.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          No records in this range for {outside.join(", ")}. Switch to All to see{" "}
          {outside.length === 1 ? "it" : "them"}.
        </p>
      )}
      <ChartDataTable
        caption="Recorded balance by account and month"
        columns={["Month", ...series.map((s) => s.label)]}
        rows={yms.map((ym, i) => ({
          key: ym,
          header: monthLabel(ym),
          cells: series.map((s) => (s.values[i] === null ? "No record" : fmt(s.values[i] as number))),
        }))}
      />
    </>
  );
}

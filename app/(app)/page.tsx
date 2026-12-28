import type { Metadata } from "next";
import { Suspense } from "react";

import { HeaderIncome } from "@/components/budget/income/HeaderIncome";
import { GrowthColumns } from "@/components/budget/pulse/GrowthColumns";
import { NeedsAttention } from "@/components/budget/pulse/NeedsAttention";
import { WorthRevisiting } from "@/components/budget/pulse/WorthRevisiting";
import { DateScopeSelector } from "@/components/budget/shared/DateScopeSelector";
import {
  aggregateRange,
  buildTargetSuggestionView,
  computeIncomeForRange,
  computeSavingsRate,
  currentMonthKey,
  describeDateScope,
  fmt,
  formatMonthSpan,
  isCategoryActiveInRange,
  monthProgress,
  planTargetForMonth,
  rangeTrend,
  resolveScopeWindow,
  savingsRateToneClass,
  selectAttention,
  selectTargetSuggestions,
  trendWindow,
} from "@/lib/budget";
import { cn } from "@/lib/utils";
import type { TargetSuggestionView } from "@/types/target-suggestion";
import { requireHouseholdId } from "@/lib/auth/session";
import { ensureSeeded } from "@/lib/db/seed";
import { listCategories } from "@/lib/repositories/categories";
import { listCategoryTargets } from "@/lib/repositories/category-targets";
import { listTargetSuggestionDismissals } from "@/lib/repositories/target-suggestion-dismissals";
import { listAllTransactions } from "@/lib/repositories/transactions";

// The root layout's title.template adds " — Budget" (this page sits in the
// (app) route group, so the template does apply).
export const metadata: Metadata = {
  title: "Pulse",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await ensureSeeded(await requireHouseholdId());
  const [{ from: fromParam, to: toParam }, categories, targets, transactions, dismissals] =
    await Promise.all([
      searchParams,
      listCategories(),
      listCategoryTargets(),
      listAllTransactions(),
      listTargetSuggestionDismissals(),
    ]);

  const now = new Date();
  const thisMonth = currentMonthKey(now);
  // Unified date scope (#160): the shared DateScopeSelector writes a `from`/`to`
  // window; an empty (or single-sided, hand-edited) URL falls back to the
  // this-month default — the pre-#160 landing. The server-side aggregation is
  // unchanged; only the window it runs over widened.
  const { from: fromDay, to: toDay } = resolveScopeWindow(fromParam, toParam, now);
  const ymStart = fromDay.slice(0, 7);
  const ymEnd = toDay.slice(0, 7);
  // Oldest transaction anchors "All time" and bounds the year selector.
  const earliestDate = transactions.reduce<string | undefined>(
    (min, t) => (min === undefined || t.date < min ? t.date : min),
    undefined,
  );

  const aggregates = aggregateRange(
    transactions,
    categories,
    ymStart,
    ymEnd,
    targets,
  );
  const aggregateById = new Map(aggregates.map((row) => [row.categoryId, row]));

  // Story 11: hide categories whose lifecycle doesn't overlap the active range
  // from the overview. The detail page still loads them by id (story 12), so a
  // user can always navigate back into an ended category's history.
  const inRange = categories.filter((c) =>
    isCategoryActiveInRange(c, ymStart, ymEnd),
  );
  const expenses = inRange.filter((c) => c.kind === "expense");
  const savings = inRange.filter((c) => c.kind === "savings");
  // Income aggregation continues to read from the unfiltered category set so
  // current-month baselines include sources that pre-date or post-date the
  // selected range.
  const incomeCategories = categories.filter((c) => c.kind === "income");

  const expenseTotal = expenses.reduce(
    (s, c) => s + (aggregateById.get(c.id)?.total ?? 0),
    0,
  );
  const savingsTotal = savings.reduce(
    (s, c) => s + (aggregateById.get(c.id)?.total ?? 0),
    0,
  );
  const incomeForRange = computeIncomeForRange(
    incomeCategories,
    targets,
    transactions,
    ymStart,
    ymEnd,
    now,
  );
  const savingsRate = computeSavingsRate(incomeForRange, savingsTotal);
  // One label for the whole scope — a preset, a calendar year, all-time, or a
  // custom span — for the eyebrow and the inline hero copy alike.
  const { eyebrow: rangeText, phrase: rangeLower } = describeDateScope(
    fromDay,
    toDay,
    now,
    earliestDate,
  );
  const ratePct = savingsRate === null ? null : Math.round(savingsRate * 100);

  // The signature redraws to the selected scope (#160): a multi-month window
  // plots its own months; a single-month scope (this-/last-month) would collapse
  // to one bar, so it falls back to a trailing 6-month run *ending at* that month
  // — still a trend, still anchored to the selection. `periodLabel` captions the
  // window actually drawn (which for a single month is that 6-month run, not the
  // month), so the chart never silently reads as some other span. The plan line
  // is the window-end month's total caps + goals — the plan in effect at the end
  // of what's shown, not always today's.
  const { start: trendStart, end: trendEnd } = trendWindow(ymStart, ymEnd);
  const trend = rangeTrend(transactions, categories, trendStart, trendEnd);
  const trendPeriodLabel = formatMonthSpan(trendStart, trendEnd);
  const plan = planTargetForMonth(categories, targets, trendEnd);

  // Overview, not ledger (story 17): Pulse surfaces only the exception rows for
  // the active range — over-cap expenses, savings behind / withdrawn / (closed
  // windows) not started, met goals — via the selector, capped with an overflow
  // count. The full per-category ledger lives on /categories. Pace-awareness
  // (#178): pass month-progress only when the range *is* the in-progress
  // current month, so a not-yet-funded goal reads as pending early rather than
  // as a missed exception; any wider/closed window keeps $0 as genuinely missed.
  const attention = selectAttention(
    inRange,
    aggregates,
    undefined,
    ymStart === thisMonth && ymEnd === thisMonth
      ? { pace: { monthProgress: monthProgress(now) } }
      : undefined,
  );

  // "Worth revisiting" (#186): the detector judges on its own fixed trailing
  // 6-complete-month window over the full category/transaction/target sets —
  // independent of the page's selected range — so it's fed the unfiltered data,
  // not the range-scoped `inRange`. Enrich the top three by dollar impact with
  // what the client card needs (the category, its target rows for "Adjust…",
  // its transaction count, and a 6-month sparkline series); the rest fold into a
  // "+N more" pointer.
  const suggestions = selectTargetSuggestions(
    categories,
    transactions,
    targets,
    dismissals,
    now,
  );
  const suggestionViews: TargetSuggestionView[] = suggestions
    .slice(0, 3)
    .flatMap((suggestion) => {
      const view = buildTargetSuggestionView(suggestion, {
        categories,
        transactions,
        targets,
        now,
      });
      return view ? [view] : [];
    });
  const hiddenSuggestions = suggestions.length - suggestionViews.length;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-28">
      {/* Thesis hero (#80 "Harvest+"): lead with the money and the momentum —
          the amount kept and the savings rate — instead of a bare page title
          and the templated 3-up KPI strip. Spent/Saved subtotals fold into the
          section headings below; the rate lives in the aside. */}
      <header className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
        <div className="max-w-2xl">
          {/* The page subject is the <h1>; the figure beneath is a decorated
              non-heading, so a screen reader hears what the page is about
              rather than a sentence with a bare amount (a11y baseline, as in
              NetWorthHero). */}
          <h1 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Pulse · {rangeText}
          </h1>
          {/* Pace-resilient lead (#178 stories 1/2): never open with a zero
              verdict. A month with contributions leads with what was kept/drawn;
              an untouched month leads with the income that's landed (or a neutral
              "getting started"), so the headline is useful on day 2 and day 28
              alike. `text-balance` keeps the display-face line from breaking
              awkwardly; the nbsp binds each figure to its verb so a number never
              orphans to a new line. */}
          <p className="mt-3 text-balance font-heading text-hero font-semibold tracking-tight">
            {savingsTotal > 0 ? (
              <>
                You kept{" "}
                <span className="text-signal-good-foreground tabular-nums">
                  {fmt(savingsTotal)}
                </span>{" "}
                {rangeLower}.
              </>
            ) : savingsTotal < 0 ? (
              <>
                You drew{" "}
                <span className="text-signal-bad-foreground tabular-nums">
                  {fmt(Math.abs(savingsTotal))}
                </span>{" "}
                from savings {rangeLower}.
              </>
            ) : incomeForRange > 0 ? (
              <>
                You&rsquo;ve brought in{" "}
                <span className="tabular-nums">{fmt(incomeForRange)}</span> {rangeLower}.
              </>
            ) : (
              <>Nothing tracked {rangeLower} yet.</>
            )}
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            {ratePct === null ? (
              <>Add an income source to see your savings rate.</>
            ) : savingsTotal !== 0 ? (
              <>
                That&rsquo;s {ratePct}% of the{" "}
                <span className="tabular-nums">{fmt(incomeForRange)}</span> you brought in
                {expenseTotal > 0 ? (
                  <>
                    , with{" "}
                    <span className="tabular-nums">{fmt(expenseTotal)}</span> spent.
                  </>
                ) : (
                  "."
                )}
              </>
            ) : expenseTotal > 0 ? (
              <>
                You&rsquo;ve spent{" "}
                <span className="tabular-nums">{fmt(expenseTotal)}</span> {rangeLower}.
              </>
            ) : (
              <>Nothing tracked yet {rangeLower}.</>
            )}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          {ratePct !== null && (
            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Savings rate
              </p>
              {/* Colour tracks the value (#178 story 9): neutral at 0, good
                  only when healthy, bad when net-negative — 0% is never green. */}
              <p
                className={cn(
                  "mt-1 font-heading text-display font-semibold tabular-nums",
                  savingsRateToneClass(savingsRate),
                )}
              >
                {ratePct}%
              </p>
            </div>
          )}
          <HeaderIncome
            incomeCategories={incomeCategories}
            targets={targets}
            currentMonth={thisMonth}
          />
        </div>
      </header>

      {/* Directly under the hero so it visibly governs the range-scoped content
          it sits above — the hero figures, the trend chart, and "Needs
          attention" (#178 story 12). The chart follows this selector too (#160
          follow-up): a multi-month scope plots its months, a single-month scope
          a trailing-6 run ending at that month. */}
      <div className="mb-8">
        {/* useSearchParams needs a Suspense boundary; a fixed-height placeholder
            holds the two-row control's space (~two chip rows + gap) so it doesn't
            shift the chart below on hydrate. */}
        <Suspense fallback={<div className="h-16" />}>
          <DateScopeSelector now={now} earliestDate={earliestDate} commit="navigate" />
        </Suspense>
      </div>

      <div className="mb-8">
        <GrowthColumns data={trend} plan={plan} periodLabel={trendPeriodLabel} />
      </div>

      <NeedsAttention result={attention} />

      <WorthRevisiting
        views={suggestionViews}
        hiddenCount={hiddenSuggestions}
        now={now}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { MonthControl } from "@/components/trends/MonthControl";
import { RangeControl } from "@/components/trends/RangeControl";
import { TrendsChartCard } from "@/components/trends/TrendsChartCard";
import { TrendsSection } from "@/components/trends/TrendsSection";
import { GrowthControls } from "@/components/trends/net-worth/GrowthControls";
import { GrowthSources } from "@/components/trends/net-worth/GrowthSources";
import { MonthlyNetWorthChange } from "@/components/trends/net-worth/MonthlyNetWorthChange";
import { NetWorthOverTime } from "@/components/trends/net-worth/NetWorthOverTime";
import { SameMonthControls } from "@/components/trends/net-worth/SameMonthControls";
import { SameMonthEachYear } from "@/components/trends/net-worth/SameMonthEachYear";
import { RollingSavedVsSpent } from "@/components/trends/saving/RollingSavedVsSpent";
import { SavingsRateByYear } from "@/components/trends/saving/SavingsRateByYear";
import { ExpensesPerYear } from "@/components/trends/spending/ExpensesPerYear";
import { CompareControl } from "@/components/trends/CompareControl";
import { MonthlyExpensesByYear } from "@/components/trends/spending/MonthlyExpensesByYear";
import { SpendingPace } from "@/components/trends/spending/SpendingPace";
import { currentMonthKey } from "@/lib/budget";
import { monthlyNetWorthSeries } from "@/lib/net-worth/series";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import { listCategoryTargets } from "@/lib/repositories/category-targets";
import { listSnapshots } from "@/lib/repositories/snapshots";
import { listAllTransactions } from "@/lib/repositories/transactions";
import {
  CHANGE_DEFAULT_RANGE,
  NET_WORTH_DEFAULT_RANGE,
  ROLLING_DEFAULT_RANGE,
  TRENDS_PARAMS,
  TRENDS_SECTIONS,
  chartAvailability,
  growthRangeOptions,
  compareChoices,
  growthSources,
  monthOfYm,
  monthlyFlows,
  monthlyNetWorthChange,
  rangeMonths,
  rangeOptions,
  rollingFlows,
  savingsRateByYear,
  trendsCoverage,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";
import type { TrendsCoverage, YearSavingsRate } from "@/types/trends";

export const metadata: Metadata = {
  title: "Trends",
};

const CONTAINER =
  "mx-auto w-full max-w-5xl px-6 py-10 pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-28";

/**
 * Trends (#216): the long-run charts that replace the household's net-worth
 * Sheet, computed on read from data already in the app (no import, no writes).
 * Read-only for every role, so there is nothing to gate for viewers (story 5).
 *
 * The shell (chunk 7) lays out the three sections, every chart's card with
 * its title, one-liner and controls, and empty/limited states from recorded
 * coverage. Charts: C1 and C2 (chunk 8), C3 (9), C4/C5 (11), C6–C8 (12),
 * C9/C10 (13).
 */
export default async function TrendsPage() {
  const [accounts, snapshots, transactions, categories, targets] = await Promise.all([
    listAccounts(),
    listSnapshots(),
    listAllTransactions(),
    listCategories(),
    listCategoryTargets(),
  ]);

  // The same monthly series the Net worth page's trajectory draws (story 8),
  // and the same spent/saved bucketing Pulse uses.
  const series = monthlyNetWorthSeries(accounts, snapshots);
  // The month in progress: its month (and year, on year charts) draws and
  // reads "so far" (#236 chunk 7). Worked out once here, not in each chart.
  const currentYm = currentMonthKey();
  const flows = monthlyFlows(transactions, categories, currentYm);
  const coverage = trendsCoverage(series, flows);
  // Saved ÷ gross income per year, with the same income math as Pulse (story 24).
  const rates = savingsRateByYear(
    flows,
    categories.filter((c) => c.kind === "income"),
    targets,
    transactions,
  );

  return (
    <div className={CONTAINER}>
      <header className="mb-8">
        <h1 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Trends
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          The long view of your net worth, spending and saving, from everything recorded so far.
        </p>
      </header>

      {TRENDS_SECTIONS.map((section) => (
        <TrendsSection key={section.key} title={section.title}>
          {section.charts.map((chart) => (
            <TrendsChartCard
              key={chart.id}
              title={chart.title}
              description={chart.description}
              availability={chartAvailability(coverage, chart.requirement)}
              controls={controlsFor(chart.id, chart.title, coverage, series, flows)}
              footnote={chart.footnote}
            >
              {chartFor(chart.id, series, flows, rates, currentYm, coverage)}
            </TrendsChartCard>
          ))}
        </TrendsSection>
      ))}
    </div>
  );
}

/** The chart drawn in a card, by tracker id. */
function chartFor(
  id: string,
  series: NetWorthPoint[],
  flows: MonthlyTrendPoint[],
  rates: YearSavingsRate[],
  currentYm: string,
  coverage: TrendsCoverage,
): ReactNode {
  switch (id) {
    case "C1":
      // Reads its range from the URL, so it needs a Suspense boundary.
      return (
        <Suspense fallback={null}>
          <NetWorthOverTime series={series} currentYm={currentYm} />
        </Suspense>
      );
    case "C2":
      // Reads its range from the URL.
      return (
        <Suspense fallback={null}>
          <MonthlyNetWorthChange series={series} currentYm={currentYm} />
        </Suspense>
      );
    case "C3":
      // Reads its month and years-back from the URL, so it needs a Suspense boundary.
      return (
        <Suspense fallback={null}>
          <SameMonthEachYear series={series} currentYm={currentYm} />
        </Suspense>
      );
    case "C4-C5":
      // Reads its period and range from the URL, so it needs a Suspense boundary too.
      return (
        <Suspense fallback={null}>
          <GrowthSources series={series} flows={flows} currentYm={currentYm} />
        </Suspense>
      );
    case "C6":
      // Reads its "Compare Jan through" month from the URL. Its default is the
      // last month with spending recorded, the same one the control defaults to.
      return (
        <Suspense fallback={null}>
          <ExpensesPerYear flows={flows} lastYm={coverage.flows?.lastYm} currentYm={currentYm} />
        </Suspense>
      );
    case "C7":
      // Both read the shared Compare with choice from the URL (#236 chunk 12).
      return (
        <Suspense fallback={null}>
          <SpendingPace flows={flows} currentYm={currentYm} />
        </Suspense>
      );
    case "C8":
      return (
        <Suspense fallback={null}>
          <MonthlyExpensesByYear flows={flows} currentYm={currentYm} />
        </Suspense>
      );
    case "C9":
      // Reads its range from the URL.
      return (
        <Suspense fallback={null}>
          <RollingSavedVsSpent flows={flows} currentYm={currentYm} />
        </Suspense>
      );
    case "C10":
      return <SavingsRateByYear rows={rates} currentYm={currentYm} />;
    default:
      return null;
  }
}

/**
 * Each chart's own controls (per-chart, not a page-wide scope), defaulting to
 * the newest month with data (story 7). They read the URL, so they sit in a
 * Suspense boundary.
 */
function controlsFor(
  id: string,
  title: string,
  coverage: TrendsCoverage,
  series: NetWorthPoint[],
  monthly: MonthlyTrendPoint[],
): ReactNode {
  const { netWorth, flows } = coverage;
  let controls: ReactNode = null;
  if (id === "C1" && netWorth) {
    controls = (
      <RangeControl
        chart={title}
        param={TRENDS_PARAMS.netWorthRange}
        options={rangeOptions(series)}
        defaultRange={NET_WORTH_DEFAULT_RANGE}
      />
    );
  } else if (id === "C9" && flows) {
    controls = (
      <RangeControl
        chart={title}
        param={TRENDS_PARAMS.rollingRange}
        options={rangeOptions(rollingFlows(monthly))}
        defaultRange={ROLLING_DEFAULT_RANGE}
      />
    );
  } else if (id === "C2" && netWorth) {
    controls = (
      <RangeControl
        chart={title}
        param={TRENDS_PARAMS.changeRange}
        options={rangeOptions(monthlyNetWorthChange(series), rangeMonths)}
        defaultRange={CHANGE_DEFAULT_RANGE}
      />
    );
  } else if (id === "C3" && netWorth) {
    controls = <SameMonthControls series={series} />;
  } else if (id === "C4-C5") {
    controls = (
      <GrowthControls
        chart={title}
        options={{
          monthly: growthRangeOptions(growthSources(series, monthly, "monthly"), "monthly"),
          rolling12: growthRangeOptions(growthSources(series, monthly, "rolling12"), "rolling12"),
        }}
      />
    );
  } else if (id === "C6" && flows) {
    controls = (
      <MonthControl
        param={TRENDS_PARAMS.through}
        label="Compare Jan through"
        defaultMonth={monthOfYm(flows.lastYm)}
      />
    );
  } else if ((id === "C7" || id === "C8") && flows) {
    // One Compare with param drives both spending charts, so each card's
    // control changes both (#236 chunk 12).
    const { choosable, rangeYears } = compareChoices(monthly);
    controls = <CompareControl chart={title} choosable={choosable} rangeYears={rangeYears} />;
  }
  return controls && <Suspense fallback={null}>{controls}</Suspense>;
}

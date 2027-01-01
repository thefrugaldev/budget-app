import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";

import { MonthControl } from "@/components/trends/MonthControl";
import { RangeControl } from "@/components/trends/RangeControl";
import { NetWorthBasisControl } from "@/components/net-worth/NetWorthBasisControl";
import { NetWorthBasisProvider } from "@/components/net-worth/NetWorthBasisProvider";
import { TrendsChartCard } from "@/components/trends/TrendsChartCard";
import { TrendsSection } from "@/components/trends/TrendsSection";
import { TrendsNetWorthChart } from "@/components/trends/net-worth/TrendsNetWorthChart";
import { TrendsNetWorthControls } from "@/components/trends/net-worth/TrendsNetWorthControls";
import { RollingSavedVsSpent } from "@/components/trends/saving/RollingSavedVsSpent";
import { SavingsRateByYear } from "@/components/trends/saving/SavingsRateByYear";
import { ExpensesPerYear } from "@/components/trends/spending/ExpensesPerYear";
import { CompareControl } from "@/components/trends/CompareControl";
import { MonthlyExpensesByYear } from "@/components/trends/spending/MonthlyExpensesByYear";
import { SpendingPace } from "@/components/trends/spending/SpendingPace";
import { currentMonthKey } from "@/lib/budget";
import { netWorthBasisSeries } from "@/lib/net-worth/basis";
import { NET_WORTH_BASIS_COOKIE, parseNetWorthBasis } from "@/lib/net-worth/basis-preference";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import { listCategoryTargets } from "@/lib/repositories/category-targets";
import { listSnapshots } from "@/lib/repositories/snapshots";
import { listAllTransactions } from "@/lib/repositories/transactions";
import {
  ROLLING_DEFAULT_RANGE,
  TRENDS_PARAMS,
  TRENDS_SECTIONS,
  chartAvailability,
  compareChoices,
  monthOfYm,
  monthlyFlows,
  rangeOptions,
  rollingFlows,
  savingsRateByYear,
  trendsCoverage,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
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
 * C9/C10 (13). The Net worth section's Liquid / Including home toggle
 * drives C1–C5 (#257).
 */
export default async function TrendsPage() {
  const [accounts, snapshots, transactions, categories, targets] = await Promise.all([
    listAccounts(),
    listSnapshots(),
    listAllTransactions(),
    listCategories(),
    listCategoryTargets(),
  ]);

  // Both net worth histories, Liquid and Including home (#257); the section's
  // toggle picks one on the client, starting from the remembered basis so the
  // first paint is already right. Spent/saved use the same bucketing as Pulse.
  const netWorth = netWorthBasisSeries(accounts, snapshots);
  const initialBasis = parseNetWorthBasis((await cookies()).get(NET_WORTH_BASIS_COOKIE)?.value);
  // The month in progress: its month (and year, on year charts) draws and
  // reads "so far" (#236 chunk 7). Worked out once here, not in each chart.
  const currentYm = currentMonthKey();
  const flows = monthlyFlows(transactions, categories, currentYm);
  // Liquid spans every recorded month, so it sets the net worth coverage.
  const coverage = trendsCoverage(netWorth.liquid, flows);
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

      <NetWorthBasisProvider series={netWorth} initialBasis={initialBasis}>
        {TRENDS_SECTIONS.map((section) => (
          <TrendsSection
            key={section.key}
            title={section.title}
            controls={section.key === "net-worth" && coverage.netWorth ? sectionBasisControl(netWorth.homeFromYm) : null}
          >
            {section.charts.map((chart) => (
              <TrendsChartCard
                key={chart.id}
                title={chart.title}
                description={chart.description}
                availability={chartAvailability(coverage, chart.requirement)}
                controls={controlsFor(chart.id, chart.title, coverage, flows)}
                footnote={chart.footnote}
              >
                {chartFor(chart.id, flows, rates, currentYm, coverage)}
              </TrendsChartCard>
            ))}
          </TrendsSection>
        ))}
      </NetWorthBasisProvider>
    </div>
  );
}

/** The chart drawn in a card, by tracker id. */
function chartFor(
  id: string,
  flows: MonthlyTrendPoint[],
  rates: YearSavingsRate[],
  currentYm: string,
  coverage: TrendsCoverage,
): ReactNode {
  switch (id) {
    case "C1":
    case "C2":
    case "C3":
    case "C4-C5":
      // Drawn from the basis the section's toggle selects. C1–C3 read their
      // range or month from the URL, C4–C5 its period too, so Suspense.
      return (
        <Suspense fallback={null}>
          <TrendsNetWorthChart id={id} flows={flows} currentYm={currentYm} />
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
  monthly: MonthlyTrendPoint[],
): ReactNode {
  const { netWorth, flows } = coverage;
  let controls: ReactNode = null;
  if (((id === "C1" || id === "C2" || id === "C3") && netWorth) || id === "C4-C5") {
    // Worked out on the client from the basis the section's toggle selects (#257).
    controls = <TrendsNetWorthControls id={id} chart={title} flows={monthly} />;
  } else if (id === "C9" && flows) {
    controls = (
      <RangeControl
        chart={title}
        param={TRENDS_PARAMS.rollingRange}
        options={rangeOptions(rollingFlows(monthly))}
        defaultRange={ROLLING_DEFAULT_RANGE}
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

/**
 * The Net worth section's Liquid / Including home toggle (#257). Shown only
 * when a home or a debt has been recorded; otherwise both bases draw the same
 * history and there is nothing to choose.
 */
function sectionBasisControl(homeFromYm: string | null): ReactNode {
  return homeFromYm === null ? null : <NetWorthBasisControl />;
}

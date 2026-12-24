import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { ChartPlaceholder } from "@/components/trends/ChartPlaceholder";
import { MonthControl } from "@/components/trends/MonthControl";
import { PeriodControl } from "@/components/trends/PeriodControl";
import { TrendsChartCard } from "@/components/trends/TrendsChartCard";
import { TrendsSection } from "@/components/trends/TrendsSection";
import { LiabilitiesControl } from "@/components/trends/net-worth/LiabilitiesControl";
import { MonthlyNetWorthChange } from "@/components/trends/net-worth/MonthlyNetWorthChange";
import { NetWorthOverTime } from "@/components/trends/net-worth/NetWorthOverTime";
import { SameMonthControls } from "@/components/trends/net-worth/SameMonthControls";
import { SameMonthEachYear } from "@/components/trends/net-worth/SameMonthEachYear";
import { TrendsNetWorthProvider } from "@/components/trends/net-worth/TrendsNetWorthProvider";
import { currentMonthKey } from "@/lib/budget";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import { listSnapshots } from "@/lib/repositories/snapshots";
import { listAllTransactions } from "@/lib/repositories/transactions";
import {
  TRENDS_PARAMS,
  TRENDS_SECTIONS,
  chartAvailability,
  monthOfYm,
  monthlyFlows,
  trendsCoverage,
  trendsNetWorthSeries,
} from "@/lib/trends";
import type { TrendsCoverage } from "@/types/trends";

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
 * coverage. Charts replace the placeholders chunk by chunk: C1 and C2 landed
 * in chunk 8, C3 in chunk 9; chunk 10 added the liabilities switch.
 */
export default async function TrendsPage() {
  const [accounts, snapshots, transactions, categories] = await Promise.all([
    listAccounts(),
    listSnapshots(),
    listAllTransactions(),
    listCategories(),
  ]);

  // The Net worth page's monthly series, assets only and with liabilities
  // (stories 8, 31; the switch picks one on the client), and the same
  // spent/saved bucketing Pulse uses. Both series span the same months.
  const netWorth = trendsNetWorthSeries(accounts, snapshots);
  const flows = monthlyFlows(transactions, categories, currentMonthKey());
  const coverage = trendsCoverage(netWorth.exclude, flows);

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

      <TrendsNetWorthProvider series={netWorth}>
        {TRENDS_SECTIONS.map((section) => (
          <TrendsSection
            key={section.key}
            title={section.title}
            controls={sectionControlsFor(section.key, netWorth.liabilitiesFromYm)}
          >
            {section.charts.map((chart) => (
              <TrendsChartCard
                key={chart.id}
                title={chart.title}
                description={chart.description}
                availability={chartAvailability(coverage, chart.requirement)}
                controls={controlsFor(chart.id, coverage)}
              >
                {chartFor(chart.id)}
              </TrendsChartCard>
            ))}
          </TrendsSection>
        ))}
      </TrendsNetWorthProvider>
    </div>
  );
}

/** The chart drawn in a card; charts not shipped yet keep the placeholder. */
function chartFor(id: string): ReactNode {
  switch (id) {
    case "C1":
      return <NetWorthOverTime />;
    case "C2":
      return <MonthlyNetWorthChange />;
    case "C3":
      // Reads its month and years-back from the URL, so it needs a Suspense boundary.
      return (
        <Suspense fallback={null}>
          <SameMonthEachYear />
        </Suspense>
      );
    default:
      return <ChartPlaceholder />;
  }
}

/**
 * Section-wide controls: the Net worth section's liabilities switch (story 31),
 * shown only when liabilities have been recorded (otherwise both series match).
 */
function sectionControlsFor(key: string, liabilitiesFromYm: string | null): ReactNode {
  if (key !== "net-worth" || liabilitiesFromYm === null) return null;
  return (
    <Suspense fallback={null}>
      <LiabilitiesControl liabilitiesFromYm={liabilitiesFromYm} />
    </Suspense>
  );
}

/**
 * Each chart's own controls (per-chart, not a page-wide scope), defaulting to
 * the newest month with data (story 7). They read the URL, so they sit in a
 * Suspense boundary.
 */
function controlsFor(id: string, coverage: TrendsCoverage): ReactNode {
  const { netWorth, flows } = coverage;
  let controls: ReactNode = null;
  if (id === "C3" && netWorth) {
    controls = <SameMonthControls />;
  } else if (id === "C4-C5") {
    controls = <PeriodControl />;
  } else if (id === "C6" && flows) {
    controls = (
      <MonthControl
        param={TRENDS_PARAMS.through}
        label="Compare Jan through"
        defaultMonth={monthOfYm(flows.lastYm)}
      />
    );
  }
  return controls && <Suspense fallback={null}>{controls}</Suspense>;
}

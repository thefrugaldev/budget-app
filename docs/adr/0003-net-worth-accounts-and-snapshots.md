# Net worth accounts: manual entities, valuation snapshots, automatic nest egg

## Status

Accepted (2026-07-03)

## Context

Phase 3 adds a Net Worth page and a FIRE page. ADR 0001 already reserved the shape: accounts are a **distinct entity set** from the budget's categories, and savings categories never reconcile against account balances. What remained open was how account values get into the system, what "net worth over time" means when investment prices move daily, and which accounts feed the FIRE math.

## Decision

1. **Accounts are manually maintained.** An `Account` has a `class` (`asset | liability`) and, for assets, a `kind` (`cash | investment | property`). Investment accounts contain **Holdings** (`{ticker, quantity}`); cash, property, and liability accounts carry a manual balance. No bank linking, no aggregator.

2. **Investment value is quantities × live market prices.** Prices come from a `PriceProvider` interface with a Mongo-backed quote cache and a per-holding manual price override. The provider is a swap, not a commitment — and it was swapped: the first implementation (Finnhub free tier, `FINNHUB_API_KEY`) returns `c: 0` for mutual funds, which a real portfolio is full of (401k / index / target-date funds), so the current provider is **Tiingo's end-of-day daily endpoint** (`TIINGO_API_KEY`), which prices stocks, ETFs, **and** mutual-fund NAVs from one API (#143). EOD is the right granularity — funds price once a day at NAV, and the app is monthly-cadence with a 12h cache, so nothing downstream (`resolveQuotes`, the cache, `accountValue`, the override, the UI) changed. Tiingo also backs the add-holding ticker `/search` autocomplete (#144): the original plan kept search on Finnhub to spare Tiingo's quota, but Finnhub's free `/search` returns **nothing** for mutual funds (verified against `VTSAX`/`VTIAX`/`FXAIX`), so it couldn't find most of a real portfolio's holdings — Tiingo's `utilities/search` matches what the quote path can price, so Finnhub was **removed entirely** and Tiingo is the sole market-data provider. Search is debounced + min-length + session-cached, a trickle against the 50 req/hour free tier. The manual override remains the guaranteed fallback for anything even Tiingo can't quote.

3. **History is deliberate valuation snapshots, not reconstruction.** Editing an account updates its live value only — *editing is not recording*. A deliberate **record** (the monthly check-in) writes a dated `Snapshot` per open account (computed value + the holdings/prices or balance behind it). Snapshots are **day-grain**: one per account per day, so re-recording the same day *replaces* it while distinct days accrue as retained history (chosen over a destructive one-per-month replace so a future finer-grained view stays possible; #109 chunk 8). The trajectory derives a month's net worth as the signed sum of each account's latest snapshot on or before month-end (carry-forward). We do **not** reconstruct past values from historical price data. The live headline (current quantities × current prices) is separate from recorded history.

4. **The FIRE nest egg is automatic: cash + investment assets.** Property and liabilities are excluded with no per-account setting. A house is not withdrawable, and debt payments already appear in monthly expenses — counting a mortgage against the nest egg would double-count it.

5. **Budget and Net Worth meet only in FIRE math.** FIRE reads trailing-12-month expense/savings averages from the budget side and the nest egg from the accounts side. Accounts never link to categories.

## Consequences

- Net-worth history is user-recorded and retained (day-grain: a same-day re-record replaces, distinct days accrue): it survives a price-provider swap, never retroactively changes from market data, and needs no time-series API. The cost: the chart has points only where the user recorded (monthly cadence in practice), and market drift between records is invisible in history.
- Adding a "House" account is safe — the `property` kind keeps it in net worth and out of the FIRE date automatically.
- All FIRE math runs in today's dollars (real growth rate = nominal return − inflation), so the FIRE number stays sanity-checkable against current spending.
- The quote cache is app-global (a price is not user data); accounts, snapshots, and FIRE assumptions are user data — relevant when auth lands.

## Considered alternatives

- **Bank/brokerage sync (Plaid etc.).** Rejected — cost, a heavy dependency, and an effective auth prerequisite, for a single-user app updated monthly by hand.
- **Ledger accounts (opening balance + transactions).** Rejected — duplicates the transaction model and cannot represent market appreciation without fabricated "growth" transactions.
- **Reconstructing history from historical prices** (store quantity changes, revalue any month at that month's closes). Rejected — needs time-series API access, and past chart values would change when the provider revises data; "what I recorded" is the honest series for a manual-entry app.
- **Per-account "counts toward FIRE" flag.** Rejected — the `kind` taxonomy answers it with zero configuration; a flag reintroduces per-account bookkeeping and default-drift.
- **Full net worth as the nest egg.** Rejected — treats home equity as withdrawable and double-counts the mortgage (subtracts from the nest egg while its payment also sits in expenses).

## Addendum (2026-12-24): imported net-worth totals (#216)

**Context.** The Trends page compares net worth across years, but recorded history starts at the first check-in. Before that, the only snapshots are the archive's imported DebtsEquity liability balances (ADR 0005 §7), so the pre-check-in series is liabilities only. The household's monthly net-worth export (in the private archive) has a whole-household total for every month back to before the budget archive begins, but only as one number per month, not per account.

**Decision.** Add **net-worth totals**: imported, household-scoped, one per month (`ym`, signed `net`, `importRef`). They are never per-account snapshots. `monthlyNetWorthSeries` merges them under one boundary, the **first check-in month** (the month of the earliest snapshot without an `importRef`):

- **Before the first check-in,** an imported total wins over the snapshot sum. A gap between totals carries the previous total forward, and a month before any total falls back to the snapshot sum.
- **From the first check-in on,** recorded snapshots always win and totals are ignored.
- **With no check-ins at all,** totals apply wherever they exist.

The boundary is deliberately not "the earliest snapshot of any kind". Imported liability snapshots reach back to 2020 and would otherwise outrank every total.

**Unchanged.** The ADR's core holds: history is recorded values, never reconstructed from market prices. A total is a value the household recorded at the time (in the export), not a reconstruction. Totals are excluded from the nest egg and FIRE history (decision 4), because a single total mixes property and liabilities. Only the archive importer writes them; they follow the Imported semantics (provenance, re-runnable, spared by the danger-zone reset unless opted in).

**Rejected alternative.** A synthetic "Historical" account carrying one snapshot per month. It would appear in the accounts list and check-in, distort the nest egg unless special-cased, and blur the account taxonomy this ADR depends on.

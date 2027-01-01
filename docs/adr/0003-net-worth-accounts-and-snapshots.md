# Net worth accounts: manual entities, valuation snapshots, automatic nest egg

## Status

Accepted (2026-07-03). Decision 6 added 2027-01-01 (#257).

## Context

Phase 3 adds a Net Worth page and a FIRE page. ADR 0001 already reserved the shape: accounts are a **distinct entity set** from the budget's categories, and savings categories never reconcile against account balances. What remained open was how account values get into the system, what "net worth over time" means when investment prices move daily, and which accounts feed the FIRE math.

## Decision

1. **Accounts are manually maintained.** An `Account` has a `class` (`asset | liability`) and, for assets, a `kind` (`cash | investment | property`). Investment accounts contain **Holdings** (`{ticker, quantity}`); cash, property, and liability accounts carry a manual balance. No bank linking, no aggregator.

2. **Investment value is quantities × live market prices.** Prices come from a `PriceProvider` interface with a Mongo-backed quote cache and a per-holding manual price override. The provider is a swap, not a commitment — and it was swapped: the first implementation (Finnhub free tier, `FINNHUB_API_KEY`) returns `c: 0` for mutual funds, which a real portfolio is full of (401k / index / target-date funds), so the current provider is **Tiingo's end-of-day daily endpoint** (`TIINGO_API_KEY`), which prices stocks, ETFs, **and** mutual-fund NAVs from one API (#143). EOD is the right granularity — funds price once a day at NAV, and the app is monthly-cadence with a 12h cache, so nothing downstream (`resolveQuotes`, the cache, `accountValue`, the override, the UI) changed. Tiingo also backs the add-holding ticker `/search` autocomplete (#144): the original plan kept search on Finnhub to spare Tiingo's quota, but Finnhub's free `/search` returns **nothing** for mutual funds (verified against `VTSAX`/`VTIAX`/`FXAIX`), so it couldn't find most of a real portfolio's holdings — Tiingo's `utilities/search` matches what the quote path can price, so Finnhub was **removed entirely** and Tiingo is the sole market-data provider. Search is debounced + min-length + session-cached, a trickle against the 50 req/hour free tier. The manual override remains the guaranteed fallback for anything even Tiingo can't quote.

3. **History is deliberate valuation snapshots, not reconstruction.** Editing an account updates its live value only — *editing is not recording*. A deliberate **record** (the monthly check-in) writes a dated `Snapshot` per open account (computed value + the holdings/prices or balance behind it). Snapshots are **day-grain**: one per account per day, so re-recording the same day *replaces* it while distinct days accrue as retained history (chosen over a destructive one-per-month replace so a future finer-grained view stays possible; #109 chunk 8). The trajectory derives a month's net worth as the signed sum of each account's latest snapshot on or before month-end (carry-forward). We do **not** reconstruct past values from historical price data. The live headline (current quantities × current prices) is separate from recorded history.

4. **The FIRE nest egg is automatic: cash + investment assets.** Property and liabilities are excluded with no per-account setting. A house is not withdrawable, and debt payments already appear in monthly expenses — counting a mortgage against the nest egg would double-count it.

5. **Budget and Net Worth meet only in FIRE math.** FIRE reads trailing-12-month expense/savings averages from the budget side and the nest egg from the accounts side. Accounts never link to categories.

6. **Net worth has a basis, and Liquid is the default (#257).** A **net worth basis** says which accounts a net worth figure counts, live and in history:
   - **Liquid** (the default): cash and investment assets only. It equals the nest egg by definition. Home equity can't be spent without selling, so the household doesn't track it as net worth.
   - **Including home**: every asset, property included, minus every liability. This is the standard definition, available through a Liquid / Including home toggle on Trends and the Net worth page.
   - **The home and the debts it secures are counted together or not at all.** Liabilities are left out of Liquid because the mortgage is secured by the home and paid off from its sale. Counting the debt without the asset shows every purchase, sale and refinance as a loss.
   - **Including home starts at the first property or liability snapshot** (Jan 2020 in prod). Before that there is only the assets-only history, and starting earlier would show the records beginning as a jump. The start is derived from the data, not hard-coded.
   - The choice is a reading preference in a cookie, shared across pages and available to every role, viewers included. FIRE is unaffected: it always uses the nest egg.

## Consequences

- Net-worth history is user-recorded and retained (day-grain: a same-day re-record replaces, distinct days accrue): it survives a price-provider swap, never retroactively changes from market data, and needs no time-series API. The cost: the chart has points only where the user recorded (monthly cadence in practice), and market drift between records is invisible in history.
- Adding a "House" account is safe — the `property` kind keeps it in net worth and out of the FIRE date automatically.
- A Property account's value is a manual balance. A past home's history is written once from its closing figures (#257 chunk 2); the current home is held at its purchase price until the owner edits it.
- "Where growth came from" (change − saved) under Liquid shows home-related cash leaving the liquid accounts, such as a down payment, a recast or a refinance, as negative "Market and other growth". This is accepted; the Including home view nets those moves out.
- All FIRE math runs in today's dollars (real growth rate = nominal return − inflation), so the FIRE number stays sanity-checkable against current spending.
- The quote cache is app-global (a price is not user data); accounts, snapshots, and FIRE assumptions are user data — relevant when auth lands.

## Considered alternatives

- **Bank/brokerage sync (Plaid etc.).** Rejected — cost, a heavy dependency, and an effective auth prerequisite, for a single-user app updated monthly by hand.
- **Ledger accounts (opening balance + transactions).** Rejected — duplicates the transaction model and cannot represent market appreciation without fabricated "growth" transactions.
- **Reconstructing history from historical prices** (store quantity changes, revalue any month at that month's closes). Rejected — needs time-series API access, and past chart values would change when the provider revises data; "what I recorded" is the honest series for a manual-entry app.
- **Per-account "counts toward FIRE" flag.** Rejected — the `kind` taxonomy answers it with zero configuration; a flag reintroduces per-account bookkeeping and default-drift.
- **A liabilities-only switch (#228, then always-include in #229).** Superseded by decision 6. Leaving liabilities out while property stayed in, or counting the mortgage without the home, both showed moves as false jumps or drops, and the history the switch ran on was inflated by the loan balances (corrected in #257 chunk 1).
- **Including home as the default.** Rejected by the owner: home equity isn't money they can use without selling, so it isn't the figure they track.
- **Full net worth as the nest egg.** Rejected — treats home equity as withdrawable and double-counts the mortgage (subtracts from the nest egg while its payment also sits in expenses).

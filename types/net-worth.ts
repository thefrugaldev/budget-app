// Net Worth domain types (#109, ADR 0003). Accounts are a distinct entity set
// from the budget's Categories and never reconcile against them — the two halves
// of the app meet only in FIRE math. These are the *domain* shapes the pure
// net-worth math works on; chunk 2 adds the Mongo document/repository layer that
// maps onto them.

/** Assets add to net worth; liabilities subtract. */
export type AccountClass = "asset" | "liability";

/**
 * The kind of an asset account. `cash` and `property` carry a manual balance;
 * `investment` is valued as holdings × market price. Only meaningful for assets
 * — liabilities are always manual-balance and carry no kind.
 */
export type AssetKind = "cash" | "investment" | "property";

/** A position inside an investment account: a ticker and a share quantity. */
export type Holding = {
  ticker: string;
  quantity: number;
  /**
   * Manual price override in dollars (#109 chunk 3, story 12). When set it wins
   * over the market feed — so a ticker the feed can't quote (or quotes wrongly)
   * never blocks valuation. Absent means "use the feed price".
   */
  priceOverride?: number;
};

/**
 * A manually-maintained financial account. Investment accounts hold `holdings`
 * (valued at market price); cash, property, and liability accounts carry a
 * manual `balance`. A closed account (`closedAt` set) leaves the live headline,
 * nest egg, and check-in but keeps its recorded history (ADR 0003 lifecycle:
 * lifecycle as data, not deletion).
 */
export type Account = {
  id: string;
  name: string;
  class: AccountClass;
  /** Asset accounts only; undefined for liabilities. */
  kind?: AssetKind;
  /** Manual balance for cash / property / liability accounts. */
  balance?: number;
  /** Positions for an investment account. */
  holdings?: Holding[];
  /**
   * The institution that holds the account (bank, brokerage, or lender), e.g.
   * "Vanguard". Optional on every account — assets and liabilities alike — and
   * absent until the owner sets one; used to group accounts on the Net Worth
   * page. Free text (autocompleted over prior values); no structured registry.
   */
  institution?: string;
  /** ISO date the account was closed, if it has been; undefined while open. */
  closedAt?: string;
};

/**
 * A dated record of an account's value at the moment the user recorded it —
 * the source of truth for net-worth history (never reconstructed from
 * historical prices). `value` is the account's own **magnitude**; the owning
 * account's `class` supplies the sign in aggregation. The holdings/prices or
 * balance behind the value are persisted at the document layer (chunk 2); the
 * pure history math needs only `accountId`, `date`, and `value`.
 */
export type Snapshot = {
  accountId: string;
  date: string; // ISO "YYYY-MM-DD"
  value: number;
};

/**
 * What a snapshot's value was made of at record time (#109 chunk 5, story 8):
 * the manual `balance` for a cash/property/liability account, or the resolved
 * `holdings` (each with the exact `price` used) for an investment account.
 * Recorded because history is never reconstructed from historical prices — the
 * composition can't be recovered later, so we persist it now (ADR 0003). It's a
 * persisted audit detail, not history math: `buildCheckInSnapshots` produces it
 * and the document layer stores it, but the trajectory series reads only
 * `value`. `Σ quantity × price === value` for the holdings form, by construction.
 */
export type SnapshotComposition =
  | { balance: number }
  | { holdings: { ticker: string; quantity: number; price: number }[] };

/**
 * Resolves a ticker to its current price (in dollars), or `undefined` when no
 * price is available. The valuation math stays pure and network-free by taking
 * this lookup as a parameter; chunk 3's price layer (feed + cache + manual
 * override) supplies the concrete resolver.
 */
export type PriceLookup = (ticker: string) => number | undefined;

/**
 * Whether the live prices behind the headline can be trusted (#109 chunk 6,
 * story 19) — derived by `pricingStatus` from the resolved prices + their cache
 * timestamps, consumed by the page and its staleness banner. Only feed-priced
 * tickers matter; a manual override is never stale.
 */
export type PricingStatus = {
  /**
   * The oldest `asOf` among the priced needed tickers (ISO datetime), or `null`
   * when nothing needs a live quote — the honest "prices are at least this
   * fresh" stamp for the page.
   */
  pricedAt: string | null;
  /**
   * A needed ticker's shown price is older than the TTL — the feed couldn't
   * refresh it and we're displaying a cached value.
   */
  stale: boolean;
  /**
   * Needed tickers with no price at all (feed failed and never cached). Their
   * holdings contribute 0, so any account holding one is understated.
   */
  unpriced: string[];
};

/**
 * A set of accounts held at one institution, for the grouped Net Worth view
 * (#195). `institution` is `null` for the canonical "No institution" bucket
 * (accounts with the field unset); the UI supplies that bucket's visible label.
 * `subtotal` is the Σ of member magnitudes (`accountValue`), so when the helper
 * is applied to a single section's accounts the subtotals sum to that section's
 * total — grouping is presentational, the net-worth math unchanged.
 */
export type InstitutionGroup = {
  institution: string | null;
  accounts: Account[];
  subtotal: number;
};

/**
 * The derived, presentational shape one account renders from, shared by the
 * card (`AccountCard`) and the dense list row (`AccountRow`) so both draw from
 * the same upstream figures — one data path, no parallel derivation (#203).
 * `value` is a non-negative magnitude; the class supplies the sign.
 */
export type AccountItemView = {
  account: Account;
  /** Current value as a non-negative magnitude (class supplies the sign). */
  value: number;
  /** ISO date of the most recent snapshot; absent if never recorded. */
  lastUpdated?: string;
  /** Holdings with no usable price — surfaced as an incomplete-value hint. */
  unpricedCount?: number;
  /** Left out of the net worth basis in view (#257): labelled "Not counted". */
  notCounted?: boolean;
};

/**
 * One Net Worth section (Assets / Liabilities) with its institution groups —
 * the serializable shape the server page builds and hands to the client view so
 * it can switch card/list layout without a second data path (#203).
 */
export type NetWorthSection = {
  key: string;
  label: string;
  isLiability: boolean;
  total: number;
  groups: InstitutionGroup[];
};

/** One month of recorded net-worth history, for the trajectory chart. */
export type NetWorthPoint = {
  ym: string; // "YYYY-MM"
  net: number;
};

/**
 * Which accounts a net worth figure counts (#257, ADR 0003). **Liquid**, the
 * default, counts cash and investment assets only: the same accounts as the
 * nest egg. **Including home** counts every asset, property included, minus
 * every liability. The home and the debts it secures are counted together or
 * not at all, so buying, selling or refinancing never reads as a loss.
 */
export type NetWorthBasis = "liquid" | "including-home";

/**
 * Both recorded histories, built together on the server so a client can
 * switch between them without a round trip (#257).
 */
export type NetWorthBasisSeries = {
  liquid: NetWorthPoint[];
  /**
   * Starts at {@link homeFromYm}: before the first property or liability
   * snapshot there is nothing to add or subtract, and starting earlier would
   * show the records beginning as a jump.
   */
  includingHome: NetWorthPoint[];
  /** "YYYY-MM" of the first property or liability snapshot; null when there are none. */
  homeFromYm: string | null;
};

/**
 * What a surface under a net worth basis toggle reads (#257): the chosen basis,
 * a way to change it, and the history it draws.
 */
export type NetWorthBasisView = {
  basis: NetWorthBasis;
  setBasis: (next: NetWorthBasis) => void;
  /** The recorded history for {@link basis}. */
  series: NetWorthPoint[];
  /** See {@link NetWorthBasisSeries.homeFromYm}. */
  homeFromYm: string | null;
};

/**
 * The live headline for a basis: the figure itself, plus the subtotals that
 * say what is and isn't counted. All values are non-negative magnitudes
 * except `net`.
 */
export type NetWorthBasisHeadline = {
  basis: NetWorthBasis;
  /** The net worth figure for the basis. */
  net: number;
  /** Open cash and investment assets. */
  liquidAssets: number;
  /** Open property assets. */
  property: number;
  /** Every open asset: `liquidAssets + property`. */
  assets: number;
  /** Open liabilities, as a positive magnitude. */
  liabilities: number;
};

// --- Price layer contracts (#109 chunk 3, ADR 0003). The provider is a swap,
// not a commitment; valuation depends only on these shapes, never on Finnhub. ---

/**
 * A source of current market prices for tickers. The Finnhub free-tier
 * implementation is the first, but valuation logic must never depend on it —
 * only on this interface (ADR 0003). Tickers the source can't quote are omitted
 * from the returned map (they fall to a manual override or read as unpriced).
 */
export interface PriceProvider {
  getQuotes(tickers: string[]): Promise<Map<string, number>>;
}

/** One symbol-search match for the add-holding autocomplete: ticker + its name. */
export type TickerSearchResult = {
  symbol: string;
  description: string;
};

/**
 * A source of ticker symbol-search results (#144). A swap like
 * {@link PriceProvider} — the combobox depends only on this interface. Backed by
 * Tiingo (the same provider as quotes): the plan first kept search on Finnhub to
 * spare Tiingo's quota, but Finnhub's free `/search` returns nothing for mutual
 * funds, so it couldn't find most real holdings — Tiingo's search matches what
 * the quote path can price (#143/#144).
 */
export interface TickerSearchProvider {
  search(query: string): Promise<TickerSearchResult[]>;
}

/** A cached market quote: the price and when it was fetched (ISO datetime). */
export type CachedQuote = {
  ticker: string;
  price: number;
  asOf: string;
};

/**
 * The persistence seam behind the stale-refresh policy — implemented over Mongo
 * in production, faked in tests. App-global (a price is not household data), so
 * its implementation uses the raw db rather than a household-scoped collection.
 */
export interface QuoteCache {
  read(tickers: string[]): Promise<Map<string, CachedQuote>>;
  write(quotes: CachedQuote[]): Promise<void>;
}

/**
 * One account's line in the per-account history (#263): one value per month
 * slot of {@link AccountHistory.yms}. `null` before the account's first
 * snapshot and after the month it closed, so the line starts and ends where
 * its records do. A value is the account's own magnitude: a liability's is
 * the amount owed, positive. `recorded` is true in the months the account was
 * checked in, rather than carried forward.
 */
export type AccountHistoryLine = {
  accountId: string;
  values: (number | null)[];
  recorded: boolean[];
};

/** Every account's recorded history over shared month slots (#263). */
export type AccountHistory = {
  /** "YYYY-MM", ascending, from the first snapshot through the last. */
  yms: string[];
  /** One line per account with at least one snapshot, in the order given. */
  lines: AccountHistoryLine[];
};

/**
 * The time window a Net worth chart shows (#263): the current calendar year,
 * the last 12 recorded months, or everything. Trajectory and By account share
 * it.
 */
export type NetWorthRange = "ytd" | "12m" | "all";

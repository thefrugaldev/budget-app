export const COLLECTIONS = {
  categories: "categories",
  categoryTargets: "categoryTargets",
  transactions: "transactions",
  // App-level state that is not user data — e.g. the auto-seed marker the
  // danger-zone reset sets so a deliberately-emptied DB is not re-seeded.
  meta: "meta",
  // Net Worth (#109 chunk 2). Accounts + their valuation snapshots.
  accounts: "accounts",
  snapshots: "snapshots",
  // Imported month-level net-worth totals (#216) — pre-check-in history from the
  // archive's net-worth export; outranked by snapshots from the first check-in on.
  netWorthTotals: "netWorthTotals",
  // App-global market-quote cache (#109 chunk 3) — not household data.
  quotes: "quotes",
  // FIRE assumptions (#110 chunk 3) — one document per household.
  fireAssumptions: "fireAssumptions",
  // Target-suggestion dismissals (#186 chunk 3) — one row per (household,
  // category), the only persisted state of the suggestions feature (ADR 0006).
  targetSuggestionDismissals: "targetSuggestionDismissals",
  // Auth + tenancy (#111 chunk 2). See ADR 0004.
  users: "users",
  households: "households",
  members: "members",
  invites: "invites",
} as const;

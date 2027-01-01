# Import runbook (prod)

The operational procedure for importing the 2020–2026 Excel archive into
production, keeping the current year in sync until cutover, and the ongoing
policy afterwards. Companion to [ADR 0005](../../docs/adr/0005-excel-archive-import.md)
and issue #118; the CLIs themselves are documented in [README.md](./README.md).

**Data is private.** Every command below takes the private `budget-sheet-archive`
checkout as its `<archive-dir>`. Never paste `MONGODB_URI`, keys, or real values
into a shared transcript, PR, or log.

## Before you start (once)

- Have the private `budget-sheet-archive` repo checked out, with
  `import/{mapping,overrides,income}.json` authored and committed.
- Have the prod `MONGODB_URI` and (if it differs from `budget`) `MONGODB_DB_NAME`
  in your shell env, sourced from the secret store — not hard-coded.
- Close every workbook in Excel. Extract warns on a `~$*.xlsx` lock file, but the
  safe move is to confirm nothing is mid-edit before a real save.

## Auth bootstrap must come first

Apply stamps every imported document with the household's id, read from the
single `households` document. **That document must already exist**, or apply
aborts. So the ordering is fixed:

1. Deploy the app to prod and sign in **once** as the household owner. First
   sign-in bootstraps the `users` / `households` / `members` records (ADR 0004).
2. Confirm exactly one household exists before applying — apply resolves the id
   from it and refuses ambiguity.

Only then is the DB ready for a first apply.

## First prod apply (cutover-eligible, still reversible)

Everything imported is reproducible from the archive, so **no backup is required
before the first apply** — a bad run is fixed by re-running, not by restore.

1. **Extract** the whole archive and review the reports in the archive repo:
   ```
   pnpm import:extract <archive-dir>
   ```
   The reconciliation report must show zero unreconciled cells **and** every
   liability payoff cross-check passing (extract exits non-zero on either). Skim
   the vendor-frequency report for anything that should become a rewrite rule
   before real data lands.
2. **Dry-run apply** and read the plan end to end — inserts/updates/orphan
   deletions per collection per file. Nothing is written:
   ```
   MONGODB_URI=… pnpm import:apply <archive-dir> --dry-run
   ```
3. **First apply.** Historically this used `--first-apply` to wipe the seed/demo
   data before syncing. That content-matching wipe was removed post-cutover
   (#163); the flag no longer exists. A plain apply now writes the
   auto-seed-disabled marker itself, so a cold start never back-fills demo data
   over the imported set:
   ```
   MONGODB_URI=… pnpm import:apply <archive-dir>
   ```
4. **Parity-check** — the app's own aggregations must agree with the manifest
   sums for every category-month and category-year (exits non-zero on any drift,
   naming the offending source cells):
   ```
   MONGODB_URI=… pnpm import:parity <archive-dir>
   ```
5. **Storage audit** — record the baseline footprint and headroom (story 18):
   ```
   MONGODB_URI=… pnpm import:audit <archive-dir>
   ```

## Re-run cadence for the current year (pre-cutover)

Until cutover, `2026.xlsx` keeps changing. Re-import it as needed — apply is
idempotent per file:

1. Save the workbook in Excel and close it.
2. `pnpm import:extract <archive-dir>` → review the reconciliation report.
3. `pnpm import:apply <archive-dir> --dry-run` → sanity-check the plan
   (apply preserves hand-entered data — it only upserts imported rows and prunes
   orphaned imported rows, scoped to the file's `importRef` prefix).
4. `pnpm import:apply <archive-dir>` → upserts changed rows and prunes rows that
   vanished from the workbook, scoped to that file's `importRef` prefix.
5. `pnpm import:parity <archive-dir>` → confirm the round-trip still holds.

Re-running an unchanged workbook is a no-op (deterministic ids, preserved
`createdAt`), so a re-run is always safe.

## Cutover readiness (what gates the switchover)

Cutover retires `2026.xlsx` entirely, so the app must be able to hold **every**
data type the workbook holds *and* offer a go-forward entry path for each. Three
of the four are already live (transactions, income, category estimates — imported
in chunks 1–6, entered in-app via the existing surfaces). The fourth is the
`DebtsEquity` liability/balance history, and it sets the gate:

- **Net Worth (#109) is the gate — not FIRE (#110).** Two reasons: chunk 7 writes
  liability history into #109's `Snapshot`/`Account` document types (so those must
  exist), and #109's monthly **check-in flow** is the only in-app place to *enter*
  balances going forward. Until it ships, the `DebtsEquity` half of the workbook
  has nowhere to live in the app, so the sheet can't be fully retired.
- **FIRE (#110) does not gate cutover.** It's a *derived* page (nest egg + budget
  actuals + planning knobs) and migrates **no** spreadsheet data — nothing is
  stranded if you switch over before it exists. Wait for it only if you want Net
  Worth *and* FIRE both live for the switchover as a product/ceremony call, not
  because any data depends on it.
- **Chunk 7 must be merged and validated *before* the final apply**, since the
  cutover apply is what brings the liability history over. On a dev/preview DB,
  confirm imported snapshots (a) render in the trajectory chart's carry-forward
  series (#109 story 10) and (b) are spared by the danger-zone reset — i.e. the
  chunk-5 `importRef` protection extends to the snapshot collection.

**Until cutover, keep the workbook the *sole* working system — do not dual-enter.**
Re-applying interim `2026.xlsx` saves is free (idempotent), and interim liability
edits sit safely in the archive until chunk 7's final apply. But hand-entering
*new* data directly in the app before cutover creates app-side data the archive
can't reproduce — which forfeits the "no backup needed before first apply" safety
and muddies parity. Treat the app as read-only preview until the final apply.

Recommended order: ship #109 (its check-in is the go-forward path) → run + validate
chunk 7 against the real types → *optionally* #110 → cutover (below).

## Cutover checklist

The one-way switch from spreadsheet to app as system of record:

- [ ] Final `2026.xlsx` save; workbook closed.
- [ ] `pnpm import:extract` — reconciliation report clean (cells + liability
      payoff cross-checks all pass).
- [ ] **Clear hand-entered/seeded net-worth test data.** Any accounts, snapshots,
      or `fireAssumptions` created while previewing #109/#110 must go before the
      final apply. Apply **cannot** identify them — the net-worth seed scripts
      use random UUIDs, indistinguishable from hand-entered data, and apply
      never touches these collections. Delete them
      directly (a scoped `deleteMany` on `accounts`, `snapshots`, and
      `fireAssumptions` for the household), or use the Settings danger-zone reset
      (which now clears imported *and* hand-entered accounts/snapshots on the
      opt-in) **before** the first apply brings the real liability history over.
      Imported liability snapshots render in the trajectory chart via the
      carry-forward series (#109 story 10) and are spared by the default reset
      (chunk-5 `importRef` protection, extended to the snapshot collection in
      chunk 7).
- [ ] `pnpm import:apply --dry-run` — plan reviewed.
- [ ] `pnpm import:apply` — final sync.
- [ ] `pnpm import:parity` — passes.
- [ ] `pnpm import:audit` — headroom recorded.
- [ ] Spot-check a few historical months in the app against the sheet.
- [ ] **Take the first database backup.** This is the moment the app becomes
      authoritative, so it's the first backup that matters — the baseline the
      mandatory post-cutover policy below builds on. Do it before retiring the
      workbook.
- [ ] Retire the spreadsheet: from here the app is authoritative; new data is
      entered in the app, not the workbook.

## Post-cutover backup policy

Before cutover, imported data is fully reproducible from the archive, so backups
are optional. **After cutover, backups are mandatory:** hand-entered data now
exists that the archive can't regenerate. The first required backup is the one
taken *at* cutover (the checklist step above); from then on, any apply run
(should one ever be needed) is preceded by a database backup — the danger-zone
reset already spares imported docs by default (chunk 5), but a backup is the
belt-and-braces step before any bulk write to a live, authoritative database.

### The provider gives you nothing — you are the backup

The production cluster runs on the **Azure Cosmos DB for MongoDB vCore free
tier**, which per Microsoft's own restrictions list does **not support
Backup / Restore at all** — no automatic backups, no point-in-time restore, no
"undo" button. Point-in-time restore (35-day retention) is a **paid-tier-only**
feature; it is *not* something this database has. The free tier also has **no
high availability** (single node, no failover) and **no uptime SLA**, and it
**pauses after 60 days of inactivity** (paused, not deleted — resumeable from
the portal; any activity resets the clock).

The consequence is blunt: **if the data is lost or corrupted, Azure will not
recover it for you.** The `mongodump` archives below are therefore not a
belt-and-suspenders extra on top of a provider backup — they are the *only*
backup that exists.

### What the backups defend against (and the one thing that doesn't need them)

- **Self-inflicted loss** (a bad `import:apply`, an accidental `deleteMany`, a
  future migration bug) — the most likely cause for a single-user app. Guarded
  by the "backup before any bulk write" rule below and by the danger-zone
  reset's default `importRef` sparing.
- **Provider-side loss** (Azure loses the cluster; no HA, no provider backup) —
  low probability, zero safety net on Azure's side. The dump lives in the
  private archive repo on GitHub, wholly independent infrastructure.
- **Account/cluster lifecycle** (free-tier inactivity pause; a lapsed Azure
  subscription taking the live DB with it) — the GitHub-repo copy survives all
  of it, and the monthly automated run (below) keeps the 60-day pause from
  triggering.
- **Not at risk:** the 2020–2026 history is reproducible from the workbooks +
  configs via `extract`/`apply`, so only *post-cutover hand-entered* data is
  truly irreplaceable — which is exactly what the dumps protect.

If the data ever outgrows this posture, scaling to a paid tier (M30+) adds PITR
and HA and keeps data/connection string/network rules intact through the
upgrade. Not warranted yet at single-digit-MiB scale.

### Mechanics

Backups are scripted `mongodump` archives committed to the private archive repo
— same privacy posture as the workbooks, and pushing doubles as the offsite
copy. The whole database is single-digit MiB, so a full dump is the unit of
backup.

**Automated (monthly):** `.github/workflows/backup.yml` in the archive repo
dumps the DB and commits the archive on the 1st of each month (and on demand via
the Actions "Run workflow" button / `gh workflow run backup.yml`). It reads the
prod connection string from a repo secret named `MONGODB_URI` — encrypted
client-side (libsodium sealed box) before it reaches GitHub, injected only as an
env var, and never echoed by the workflow. One-time setup and the secret command
are documented in `backups/README.md` in the archive repo.

Archives are filed by year: `backups/2026/`, `backups/2027/`, and so on. The
workflow does this itself; a manual dump must too, so nothing lands loose in
`backups/`.

**Manual (before any bulk write / re-apply):** from the archive repo checkout,
with prod `MONGODB_URI` from the secret store (never hard-coded). Around a bulk
write, take a pair named for the change, `…-before-<change>` and
`…-after-<change>`:

```
mkdir -p backups/$(date +%Y)
mongodump --uri "$MONGODB_URI" --db budget \
  --archive=backups/$(date +%Y)/budget-prod-$(date +%Y-%m-%d)-before-<change>.archive.gz --gzip
git add backups/ && git commit -m "Backup before <change> ($(date +%Y-%m-%d))" && git push
```

**Cadence:** the monthly job is the baseline (aligned with the net-worth
check-in, the natural heartbeat of hand-entered data); take an extra manual dump
**unconditionally before any `import:apply` or other bulk write.**

### Recovery

Restore replaces the database contents from an archive:

```
mongorestore --uri "$MONGODB_URI" --archive=backups/<year>/<file>.archive.gz \
  --gzip --drop --noIndexRestore
```

- `--drop` clears each collection before restoring so the result mirrors the
  backup exactly (no merged leftovers).
- `--noIndexRestore` is required when restoring across engines: Cosmos vCore
  stamps a `storageEngine.enableOrderedIndex` option on its indexes that plain
  MongoDB rejects (and vice-versa metadata can round-trip oddly). Indexes are
  not data: the app recreates every index it needs on boot
  (`lib/db/indexes.ts`), so a restore never needs them from the archive.
- Verify after restoring: `pnpm import:parity <archive-dir> --db budget` proves
  the imported half; spot-check the newest hand-entered records in the app.
- The same command against a scratch database (`--nsFrom "budget.*" --nsTo
  "budget-restore-test.*"` on a local Mongo, no `--drop` needed) is the
  restore *test* — run it when taking a backup you especially care about. The
  cutover backup was verified this way (8,748 documents).

**Worst case, total loss:** the 2020–2026 history is still reproducible from
the workbooks + configs via `extract`/`apply` even with no backup at all; only
post-cutover hand-entered data depends on the dumps.

## Net worth data changed outside the importer

Some net worth history in prod was written or corrected by hand, not by
`import:apply`. A re-run of the importer doesn't recreate it, so a restore
from the workbooks alone loses it. Only the backups hold it.

**Restoring a backup taken before 2027-01-01 brings back the uncorrected data.**
The aggregate history would again carry the loan balances in each month (stored
balance $1,755,711.60), which brings back the false ~$169K drop in Aug 2026.
The three home accounts and the two mortgage corrections would also be missing.
After such a restore, redo the corrections below, or restore
`backups/2027/budget-prod-2027-01-01-after-home-accounts.archive.gz` or a later
backup.

### Assets (aggregate history), May 2019 to Jun 2026

- **Where it came from.** A one-time script (not in git) wrote the
  "MF Net Worth Export" months into one cash asset account, **Assets (aggregate
  history)**, on 2026-07-20. Its account and snapshots carry
  `networth-aggregate!…` import refs. No committed code writes those refs, so
  `import:apply` never touches them, in either direction.
- **Corrected on 2027-01-01 (#257 chunk 1).** The script had stored each month
  as the export's figure *plus* the Mortgage and Student Loans balances. That
  made the assets-only history look larger by the loan amounts and caused a false
  ~$169K drop in Aug 2026. Each month above $0 had the carried loan balances
  subtracted. 78 of the 86 months changed; the 8 before Jan 2020 had no loans.
  The stored balance went from $1,755,711.60 to $1,574,806.00. The closing $0
  snapshot (2026-08-01) and the loan records were left as they were.
- **Check.** Every month now equals the export's Net Worth figure (86 of 86).
  The export is `MF Net Worth Export.xlsx` at the root of the archive repo.
- **Backups.** `backups/2027/budget-prod-2027-01-01-before-aggregate-history-fix.archive.gz`
  and `…-after-aggregate-history-fix.archive.gz`.

### Home property accounts, Jan 2020 onward

- **Added on 2027-01-01 (#257 chunk 2).** Three Property accounts, one per home,
  with values from the closing documents. Their accounts and snapshots carry
  `home-backfill!…` import refs, and each `_id` is the hashed ref, so the write
  is idempotent. No committed code writes these refs, so `import:apply` never
  touches them.
  - **Home 1:** $245,650 (its sale price) from 2020-01-31, closed with a $0
    snapshot on 2020-10-01.
  - **Home 2:** $320,000 on 2020-10-01, then one snapshot per month-end through
    2024-03-31 on a straight line by date toward its $423,575 sale price. The
    last stored value is $423,171.04 (2024-03-31). The line only reaches $423,575
    on the sale date, where the snapshot is the $0 close (2024-04-05), so the sale
    price itself is never stored as a snapshot.
  - **Home 3:** $588,000 on 2024-03-29, open. Update it later by editing its
    balance; check-ins carry it forward.
- 3 accounts and 47 snapshots in all. To back them out, delete the documents
  whose `importRef` starts with `home-backfill!` from both collections.

### Mortgage corrections (re-apply after any `import:apply`)

Two Mortgage snapshots lagged a month in the workbook: the cash left before the
loan balance changed. Both were corrected in place on 2027-01-01 (#257 chunk 2):

| Snapshot | Import ref | Workbook value | Corrected value | Why |
| --- | --- | --- | --- | --- |
| 2024-03-31 | `2024.xlsx!DebtsEquity!B4#1` | $235,384.36 | $623,384.36 | The old loan and the new $388,000 loan were owed together for one week |
| 2024-05-31 | `2024.xlsx!DebtsEquity!B6#1` | $387,704.76 | $287,704.76 | The $100,000 recast on 2024-05-23 |

**`import:apply` undoes these.** It upserts liability snapshots by import ref
from the workbook, so any re-apply of `2024.xlsx` puts the workbook values back.
The importer has no override for liability balances. The spreadsheet is retired,
so a re-apply is unlikely, and an override would also need the payoff
cross-check reworked. After any `import:apply` that includes `2024.xlsx`, run
this against the same database:

```js
const M = "4bfcf33f26ac08b91db0bd83d31bf7cc"; // Mortgage account _id
db.snapshots.updateOne({ accountId: M, date: "2024-03-31" }, { $set: { value: 623384.36 } });
db.snapshots.updateOne({ accountId: M, date: "2024-05-31" }, { $set: { value: 287704.76 } });
```

**Check.** In the net worth series including the home, Oct 2020 should show
about −$30K, Mar 2024 +$21K, Apr 2024 −$43K, May 2024 +$45K and Jun 2024 +$33K.
Backups: `backups/2027/budget-prod-2027-01-01-before-home-accounts.archive.gz`
and `…-after-home-accounts.archive.gz`.

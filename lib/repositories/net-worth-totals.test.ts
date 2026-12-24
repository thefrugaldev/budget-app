import type { Document } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ScopedCollection } from "@/lib/db/scoped-collection";

import { startMemoryMongo, type MemoryMongo } from "../../test/memory-mongo";

vi.mock("@/lib/db/household-scope", () => ({ scopedCollection: vi.fn() }));

import { scopedCollection } from "@/lib/db/household-scope";

import { listNetWorthTotals } from "./net-worth-totals";

const HH = "hh-test";
let mongo: MemoryMongo;

beforeAll(async () => {
  mongo = await startMemoryMongo();
  vi.mocked(scopedCollection).mockImplementation(
    async <T extends { householdId?: string } & Document>(name: string) =>
      new ScopedCollection<T>(mongo.db.collection<T>(name), HH),
  );
}, 60_000);
afterAll(async () => {
  await mongo?.stop();
});
beforeEach(() => mongo.reset());

describe("net-worth totals repository", () => {
  it("lists the household's totals in month order, projected to the domain shape", async () => {
    const now = new Date();
    await mongo.db.collection("netWorthTotals").insertMany([
      { _id: "b" as never, householdId: HH, ym: "2024-02", net: -500, importRef: "nw!B3", createdAt: now },
      { _id: "a" as never, householdId: HH, ym: "2024-01", net: 1_000, importRef: "nw!B2", createdAt: now },
      // Another household's row never leaks in.
      { _id: "x" as never, householdId: "other", ym: "2024-01", net: 9, importRef: "nw!B2", createdAt: now },
    ]);
    expect(await listNetWorthTotals()).toEqual([
      { ym: "2024-01", net: 1_000 },
      { ym: "2024-02", net: -500 },
    ]);
  });

  it("returns [] when nothing has been imported", async () => {
    expect(await listNetWorthTotals()).toEqual([]);
  });
});

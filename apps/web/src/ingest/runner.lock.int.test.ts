/** Two overlapping triggers of the same dataset must produce exactly one run. */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/db/client";
import { dataSources } from "@/db/schema";
import { runDataset } from "./runner";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("runDataset overlap lock", () => {
  let db: DB;
  beforeAll(async () => {
    db = createDb(url!);
    await db.execute(sql`truncate ingest_runs, data_sources restart identity cascade`);
    await db.insert(dataSources).values({ key: "locktest", name: "Lock test", homepage: "https://example.invalid", licenseNote: "test" });
  });
  afterAll(async () => db?.$client.end());

  const trigger = (dataset: string, delayMs: number) =>
    runDataset({
      db, sourceKey: "locktest", dataset, url: "https://example.invalid/data.csv",
      // A slow fetch keeps the first run busy while the second trigger arrives.
      fetchText: async () => { await new Promise((r) => setTimeout(r, delayMs)); return "id\n1\n2\n"; },
      schema: z.object({ id: z.string() }),
      write: async (_tx, rows) => ({ written: rows.length }),
    });

  it("runs once when two triggers overlap", async () => {
    const results = await Promise.all([trigger("same", 400), trigger("same", 400)]);
    expect(results.map((r) => r.status).sort()).toEqual(["locked", "success"]);
    const runs = await db.execute<{ n: string }>(sql`select count(*) as n from ingest_runs where dataset = 'same'`);
    expect(Number(runs[0].n)).toBe(1);
  });

  it("releases the lock so the next trigger runs", async () => {
    const r = await trigger("same", 0);
    expect(r.status).toBe("unchanged");
  });

  it("serializes different datasets of the same provider (they write the same rows)", async () => {
    const results = await Promise.all([trigger("a", 300), trigger("b", 300)]);
    expect(results.map((r) => r.status).sort()).toEqual(["locked", "success"]);
  });

  it("does not block a different provider", async () => {
    await db.insert(dataSources).values({ key: "locktest2", name: "Lock test 2", homepage: "https://example.invalid", licenseNote: "test" });
    const other = runDataset({
      db, sourceKey: "locktest2", dataset: "c", url: "https://example.invalid/c.csv",
      fetchText: async () => { await new Promise((r) => setTimeout(r, 300)); return "id\n1\n"; },
      schema: z.object({ id: z.string() }), write: async (_tx, rows) => ({ written: rows.length }),
    });
    const results = await Promise.all([trigger("d", 300), other]);
    expect(results.map((r) => r.status)).toEqual(["success", "success"]);
  });

  it("releases the lock when a run fails", async () => {
    const failing = () => runDataset({
      db, sourceKey: "locktest", dataset: "boom", url: "https://example.invalid/x",
      fetchText: async () => { throw new Error("network down"); },
      schema: z.object({ id: z.string() }), write: async () => ({ written: 0 }),
    });
    expect((await failing()).status).toBe("failed");
    expect((await failing()).status).toBe("failed"); // not "locked"
  });
});

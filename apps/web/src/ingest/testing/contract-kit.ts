/**
 * Contract test kit: runs any provider adapter against fixture responses and
 * checks the guarantees every adapter must keep.
 *
 *   1. A first import succeeds and writes data.
 *   2. Unchanged content is skipped (no write, status "unchanged").
 *   3. A forced re-run of identical content appends no history.
 *   4. A malformed response fails its dataset and writes nothing.
 *
 * Usage (see nflverse.contract.test.ts):
 *   describeAdapterContract({ name, adapter, opts, fixtures, malformed })
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/db/client";
import { runAdapter, type ProviderAdapter, type RunOptions } from "../contract";

/** Every append-only history table. A re-run with identical input must not grow any of them. */
export const HISTORY_TABLES = ["game_snapshots", "odds_snapshots", "roster_snapshots", "poll_snapshots", "player_links"];
/** Current-state tables, counted to prove a failed dataset wrote nothing. */
export const STATE_TABLES = ["teams", "players", "games", "conferences", "coaches", "team_coach_seasons", "player_external_ids", "team_external_ids"];
const ALL_TABLES = `ingest_runs, data_sources, leagues, conferences, teams, team_external_ids, coaches, team_coach_seasons, players,
  player_external_ids, roster_snapshots, games, game_external_ids, game_snapshots, odds_snapshots, poll_snapshots, player_links`;

export interface ContractSpec<Opts> {
  name: string;
  adapter: ProviderAdapter<Opts>;
  opts: Opts;
  /** URL -> response body. Unlisted URLs fail the test, so the fixture set documents what the adapter requests. */
  fixtures: Record<string, string>;
  /** Responses that may be requested but aren't part of the data (e.g. a quota endpoint). */
  extra?: Record<string, string>;
  /** A dataset URL and a body that must fail validation. */
  malformed: { url: string; body: string };
  /** Runs after tables are truncated, before the first import (e.g. seed another league's players). */
  seed?: (db: DB) => Promise<void>;
}

export function describeAdapterContract<Opts>(spec: ContractSpec<Opts>) {
  const url = process.env.TEST_DATABASE_URL;
  describe.skipIf(!url)(`adapter contract: ${spec.name}`, () => {
    let db: DB;
    let files: Record<string, string>;
    const fetchText = async (u: string) => {
      if (spec.extra && u in spec.extra) return spec.extra[u];
      if (!(u in files)) throw new Error(`${spec.name} requested an unexpected URL: ${u}`);
      return files[u];
    };
    const run = (force = false) => runAdapter(db, spec.adapter, { ...spec.opts, force, fetchText } as Opts & RunOptions);
    const counts = async (tables: string[]) => {
      const out: Record<string, number> = {};
      for (const t of tables) out[t] = Number((await db.execute<{ n: string }>(sql.raw(`select count(*) as n from ${t}`)))[0].n);
      return out;
    };

    beforeAll(async () => {
      db = createDb(url!);
      await db.execute(sql.raw(`truncate ${ALL_TABLES} restart identity cascade`));
      files = { ...spec.fixtures };
      await spec.seed?.(db);
    });
    afterAll(async () => db?.$client.end());

    it("imports every dataset and records provenance", async () => {
      const results = await run();
      expect(results.filter((r) => r.status === "failed").map((r) => `${r.dataset}: ${r.error}`)).toEqual([]);
      expect(results.reduce((n, r) => n + r.rowsWritten, 0)).toBeGreaterThan(0);
      const [src] = await db.execute<{ n: string }>(sql`select count(*) as n from data_sources where key = ${spec.adapter.source.key}`);
      expect(Number(src.n)).toBe(1);
      const [runs] = await db.execute<{ n: string }>(sql`select count(*) as n from ingest_runs where status = 'success'`);
      expect(Number(runs.n)).toBe(results.length);
    });

    it("skips unchanged content on the next run", async () => {
      const results = await run();
      // Datasets marked alwaysWrite re-write by design; everything else must be skipped.
      expect(results.filter((r) => r.status !== "unchanged" && !r.dataset.startsWith("draft:")).map((r) => r.dataset)).toEqual([]);
    });

    it("appends no history when identical content is forced through", async () => {
      const before = await counts(HISTORY_TABLES);
      await run(true);
      expect(await counts(HISTORY_TABLES)).toEqual(before);
    });

    it("fails a malformed dataset and writes nothing for it", async () => {
      const before = await counts([...STATE_TABLES, ...HISTORY_TABLES]);
      files[spec.malformed.url] = spec.malformed.body;
      const results = await run(true);
      const bad = results.find((r) => r.status === "failed");
      expect(bad, "a dataset should fail").toBeDefined();
      expect(bad!.error).toBeTruthy();
      expect(await counts([...STATE_TABLES, ...HISTORY_TABLES])).toEqual(before);
      files[spec.malformed.url] = spec.fixtures[spec.malformed.url];
    });
  });
}

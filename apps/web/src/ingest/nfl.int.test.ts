/**
 * Integration test: runs the real loader against the test database with
 * fixture files instead of the network. Skipped when TEST_DATABASE_URL is unset.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/db/client";
import { URLS, readCsv } from "./providers/nflverse/normalize";
import { ingestNfl } from "./nfl";

const url = process.env.TEST_DATABASE_URL;
const fixture = (n: string) => readFileSync(new URL(`./providers/nflverse/__fixtures__/${n}`, import.meta.url), "utf8");

describe.skipIf(!url)("ingestNfl against Postgres", () => {
  let db: DB;
  let files: Record<string, string>;
  const fetchText = async (u: string) => {
    if (!(u in files)) throw new Error(`unexpected fetch ${u}`);
    return files[u];
  };
  const count = async (table: string) =>
    Number((await db.execute<{ n: string }>(sql.raw(`select count(*) as n from ${table}`)))[0].n);

  beforeAll(async () => {
    db = createDb(url!);
    await db.execute(sql`truncate ingest_runs, data_sources, leagues, conferences, teams, team_external_ids, coaches,
      team_coach_seasons, players, player_external_ids, roster_snapshots, games, game_external_ids, game_snapshots,
      odds_snapshots restart identity cascade`);
    files = { [URLS.teams]: fixture("teams.csv"), [URLS.games]: fixture("games.csv"), [URLS.roster(2026)]: fixture("roster.csv") };
  });
  afterAll(async () => db?.$client.end());

  const run = (force = false, now = new Date("2026-12-08T12:00:00Z")) =>
    ingestNfl(db, { seasons: [2026], fetchText, skipPlayerDetails: true, force, now });

  it("imports teams, players, identity links, games and lines", async () => {
    const results = await run();
    expect(results.map((r) => r.status)).toEqual(["success", "success", "success"]);
    expect(await count("teams")).toBe(32);
    expect(await count("players")).toBe(20);
    expect(await count("games")).toBe(4); // the 2021 fixture row is outside the requested season
    expect(await count("roster_snapshots")).toBe(20);
    const [g] = await db.execute<{ status: string; home: number }>(sql`select status, home_score as home from games where slug = '2026_01_NE_SEA'`);
    expect(g).toEqual({ status: "final", home: 13 });
    const [o] = await db.execute<{ n: string }>(sql`select count(*) as n from odds_snapshots`);
    expect(Number(o.n)).toBe(4);
  });

  it("skips unchanged files on the next run", async () => {
    const results = await run();
    expect(results.every((r) => r.status === "unchanged")).toBe(true);
  });

  it("a forced re-run appends no duplicate history", async () => {
    await run(true);
    expect(await count("game_snapshots")).toBe(4);
    expect(await count("odds_snapshots")).toBe(4);
    expect(await count("roster_snapshots")).toBe(20);
  });

  it("a score arriving appends a snapshot and keeps the old state", async () => {
    // away DEN 24, home NYJ 20
    files[URLS.games] = files[URLS.games].replace("2026_14_DEN_NYJ,2026,REG,14,2026-12-13,Sunday,13:00,DEN,,NYJ,,", "2026_14_DEN_NYJ,2026,REG,14,2026-12-13,Sunday,13:00,DEN,24,NYJ,20,");
    await run();
    const rows = await db.execute<{ status: string; home: number | null; away: number | null }>(sql`
      select s.status, s.home_score as home, s.away_score as away from game_snapshots s join games g on g.id = s.game_id
      where g.slug = '2026_14_DEN_NYJ' order by s.id`);
    expect(rows.map((r) => ({ ...r }))).toEqual([
      { status: "scheduled", home: null, away: null },
      { status: "final", home: 20, away: 24 },
    ]);
  });

  it("ignores a new 'as of' week but records a real roster change", async () => {
    const before = await count("roster_snapshots");
    const rows = readCsv(files[URLS.roster(2026)]);
    const cols = Object.keys(rows[0]);
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    // Every player's "as of" week moves on (file refreshed); one player's status really changes.
    const edited: Record<string, string>[] = rows.map((r, i) => ({ ...r, week: String(Number(r.week) + 1), status: i === 0 ? (r.status === "RES" ? "ACT" : "RES") : r.status }));
    files[URLS.roster(2026)] = [cols.join(","), ...edited.map((r) => cols.map((c) => q(r[c])).join(","))].join("\n") + "\n";
    await run();
    expect(await count("roster_snapshots")).toBe(before + 1);
  });

  it("records a failed run and writes nothing when the file is malformed", async () => {
    files[URLS.teams] = "team_abbr,team_name\n,,\n";
    const results = await run(true);
    expect(results[0].status).toBe("failed");
    expect(results).toHaveLength(1);
    expect(await count("teams")).toBe(32);
  });
});

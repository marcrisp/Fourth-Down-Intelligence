/** Integration test for the CFBD loader, using fixtures instead of the network. */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/db/client";
import { playerExternalIds, players } from "@/db/schema";
import { URLS } from "./providers/cfbd/normalize";
import { ingestCollege } from "./college";

const url = process.env.TEST_DATABASE_URL;
const fixture = (n: string) => readFileSync(new URL(`./providers/cfbd/__fixtures__/${n}.json`, import.meta.url), "utf8");

describe.skipIf(!url)("ingestCollege against Postgres", () => {
  let db: DB;
  let files: Record<string, string>;
  let remaining = 500;
  const calls: string[] = [];
  const fetchText = async (u: string) => {
    if (u === URLS.info) return JSON.stringify({ monthlyLimit: 1000, remainingCalls: remaining, usedCalls: 1000 - remaining, resetAt: "2027-01-01", tierName: "Free" });
    calls.push(u);
    if (!(u in files)) return "[]";
    return files[u];
  };
  const count = async (q: string) => Number((await db.execute<{ n: string }>(sql.raw(q)))[0].n);
  const run = (force = false) => ingestCollege(db, { apiKey: "test", seasons: [2026], draftYears: [2026], fetchText, force });

  beforeAll(async () => {
    db = createDb(url!);
    await db.execute(sql`truncate ingest_runs, data_sources, leagues, conferences, teams, team_external_ids, coaches,
      team_coach_seasons, players, player_external_ids, roster_snapshots, games, game_external_ids, game_snapshots,
      odds_snapshots, poll_snapshots, player_links restart identity cascade`);
    files = {
      [URLS.conferences]: fixture("conferences"), [URLS.teams(2026)]: fixture("teams"),
      [URLS.games(2026, "fbs")]: fixture("games"), [URLS.roster(2026, "fbs")]: fixture("roster"),
      [URLS.rankings(2026)]: fixture("rankings"), [URLS.coaches(2026)]: fixture("coaches"), [URLS.draft(2026)]: fixture("draft"),
    };
    // An NFL player whose ESPN id matches the first draft pick, as nflverse would provide.
    await db.execute(sql`insert into leagues (id, name) values ('NFL', 'National Football League') on conflict do nothing`);
    const [nfl] = await db.insert(players).values({ league: "NFL", fullName: "Fernando Mendoza", draftYear: 2026, draftPick: 1 }).returning({ id: players.id });
    await db.insert(playerExternalIds).values({ provider: "espn", externalId: "4837248", playerId: nfl.id });
    // Second pick under a nickname: linked only because the last name AND the exact draft slot agree.
    const [nick] = await db.insert(players).values({ league: "NFL", fullName: "Dave Bailey", draftYear: 2026, draftPick: 2 }).returning({ id: players.id });
    await db.insert(playerExternalIds).values({ provider: "espn", externalId: "4685248", playerId: nick.id });
  });
  afterAll(async () => db?.$client.end());

  it("imports teams, games, rosters, polls and coaches", async () => {
    const { results } = await run();
    expect(results.filter((r) => r.status === "failed")).toEqual([]);
    expect(await count("select count(*) n from teams where league = 'NCAAF'")).toBe(11);
    expect(await count("select count(*) n from games where league = 'NCAAF'")).toBe(4);
    expect(await count("select count(*) n from games where league = 'NCAAF' and status = 'final'")).toBe(2);
    expect(await count("select count(*) n from roster_snapshots")).toBe(5);
    expect(await count("select count(*) n from poll_snapshots")).toBe(3);
    expect(await count("select count(*) n from team_coach_seasons")).toBeGreaterThan(0);
  });

  it("links drafted players by ESPN id plus a second agreeing signal", async () => {
    const links = await db.execute<{ college: string; nfl: string }>(sql`
      select c.full_name as college, n.full_name as nfl from player_links l
      join players c on c.id = l.college_player_id join players n on n.id = l.nfl_player_id order by n.full_name`);
    expect(links.map((l) => ({ ...l }))).toEqual([
      { college: "David Bailey", nfl: "Dave Bailey" },
      { college: "Fernando Mendoza", nfl: "Fernando Mendoza" },
    ]);
  });

  it("adds no duplicate history when the same data comes back", async () => {
    await run(true);
    expect(await count("select count(*) n from game_snapshots")).toBe(4);
    expect(await count("select count(*) n from roster_snapshots")).toBe(5);
    expect(await count("select count(*) n from poll_snapshots")).toBe(3);
    expect(await count("select count(*) n from player_links")).toBe(2);
  });

  it("removes a link when the draft records start to disagree", async () => {
    await db.execute(sql`update players set draft_pick = 5 where league = 'NFL' and full_name = 'Fernando Mendoza'`);
    await run(true);
    expect(await count("select count(*) n from player_links")).toBe(1);
    const [r] = await db.execute<{ warnings: string }>(sql`select warnings from ingest_runs where dataset = 'draft:2026' order by id desc limit 1`);
    expect(r.warnings).toMatch(/Removed an earlier link for Fernando Mendoza/);
  });

  it("does not fetch a draft year again once imported", async () => {
    calls.length = 0;
    await run();
    expect(calls).not.toContain(URLS.draft(2026));
  });

  it("refuses to run when the quota would dip into the reserve", async () => {
    remaining = 105;
    calls.length = 0;
    await expect(run()).rejects.toThrow(/Not enough CFBD calls left/);
    expect(calls).toEqual([]);
    remaining = 500;
  });
});

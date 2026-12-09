/**
 * Seeds DATABASE_URL from the recorded provider fixtures, with no network
 * access, so CI can run the browser smoke test against real (sampled) data.
 *   npx tsx e2e/seed-fixtures.ts
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "@/db/client";
import { ingestCollege } from "@/ingest/college";
import { ingestNfl } from "@/ingest/nfl";
import { URLS as CFBD } from "@/ingest/providers/cfbd/normalize";
import { URLS as NFL } from "@/ingest/providers/nflverse/normalize";

const file = (p: string) => readFileSync(new URL(`../src/ingest/providers/${p}`, import.meta.url), "utf8");
const serve = (files: Record<string, string>) => async (url: string) => {
  if (url in files) return files[url];
  throw new Error(`No fixture for ${url}`);
};

async function main() {
  const nfl = await ingestNfl(db(), {
    seasons: [2026],
    skipPlayerDetails: true,
    now: new Date("2026-12-08T12:00:00Z"),
    fetchText: serve({ [NFL.teams]: file("nflverse/__fixtures__/teams.csv"), [NFL.games]: file("nflverse/__fixtures__/games.csv"), [NFL.roster(2026)]: file("nflverse/__fixtures__/roster.csv") }),
  });
  const college = await ingestCollege(db(), {
    apiKey: "fixtures", seasons: [2026], draftYears: [2026],
    fetchText: serve({
      [CFBD.info]: JSON.stringify({ monthlyLimit: 1000, remainingCalls: 1000, usedCalls: 0, resetAt: "2027-01-01", tierName: "Fixtures" }),
      [CFBD.conferences]: file("cfbd/__fixtures__/conferences.json"), [CFBD.teams(2026)]: file("cfbd/__fixtures__/teams.json"),
      [CFBD.games(2026, "fbs")]: file("cfbd/__fixtures__/games.json"), [CFBD.games(2026, "fcs")]: "[]",
      [CFBD.roster(2026, "fbs")]: file("cfbd/__fixtures__/roster.json"), [CFBD.roster(2026, "fcs")]: "[]",
      [CFBD.rankings(2026)]: file("cfbd/__fixtures__/rankings.json"), [CFBD.coaches(2026)]: file("cfbd/__fixtures__/coaches.json"),
      [CFBD.draft(2026)]: file("cfbd/__fixtures__/draft.json"),
    }),
  });
  const results = [...nfl, ...college.results];
  for (const r of results) console.log(`${r.status.padEnd(9)} ${r.dataset}`);
  await db().$client.end();
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; });

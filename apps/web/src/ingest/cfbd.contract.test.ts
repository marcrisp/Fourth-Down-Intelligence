import { readFileSync } from "node:fs";
import { playerExternalIds, players, leagues } from "@/db/schema";
import { cfbdAdapter } from "./college";
import { URLS } from "./providers/cfbd/normalize";
import { describeAdapterContract } from "./testing/contract-kit";

const fixture = (n: string) => readFileSync(new URL(`./providers/cfbd/__fixtures__/${n}.json`, import.meta.url), "utf8");
const empty = "[]";

describeAdapterContract({
  name: "CollegeFootballData",
  adapter: cfbdAdapter,
  opts: { apiKey: "test", seasons: [2026], draftYears: [2026] },
  fixtures: {
    [URLS.conferences]: fixture("conferences"), [URLS.teams(2026)]: fixture("teams"),
    [URLS.games(2026, "fbs")]: fixture("games"), [URLS.games(2026, "fcs")]: empty,
    [URLS.roster(2026, "fbs")]: fixture("roster"), [URLS.roster(2026, "fcs")]: empty,
    [URLS.rankings(2026)]: fixture("rankings"), [URLS.coaches(2026)]: fixture("coaches"), [URLS.draft(2026)]: fixture("draft"),
  },
  extra: { [URLS.info]: JSON.stringify({ monthlyLimit: 1000, remainingCalls: 900, usedCalls: 100, resetAt: "2027-01-01", tierName: "Free" }) },
  // Games whose ids are strings fail validation.
  malformed: { url: URLS.games(2026, "fbs"), body: fixture("games").replace(/"homeId": \d+/g, '"homeId": "Alabama"') },
  seed: async (db) => {
    await db.insert(leagues).values({ id: "NFL", name: "National Football League" }).onConflictDoNothing();
    const [p] = await db.insert(players).values({ league: "NFL", fullName: "Fernando Mendoza", draftYear: 2026, draftPick: 1 }).returning({ id: players.id });
    await db.insert(playerExternalIds).values({ provider: "espn", externalId: "4837248", playerId: p.id });
  },
});

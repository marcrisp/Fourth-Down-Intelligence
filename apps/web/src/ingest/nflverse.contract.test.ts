import { readFileSync } from "node:fs";
import { nflverseAdapter } from "./nfl";
import { URLS } from "./providers/nflverse/normalize";
import { describeAdapterContract } from "./testing/contract-kit";

const fixture = (n: string) => readFileSync(new URL(`./providers/nflverse/__fixtures__/${n}`, import.meta.url), "utf8");

describeAdapterContract({
  name: "nflverse",
  adapter: nflverseAdapter,
  opts: { seasons: [2026], skipPlayerDetails: true, now: new Date("2026-12-08T12:00:00Z") },
  fixtures: { [URLS.teams]: fixture("teams.csv"), [URLS.games]: fixture("games.csv"), [URLS.roster(2026)]: fixture("roster.csv") },
  // A games file whose rows fail validation (bad season and game type).
  malformed: { url: URLS.games, body: fixture("games.csv").replace(/^(2026_\w+),2026,REG,/gm, "$1,twenty,XYZ,") },
});

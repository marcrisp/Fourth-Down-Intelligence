/**
 * npm run ingest:nfl -- [--seasons 2021-2026] [--force]
 * Default seasons: the last five completed seasons plus the current one.
 */
import "dotenv/config";
import { db } from "@/db/client";
import { ingestNfl } from "./nfl";

function parseSeasons(arg: string | undefined): number[] {
  const now = new Date();
  // The NFL season is named for the year it starts; before March it is still last year's season.
  const current = now.getUTCMonth() < 2 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  if (!arg) return Array.from({ length: 6 }, (_, i) => current - 5 + i);
  const m = /^(\d{4})(?:-(\d{4}))?$/.exec(arg);
  if (!m) throw new Error(`--seasons must look like 2026 or 2021-2026, got "${arg}"`);
  const from = Number(m[1]), to = Number(m[2] ?? m[1]);
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

async function main() {
  const args = process.argv.slice(2);
  const seasons = parseSeasons(args[args.indexOf("--seasons") + 1 || -1]);
  const force = args.includes("--force");
  const started = Date.now();
  console.log(`Importing NFL data from nflverse for ${seasons.join(", ")}${force ? " (forced)" : ""}`);
  const results = await ingestNfl(db(), { seasons, force });
  for (const r of results) {
    console.log(`${r.status.padEnd(9)} ${r.dataset.padEnd(14)} read ${r.rowsRead}, rejected ${r.rowsRejected}, written ${r.rowsWritten}${r.error ? `\n          error: ${r.error}` : ""}`);
    for (const w of r.warnings.slice(0, 5)) console.log(`          warning: ${w}`);
  }
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  await db().$client.end();
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
  if (results.some((r) => r.status === "locked")) console.log("Some datasets were skipped because another run of them was in progress.");
}

main().catch(async (err) => {
  console.error(err);
  process.exitCode = 1;
});

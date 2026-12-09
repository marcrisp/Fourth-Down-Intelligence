/**
 * npm run ingest:college -- [--seasons 2025-2026] [--draft-years 2021-2026] [--force] [--plan]
 * Defaults: the current season, and draft years from five years ago to now
 * (each draft year is fetched once, then skipped because a finished draft doesn't change).
 * --plan prints how many CFBD calls the run would use, and the remaining quota, without importing.
 */
import "dotenv/config";
import { db } from "@/db/client";
import { cfbdFetcher, getUsage, ingestCollege, planCollegeCalls } from "./college";

function currentSeason(now = new Date()) {
  return now.getUTCMonth() < 2 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
}

function range(arg: string | undefined, fallback: number[]): number[] {
  if (!arg) return fallback;
  const m = /^(\d{4})(?:-(\d{4}))?$/.exec(arg);
  if (!m) throw new Error(`Expected 2026 or 2021-2026, got "${arg}"`);
  const from = Number(m[1]), to = Number(m[2] ?? m[1]);
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

async function main() {
  const apiKey = process.env.CFBD_API_KEY;
  if (!apiKey) throw new Error("CFBD_API_KEY is not set in .env (see issue #2).");
  const args = process.argv.slice(2);
  const val = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const now = currentSeason();
  const seasons = range(val("--seasons"), [now]);
  const draftYears = range(val("--draft-years"), Array.from({ length: 6 }, (_, i) => now - 5 + i));
  const force = args.includes("--force");

  if (args.includes("--plan")) {
    const plan = await planCollegeCalls(db(), { apiKey, seasons, draftYears, force });
    const usage = await getUsage(cfbdFetcher(apiKey));
    console.log(`Would use up to ${plan.calls} calls (draft years to fetch: ${plan.draftYears.join(", ") || "none"}). Quota: ${usage.remainingCalls} of ${usage.monthlyLimit} left, resets ${usage.resetAt}.`);
    await db().$client.end();
    return;
  }

  const started = Date.now();
  console.log(`Importing college football from CollegeFootballData for ${seasons.join(", ")}`);
  const { results, usage } = await ingestCollege(db(), { apiKey, seasons, draftYears, force, log: (m) => console.log(m) });
  for (const r of results) {
    console.log(`${r.status.padEnd(9)} ${r.dataset.padEnd(18)} read ${r.rowsRead}, rejected ${r.rowsRejected}, written ${r.rowsWritten}${r.error ? `\n          error: ${r.error}` : ""}`);
    for (const w of r.warnings.slice(0, 4)) console.log(`          warning: ${w}`);
    if (r.warnings.length > 4) console.log(`          (${r.warnings.length - 4} more warnings on the status page)`);
  }
  if (usage) console.log(`CFBD quota now: ${usage.remainingCalls} of ${usage.monthlyLimit} calls left.`);
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  await db().$client.end();
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
  await db().$client.end().catch(() => {});
});

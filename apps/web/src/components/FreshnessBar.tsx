import Link from "next/link";
import { getCollegeFreshness } from "@/data/college";
import { getFreshness } from "@/data/nfl";
import { formatTimestamp } from "@/lib/time";

/** Always-visible statement of where the data came from and how old it is. */
export async function FreshnessBar() {
  let f, c;
  try {
    [f, c] = await Promise.all([getFreshness(), getCollegeFreshness()]);
  } catch {
    return (
      <div className="freshness freshness--bad" role="status">
        <div className="wrap">The data service is unavailable, so no figures can be shown right now.</div>
      </div>
    );
  }
  if (!f.hasData) {
    return (
      <div className="freshness freshness--bad" role="status">
        <div className="wrap">No NFL data has been imported yet. Run <code>npm run ingest:nfl</code>.</div>
      </div>
    );
  }
  return (
    <div className={`freshness${f.stale || f.lastAttemptFailed ? " freshness--bad" : ""}`} role="status">
      <div className="wrap">
        NFL data from nflverse, updated {formatTimestamp(f.lastSuccessAt)}.{" "}
        {c.hasData ? <>College data from CollegeFootballData, updated {formatTimestamp(c.lastSuccessAt)}. </> : <>College data not imported. </>}
        Not live feeds: scores appear after games end.
        {f.stale ? " NFL data is more than 36 hours old." : ""}
        {f.lastAttemptFailed ? " The most recent update attempt failed." : ""} <Link href="/status">Sources and status</Link>
      </div>
    </div>
  );
}

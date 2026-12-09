import { getFreshness } from "@/data/nfl";

/** Liveness plus data freshness, for uptime monitoring. 503 when the database is unreachable. */
export async function GET() {
  try {
    const f = await getFreshness();
    return Response.json({ ok: true, database: "up", nfl: f }, { status: 200, headers: { "cache-control": "no-store" } });
  } catch (err) {
    return Response.json({ ok: false, database: "down", error: err instanceof Error ? err.message : "unknown" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}

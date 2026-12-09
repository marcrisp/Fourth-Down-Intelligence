/**
 * Fast existence checks for Proxy. One indexed lookup per entity, with a short
 * in-process cache so repeat visits don't hit the database.
 */
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import type { EntityKind } from "./entity-path";

const TTL_MS = 5 * 60_000;
const cache = new Map<string, { exists: boolean; at: number }>();

const QUERIES: Record<EntityKind, (key: string) => ReturnType<typeof sql>> = {
  "nfl-team": (k) => sql`SELECT 1 FROM teams WHERE league = 'NFL' AND abbr = ${k.toUpperCase()} LIMIT 1`,
  "nfl-player": (k) => sql`SELECT 1 FROM players WHERE league = 'NFL' AND id = ${Number(k)} LIMIT 1`,
  "nfl-game": (k) => sql`SELECT 1 FROM games WHERE league = 'NFL' AND slug = ${k} LIMIT 1`,
  "college-team": (k) => sql`SELECT 1 FROM teams WHERE league = 'NCAAF' AND abbr = ${"cfbd-" + k} LIMIT 1`,
  "college-player": (k) => sql`SELECT 1 FROM players WHERE league = 'NCAAF' AND id = ${Number(k)} LIMIT 1`,
  "college-game": (k) => sql`SELECT 1 FROM games WHERE league = 'NCAAF' AND slug = ${k} LIMIT 1`,
};

export async function entityExists(kind: EntityKind, key: string): Promise<boolean> {
  const ck = `${kind}:${key}`;
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.exists;
  const rows = await db().execute(QUERIES[kind](key));
  const exists = rows.length > 0;
  if (cache.size > 5000) cache.clear();
  cache.set(ck, { exists, at: Date.now() });
  return exists;
}

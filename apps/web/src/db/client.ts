import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type DB = ReturnType<typeof createDb>;

export function createDb(url: string) {
  const client = postgres(url, { max: 5, prepare: false });
  return Object.assign(drizzle(client, { schema }), { $client: client });
}

let shared: DB | undefined;

/** The app's shared connection. Throws a clear error if the database isn't configured. */
export function db(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy apps/web/.env.example to .env.");
  shared ??= createDb(url);
  return shared;
}

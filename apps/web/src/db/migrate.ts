import "dotenv/config";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./client";

/** Applies db/migrations to DATABASE_URL (or the URL given as the first argument). */
async function main() {
  const url = process.argv[2] ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const db = createDb(url);
  await migrate(db, { migrationsFolder: "db/migrations" });
  await db.$client.end();
  console.log("Migrations applied");
}
main().catch((e) => { console.error(e); process.exitCode = 1; });

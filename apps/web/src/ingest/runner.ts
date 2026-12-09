/**
 * Runs one dataset import and records it in ingest_runs: fetch, hash, skip if
 * unchanged, validate, write, and mark the run success / unchanged / failed.
 * A failed run never leaves partial writes: the write happens in a transaction.
 *
 * Runs of the same provider never overlap: each dataset run holds a Postgres
 * advisory lock keyed on the source. A run that finds the lock taken returns
 * status "locked" and records nothing, so two simultaneous triggers (cron,
 * manual, retry) produce exactly one run, whatever the scheduler. The lock is
 * per source, not per dataset, because a provider's datasets update the same
 * rows (rosters and player details both write players) and would deadlock.
 */
import { createHash } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import type { DB } from "@/db/client";
import { ingestRuns } from "@/db/schema";
import { readCsv, validateRows, type Rejected } from "./providers/nflverse/normalize";

export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export interface DatasetResult {
  dataset: string;
  status: "success" | "unchanged" | "failed" | "locked";
  rowsRead: number;
  rowsRejected: number;
  rowsWritten: number;
  warnings: string[];
  error?: string;
}

export interface RunOptions<T> {
  db: DB;
  sourceKey: string;
  dataset: string;
  url: string;
  fetchText: (url: string) => Promise<string>;
  schema: z.ZodType<T>;
  /** An empty response is normal for some API queries (no polls yet); for a file it means something broke. */
  allowEmpty?: boolean;
  /** Turns the fetched text into rows. Defaults to CSV with a header row. */
  parse?: (text: string) => unknown[];
  /** Fail the dataset if more than this share of rows is invalid. */
  maxRejectRate?: number;
  force?: boolean;
  write: (tx: Tx, rows: T[], runId: number) => Promise<{ written: number; warnings?: string[] }>;
}

export async function runDataset<T>(o: RunOptions<T>): Promise<DatasetResult> {
  const key = `ingest:${o.sourceKey}`;
  // Session-level advisory locks belong to one connection, so hold a dedicated one for the run.
  const conn = await o.db.$client.reserve();
  try {
    const [{ locked }] = await conn<{ locked: boolean }[]>`SELECT pg_try_advisory_lock(hashtext(${key})) AS locked`;
    if (!locked) {
      return {
        dataset: o.dataset, status: "locked", rowsRead: 0, rowsRejected: 0, rowsWritten: 0,
        warnings: [`Another ${o.sourceKey} run is in progress; ${o.dataset} was skipped this time.`],
      };
    }
    try {
      return await runLocked(o);
    } finally {
      await conn`SELECT pg_advisory_unlock(hashtext(${key}))`;
    }
  } finally {
    conn.release();
  }
}

async function runLocked<T>(o: RunOptions<T>): Promise<DatasetResult> {
  const [run] = await o.db
    .insert(ingestRuns)
    .values({ sourceKey: o.sourceKey, dataset: o.dataset, sourceUrl: o.url, status: "running" })
    .returning({ id: ingestRuns.id });

  const finish = async (r: DatasetResult, hash?: string) => {
    await o.db
      .update(ingestRuns)
      .set({
        status: r.status,
        contentHash: hash,
        rowsRead: r.rowsRead,
        rowsRejected: r.rowsRejected,
        rowsWritten: r.rowsWritten,
        error: r.error ?? null,
        warnings: r.warnings.length ? r.warnings.slice(0, 50).join("\n") : null,
        finishedAt: new Date(),
      })
      .where(eq(ingestRuns.id, run.id));
    return r;
  };

  const base: DatasetResult = { dataset: o.dataset, status: "failed", rowsRead: 0, rowsRejected: 0, rowsWritten: 0, warnings: [] };
  try {
    const text = await o.fetchText(o.url);
    const hash = createHash("sha256").update(text).digest("hex");

    if (!o.force) {
      const [prev] = await o.db
        .select({ hash: ingestRuns.contentHash })
        .from(ingestRuns)
        .where(and(eq(ingestRuns.sourceKey, o.sourceKey), eq(ingestRuns.dataset, o.dataset), inArray(ingestRuns.status, ["success", "unchanged"])))
        .orderBy(desc(ingestRuns.startedAt))
        .limit(1);
      if (prev?.hash === hash) return finish({ ...base, status: "unchanged" }, hash);
    }

    const raw = (o.parse ?? readCsv)(text);
    const { ok, rejected } = validateRows(raw, o.schema);
    const result: DatasetResult = { ...base, rowsRead: raw.length, rowsRejected: rejected.length };
    if (raw.length === 0 && !o.allowEmpty) return finish({ ...result, error: "The source returned no rows." }, hash);
    const rate = raw.length ? rejected.length / raw.length : 0;
    if (rate > (o.maxRejectRate ?? 0.02)) {
      return finish({ ...result, error: `Rejected ${rejected.length} of ${raw.length} rows. First: ${describe(rejected)}` }, hash);
    }
    const out = await o.db.transaction((tx) => o.write(tx, ok, run.id));
    const warnings = [...(rejected.length ? [`Rejected ${rejected.length} rows. First: ${describe(rejected)}`] : []), ...(out.warnings ?? [])];
    return finish({ ...result, status: "success", rowsWritten: out.written, warnings }, hash);
  } catch (err) {
    return finish({ ...base, error: err instanceof Error ? err.message : String(err) });
  }
}

function describe(rejected: Rejected[]) {
  return rejected
    .slice(0, 3)
    .map((r) => `row ${r.row} (${r.reason})`)
    .join(", ");
}

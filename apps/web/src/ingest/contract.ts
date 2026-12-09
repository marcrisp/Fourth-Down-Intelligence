/**
 * The provider adapter contract.
 *
 * Every data provider is an adapter that describes its datasets; the shared
 * runner does the rest. For each dataset the pipeline is always:
 *
 *   fetch -> hash (skip if unchanged) -> parse -> validate rows (zod)
 *     -> write in one transaction (upsert current state + append snapshots)
 *     -> record the run in ingest_runs (rows read / rejected / written, warnings)
 *
 * Adapters own only what is provider-specific: URLs, auth, row schemas and the
 * write step. See apps/web/README.md, "Adding a data provider".
 */
import type { z } from "zod";
import type { DB } from "@/db/client";
import { dataSources, leagues } from "@/db/schema";
import { runDataset, type DatasetResult, type Tx } from "./runner";

/** Provenance shown on /status and stored in data_sources. Keep in sync with docs/DATA-SOURCES.md. */
export interface SourceDescriptor {
  key: string;
  name: string;
  homepage: string;
  licenseNote: string;
}

export interface WriteResult {
  /** Rows (or snapshots) written. */
  written: number;
  /** Non-fatal findings: identity conflicts, unknown codes, skipped rows. Shown on /status. */
  warnings?: string[];
}

export interface Dataset<Row = unknown> {
  /** Stable name; ingest_runs history and unchanged-content detection key on it. e.g. "rosters:2026". */
  name: string;
  url: string;
  schema: z.ZodType<Row>;
  /** Turns the response into rows. Defaults to CSV with a header row. */
  parse?: (text: string) => unknown[];
  /** An empty response is a normal answer (e.g. no polls yet), not a broken source. */
  allowEmpty?: boolean;
  /** Fail the dataset when more than this share of rows is invalid. Default 0.02. */
  maxRejectRate?: number;
  /** Write even when the content is unchanged, because the write depends on other data. */
  alwaysWrite?: boolean;
  /** Later datasets depend on this one: stop the run if it fails. */
  critical?: boolean;
  /** Upsert current state and append snapshots. Runs inside one transaction. Must be idempotent. */
  write: (tx: Tx, rows: Row[], runId: number) => Promise<WriteResult>;
}

export interface RunContext<Opts> {
  db: DB;
  opts: Opts;
  fetchText: (url: string) => Promise<string>;
}

export interface ProviderAdapter<Opts> {
  source: SourceDescriptor;
  /** Fetch function with this provider's auth and retry settings. */
  fetcher: (opts: Opts) => (url: string) => Promise<string>;
  /** Ordered dataset list for one run. May read the database (e.g. to skip finished drafts). */
  datasets: (ctx: RunContext<Opts>) => Promise<Dataset<never>[]> | Dataset<never>[];
  /** Optional check before anything is fetched (quota, credentials). Throw to abort the run. */
  preflight?: (ctx: RunContext<Opts>, planned: Dataset<never>[]) => Promise<void>;
}

export interface RunOptions {
  force?: boolean;
  /** Override the adapter's fetcher (tests use fixtures). */
  fetchText?: (url: string) => Promise<string>;
}

const LEAGUES = [
  { id: "NFL", name: "National Football League" },
  { id: "NCAAF", name: "NCAA Football" },
];

export async function registerSource(db: DB, source: SourceDescriptor) {
  await db.insert(leagues).values(LEAGUES).onConflictDoNothing();
  await db
    .insert(dataSources)
    .values(source)
    .onConflictDoUpdate({ target: dataSources.key, set: { name: source.name, homepage: source.homepage, licenseNote: source.licenseNote } });
}

/** Plans a run without fetching anything: the datasets it would request. */
export async function planAdapter<Opts>(db: DB, adapter: ProviderAdapter<Opts>, opts: Opts & RunOptions) {
  const fetchText = opts.fetchText ?? adapter.fetcher(opts);
  return adapter.datasets({ db, opts, fetchText });
}

export async function runAdapter<Opts>(db: DB, adapter: ProviderAdapter<Opts>, opts: Opts & RunOptions): Promise<DatasetResult[]> {
  const fetchText = opts.fetchText ?? adapter.fetcher(opts);
  const ctx: RunContext<Opts> = { db, opts, fetchText };
  await registerSource(db, adapter.source);
  const planned = await adapter.datasets(ctx);
  if (adapter.preflight) await adapter.preflight(ctx, planned);

  const results: DatasetResult[] = [];
  for (const d of planned) {
    const r = await runDataset({
      db, sourceKey: adapter.source.key, fetchText, force: opts.force || d.alwaysWrite, dataset: d.name, url: d.url,
      schema: d.schema, parse: d.parse, allowEmpty: d.allowEmpty, maxRejectRate: d.maxRejectRate, write: d.write,
    });
    results.push(r);
    if (r.status === "failed" && d.critical) break;
  }
  return results;
}

/** Helper so adapters can build typed datasets and still return them in one list. */
export const dataset = <Row>(d: Dataset<Row>) => d as unknown as Dataset<never>;

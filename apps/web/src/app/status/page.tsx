import { Suspense } from "react";
import { getSourceStatus } from "@/data/nfl";
import { collegeConfigured, COLLEGE_ISSUE_URL } from "@/lib/college";
import { formatTimestamp } from "@/lib/time";

export const metadata = { title: "Data sources" };

export default function StatusPage() {
  return (
    <main className="wrap">
      <div className="page-head">
        <div>
          <h1>Data sources and status</h1>
          <p>Where every figure comes from, its terms, and when each dataset last updated.</p>
        </div>
      </div>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Status />
      </Suspense>
    </main>
  );
}

async function Status() {
  const { sources, runs } = await getSourceStatus();
  return (
    <>
      {sources.map((s) => (
        <section key={s.key} className="panel" aria-labelledby={`s-${s.key}`}>
          <header><h2 id={`s-${s.key}`}><a href={s.homepage}>{s.name}</a></h2><span className="label">NFL</span></header>
          <div className="body small muted">{s.licenseNote}</div>
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr><th scope="col">Dataset</th><th scope="col">Last run</th><th scope="col">Result</th><th scope="col">Last good data</th><th scope="col" className="r">Rows read</th><th scope="col" className="r">Rejected</th><th scope="col" className="r">Written</th></tr>
              </thead>
              <tbody>
                {runs.filter((r) => r.source_key === s.key).map((r) => (
                  <tr key={r.dataset}>
                    <th scope="row" style={{ fontWeight: 500 }}><a href={r.source_url}>{r.dataset}</a></th>
                    <td className="dim">{formatTimestamp(new Date(r.started_at))}</td>
                    <td>
                      <span className={`chip ${r.status === "failed" ? "chip--warn" : "chip--ok"}`}>{r.status}</span>
                      {r.error ? <div className="small" style={{ color: "var(--fd-down)", whiteSpace: "normal" }}>{r.error}</div> : null}
                      {r.warnings ? (
                        <details className="small"><summary>{r.warnings.split("\n").length} warning(s)</summary><pre className="warn">{r.warnings}</pre></details>
                      ) : null}
                    </td>
                    <td className="dim">{r.last_success_at ? formatTimestamp(new Date(r.last_success_at)) : "never"}</td>
                    <td className="r mono">{r.rows_read}</td>
                    <td className="r mono">{r.rows_rejected}</td>
                    <td className="r mono">{r.rows_written}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="table-note">
            &ldquo;unchanged&rdquo; means the file was identical to the last import, so nothing needed writing. Rejected rows failed
            validation and were dropped, never patched with guesses. Identity conflicts are listed under warnings and kept for review.
          </p>
        </section>
      ))}
      <section className="panel" aria-labelledby="cfbd-h">
        <header><h2 id="cfbd-h">CollegeFootballData</h2><span className="label">College football</span></header>
        <div className="body small">
          {collegeConfigured() ? "API key configured. The adapter isn't built yet." : "Not connected: no API key configured."} See{" "}
          <a href={COLLEGE_ISSUE_URL}>issue #2</a>.
        </div>
      </section>
    </>
  );
}

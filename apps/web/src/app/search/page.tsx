import Link from "next/link";
import { Suspense } from "react";
import { STATUS_LABEL, searchPlayers } from "@/data/nfl";

export const metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Searching…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 60);
  const rows = await searchPlayers(q);
  return (
    <>
      <div className="page-head">
        <h1>{q ? <>Players matching “{q}”</> : "Search players"}</h1>
      </div>
      {q.trim().length < 2 ? (
        <p className="muted">Type at least two letters of a player&apos;s name in the search box above.</p>
      ) : rows.length === 0 ? (
        <p className="muted">No NFL or college players found in the imported seasons.</p>
      ) : (
        <section className="panel">
          <div className="scroll-x">
            <table className="table">
              <caption className="vh">Search results</caption>
              <thead><tr><th scope="col">Player</th><th scope="col">League</th><th scope="col">Pos</th><th scope="col">Latest team</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" style={{ fontWeight: 500 }}><Link href={r.league === "NFL" ? `/nfl/players/${r.id}` : `/college/players/${r.id}`}>{r.full_name}</Link></th>
                    <td><span className="chip">{r.league === "NFL" ? "NFL" : "College"}</span></td>
                    <td>{r.position}</td>
                    <td>
                      {r.team_abbr ? (
                        <Link href={r.league === "NFL" ? `/nfl/teams/${r.team_abbr}` : `/college/teams/${r.team_abbr.replace(/^cfbd-/, "")}`}>{r.league === "NFL" ? r.team_abbr : r.team_name}</Link>
                      ) : "n/a"} <span className="dim mono">{r.season ?? ""}</span>
                    </td>
                    <td>{r.league === "NFL" ? STATUS_LABEL[r.status ?? ""] ?? r.status ?? "n/a" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

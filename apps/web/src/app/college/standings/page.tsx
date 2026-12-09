import Link from "next/link";
import { Suspense } from "react";
import { getCollegeCurrentWeek, getConferenceStandings, type Division } from "@/data/college";
import { formatRecord, formatSplit, winPct } from "@/lib/records";
import { DataTable } from "@/components/ui";

export const metadata = { title: "College standings" };

export default function Page({ searchParams }: PageProps<"/college/standings">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading standings…</p>}>
        <Standings searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Standings({ searchParams }: { searchParams: PageProps<"/college/standings">["searchParams"] }) {
  const division: Division = (await searchParams).div === "fcs" ? "fcs" : "fbs";
  const current = await getCollegeCurrentWeek();
  if (!current) return <p className="muted">No college data imported yet.</p>;
  const byConf = await getConferenceStandings(current.season, division);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{current.season} {division.toUpperCase()} standings</h1>
          <p>Sorted by conference record, then overall. Conference tiebreakers are not applied, so ties in the order may differ from official standings.</p>
        </div>
        <nav className="filters" aria-label="Division">
          <Link className="btn" href="/college/standings" aria-current={division === "fbs" ? "page" : undefined}>FBS</Link>
          <Link className="btn" href="/college/standings?div=fcs" aria-current={division === "fcs" ? "page" : undefined}>FCS</Link>
        </nav>
      </div>
      <div className="standings">
        {[...byConf.entries()].map(([conf, list]) => {
          const rows = [...list].sort((a, b) => {
            const ca = a.record ? winPct({ wins: a.record.division[0], losses: a.record.division[1], ties: a.record.division[2] }) : 0;
            const cb = b.record ? winPct({ wins: b.record.division[0], losses: b.record.division[1], ties: b.record.division[2] }) : 0;
            if (cb !== ca) return cb - ca;
            return (b.record ? winPct(b.record) : 0) - (a.record ? winPct(a.record) : 0);
          });
          return (
            <section key={conf} className="panel" aria-label={conf}>
              <header><h2>{conf}</h2></header>
              <DataTable caption={<>{conf} standings</>}>
                  <thead><tr><th scope="col">Team</th><th scope="col" className="r">Conf</th><th scope="col" className="r">Overall</th><th scope="col" className="r">PF</th><th scope="col" className="r">PA</th></tr></thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={t.id}>
                        <th scope="row" style={{ fontWeight: 500 }}>
                          <span className="team-dot" style={{ ["--c" as string]: t.color ?? undefined, marginRight: "0.5rem" }} aria-hidden="true" />
                          <Link href={`/college/teams/${t.abbr.replace(/^cfbd-/, "")}`}>{t.name}</Link>
                        </th>
                        <td className="r mono">{t.record ? formatSplit(t.record.division) : "0-0"}</td>
                        <td className="r mono">{formatRecord(t.record)}</td>
                        <td className="r mono">{t.record?.pointsFor ?? 0}</td>
                        <td className="r mono">{t.record?.pointsAgainst ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
              </DataTable>
            </section>
          );
        })}
      </div>
    </>
  );
}

import Link from "next/link";
import { TeamLogo } from "@/components/TeamMark";
import { Suspense } from "react";
import { getCurrentWeek, getRecords, getTeamsWithDivisions } from "@/data/nfl";
import { formatRecord, formatSplit, winPct } from "@/lib/records";
import { DataTable } from "@/components/ui";

export const metadata = { title: "NFL" };

export default function NflPage() {
  return (
    <main className="wrap">
      <div className="page-head">
        <div>
          <h1>NFL</h1>
          <p>Standings, teams and schedules from imported regular-season results.</p>
        </div>
        <nav className="filters" aria-label="NFL sections">
          <Link className="btn" href="/nfl/schedule">Schedule</Link>
          <Link className="btn" href="/status">Data sources</Link>
        </nav>
      </div>
      <Suspense fallback={<p className="muted">Loading standings…</p>}>
        <Standings />
      </Suspense>
    </main>
  );
}

async function Standings() {
  const current = await getCurrentWeek();
  if (!current) return <p className="muted">No NFL data imported yet.</p>;
  const [teams, records] = await Promise.all([getTeamsWithDivisions(), getRecords(current.season)]);
  const divisions = new Map<string, typeof teams>();
  for (const t of teams) {
    const key = t.division ?? "Unassigned";
    divisions.set(key, [...(divisions.get(key) ?? []), t]);
  }
  return (
    <>
      <p className="muted small">
        {current.season} season. Sorted by win percentage, then point differential. Official NFL tiebreakers are not applied yet,
        so ties in the order may differ from the league&apos;s.
      </p>
      <div className="standings">
        {[...divisions.entries()].map(([division, list]) => {
          const rows = list
            .map((t) => ({ t, r: records.get(t.id) }))
            .sort((a, b) => {
              const pa = a.r ? winPct(a.r) : 0, pb = b.r ? winPct(b.r) : 0;
              if (pb !== pa) return pb - pa;
              const da = a.r ? a.r.pointsFor - a.r.pointsAgainst : 0, dbb = b.r ? b.r.pointsFor - b.r.pointsAgainst : 0;
              return dbb - da;
            });
          return (
            <section key={division} className="panel" aria-labelledby={`d-${division}`}>
              <header><h2 id={`d-${division}`}>{division}</h2></header>
              <DataTable caption={<>{division} standings</>}>
                  <thead>
                    <tr>
                      <th scope="col">Team</th><th scope="col" className="r">W-L-T</th><th scope="col" className="r">Pct</th>
                      <th scope="col" className="r">Div</th><th scope="col" className="r">PF</th><th scope="col" className="r">PA</th><th scope="col" className="r">Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ t, r }) => (
                      <tr key={t.id}>
                        <th scope="row" style={{ fontWeight: 500 }}>
                          <span className="team-row"><TeamLogo abbr={t.abbr} color={t.color} size={22} />
                          <Link href={`/nfl/teams/${t.abbr}`}>{t.name}</Link></span>
                        </th>
                        <td className="r">{formatRecord(r)}</td>
                        <td className="r">{r ? winPct(r).toFixed(3).replace(/^0/, "") : ".000"}</td>
                        <td className="r">{r ? formatSplit(r.division) : "0-0"}</td>
                        <td className="r">{r?.pointsFor ?? 0}</td>
                        <td className="r">{r?.pointsAgainst ?? 0}</td>
                        <td className="r">{r ? signed(r.pointsFor - r.pointsAgainst) : "0"}</td>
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

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

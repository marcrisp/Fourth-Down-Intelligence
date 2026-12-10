import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCollegePlayer } from "@/data/college";
import { DataTable, Panel, Stat, StatGrid, Timestamp } from "@/components/ui";

export default function Page({ params }: PageProps<"/college/players/[id]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading player…</p>}>
        <Player params={params} />
      </Suspense>
    </main>
  );
}

const CLASS = ["", "Freshman", "Sophomore", "Junior", "Senior", "Fifth year", "Sixth year"];
const height = (i: number | null) => (i ? `${Math.floor(i / 12)}′${i % 12}″` : null);

async function Player({ params }: { params: PageProps<"/college/players/[id]">["params"] }) {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid) || pid <= 0) notFound();
  const p = await getCollegePlayer(pid);
  if (!p) notFound();
  const cur = p.history[0];
  return (
    <>
      <div className="team-head">
        <div>
          <p className="label">
            {p.position ?? "Position unknown"}
            {cur ? <> · <Link href={`/college/teams/${cur.teamAbbr.replace(/^cfbd-/, "")}`}>{cur.teamName}</Link></> : p.college ? ` · ${p.college}` : ""}
          </p>
          <h1>{p.fullName}</h1>
        </div>
        <StatGrid>
          <Stat label={<>Class</>}>{cur?.classYear ? CLASS[cur.classYear] ?? `Year ${cur.classYear}` : "n/a"}</Stat>
          <Stat label={<>Jersey</>}>{cur?.jersey ?? "n/a"}</Stat>
          <Stat label={<>Height / weight</>}>{[height(p.heightIn), p.weightLb ? `${p.weightLb} lb` : null].filter(Boolean).join(", ") || "n/a"}</Stat>
          <Stat label={<>Hometown</>}>{p.hometown ?? "n/a"}</Stat>
        </StatGrid>
      </div>
      {p.links.map((l) => (
        <div key={l.nflPlayerId} className="notice notice--link">
          <div>
            <strong>Now in the NFL: <Link href={`/nfl/players/${l.nflPlayerId}`}>{l.name}</Link></strong>
            <div className="small">{l.evidence}</div>
          </div>
        </div>
      ))}
      <Panel id="hist" title={<>College roster history</>}>
        {p.history.length === 0 ? <div className="body muted small">No roster seasons imported. This record comes from the NFL draft.</div> : (
          <DataTable caption={<>{p.fullName} college roster history</>}>
              <thead><tr><th scope="col">Season</th><th scope="col">Team</th><th scope="col">Pos</th><th scope="col">Class</th><th scope="col">#</th><th scope="col">Recorded</th></tr></thead>
              <tbody>
                {p.history.map((h, i) => (
                  <tr key={i}>
                    <td className="mono">{h.season}</td>
                    <td><Link href={`/college/teams/${h.teamAbbr.replace(/^cfbd-/, "")}`}>{h.teamName}</Link></td>
                    <td>{h.position}</td>
                    <td>{h.classYear ? CLASS[h.classYear] ?? h.classYear : ""}</td>
                    <td className="mono">{h.jersey ?? ""}</td>
                    <td className="dim small"><Timestamp date={h.capturedAt} /></td>
                  </tr>
                ))}
              </tbody>
          </DataTable>
        )}
        <p className="table-note">History covers the imported seasons. College stats and recruiting details arrive in Phase 2.</p>
      </Panel>
    </>
  );
}

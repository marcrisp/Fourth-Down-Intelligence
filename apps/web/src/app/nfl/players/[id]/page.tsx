import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Unavailable } from "@/components/Unavailable";
import { getLinksForNfl } from "@/data/college";
import { STATUS_LABEL, getPlayer } from "@/data/nfl";
import { formatTimestamp } from "@/lib/time";

export default function PlayerPage({ params }: PageProps<"/nfl/players/[id]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading player…</p>}>
        <Player params={params} />
      </Suspense>
    </main>
  );
}

const PROVIDER_LABEL: Record<string, string> = {
  gsis: "NFL GSIS", espn: "ESPN", sleeper: "Sleeper", pfr: "Pro Football Reference", sportradar: "Sportradar", yahoo: "Yahoo",
  rotowire: "RotoWire", pff: "PFF", fantasy_data: "FantasyData",
};

function age(birth: string | null): number | null {
  if (!birth) return null;
  const b = new Date(`${birth}T00:00:00Z`), n = new Date();
  let a = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a--;
  return a;
}
const height = (inches: number | null) => (inches ? `${Math.floor(inches / 12)}′${inches % 12}″` : null);

async function Player({ params }: { params: PageProps<"/nfl/players/[id]">["params"] }) {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid) || pid <= 0) notFound();
  const p = await getPlayer(pid);
  if (!p) notFound();
  const collegeLinks = await getLinksForNfl(p.id);
  const c = p.current;
  const seasons = [...new Map(p.history.map((h) => [`${h.season}:${h.teamAbbr}`, h])).values()];

  return (
    <>
      <div className="team-head">
        <div>
          <p className="label">
            {p.position ?? "Position unknown"}
            {c ? <> · <Link href={`/nfl/teams/${c.teamAbbr}`}>{c.teamName}</Link> · {STATUS_LABEL[c.status ?? ""] ?? c.status}</> : null}
          </p>
          <h1>{p.fullName}</h1>
        </div>
        <dl className="facts">
          <div><dt>Jersey</dt><dd>{c?.jersey ?? "n/a"}</dd></div>
          <div><dt>Age</dt><dd>{age(p.birthDate) ?? "n/a"}</dd></div>
          <div><dt>Height / weight</dt><dd>{[height(p.heightIn), p.weightLb ? `${p.weightLb} lb` : null].filter(Boolean).join(", ") || "n/a"}</dd></div>
          <div><dt>College</dt><dd>{p.college ?? "n/a"}</dd></div>
          <div><dt>Drafted</dt><dd>{p.draftYear ? `${p.draftYear}, round ${p.draftRound}, pick ${p.draftPick}${p.draftTeamAbbr ? ` (${p.draftTeamAbbr})` : ""}` : "Undrafted or not reported"}</dd></div>
          <div><dt>Rookie season</dt><dd>{p.rookieSeason ?? "n/a"}</dd></div>
        </dl>
      </div>

      {collegeLinks.map((l) => (
        <div key={l.collegePlayerId} className="notice notice--link">
          <div>
            <strong>College career: <Link href={`/college/players/${l.collegePlayerId}`}>{l.name}{l.college ? `, ${l.college}` : ""}</Link></strong>
            <div className="small">{l.evidence}</div>
          </div>
        </div>
      ))}
      <div className="grid-2">
        <section className="panel" aria-labelledby="hist-h">
          <header><h2 id="hist-h">Roster history</h2><span className="label">Every recorded change</span></header>
          <div className="scroll-x">
            <table className="table">
              <thead><tr><th scope="col">Season</th><th scope="col">Week</th><th scope="col">Team</th><th scope="col">Pos</th><th scope="col">Status</th><th scope="col">Recorded</th></tr></thead>
              <tbody>
                {p.history.map((h, i) => (
                  <tr key={i}>
                    <td className="mono">{h.season}</td>
                    <td className="mono">{h.week || ""}</td>
                    <td><Link href={`/nfl/teams/${h.teamAbbr}`}>{h.teamAbbr}</Link></td>
                    <td>{h.position}{h.depth && h.depth !== h.position ? <span className="dim"> ({h.depth})</span> : null}</td>
                    <td>{STATUS_LABEL[h.status ?? ""] ?? h.status}{h.statusDetail ? <span className="dim mono"> {h.statusDetail}</span> : null}</td>
                    <td className="dim small">{formatTimestamp(h.capturedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="table-note">{seasons.length} team-season{seasons.length === 1 ? "" : "s"} on record. History starts with the first imported season, so earlier career moves may be missing.</p>
        </section>

        <div className="stack">
          <section className="panel" aria-labelledby="ids-h">
            <header><h2 id="ids-h">Linked identities</h2></header>
            <div className="body">
              <p className="dim small" style={{ marginBottom: "0.6rem" }}>The same player across data providers. These links are how stats, fantasy and news sources will join up in later phases.</p>
              <dl className="ids">
                {p.externalIds.map((x) => (
                  <div key={x.provider}><dt>{PROVIDER_LABEL[x.provider] ?? x.provider}</dt><dd className="mono">{x.externalId}</dd></div>
                ))}
              </dl>
            </div>
          </section>
          <section className="panel" aria-labelledby="next-h">
            <header><h2 id="next-h">Stats, fantasy and news</h2></header>
            <div className="body">
              <Unavailable title="Not built yet.">
                Player statistics and news arrive in Phase 2, fantasy profiles and projections in Phase 3.
              </Unavailable>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

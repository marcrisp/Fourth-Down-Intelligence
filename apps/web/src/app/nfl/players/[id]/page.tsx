import Link from "next/link";
import { TeamLogo } from "@/components/TeamMark";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Unavailable } from "@/components/Unavailable";
import { getLinksForNfl } from "@/data/college";
import { STATUS_LABEL, getPlayer } from "@/data/nfl";
import { DataTable, Panel, Stat, StatGrid, Timestamp } from "@/components/ui";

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
            {c ? <> · <TeamLogo abbr={c.teamAbbr} size={18} className="team-logo--inline" /> <Link href={`/nfl/teams/${c.teamAbbr}`}>{c.teamName}</Link> · {STATUS_LABEL[c.status ?? ""] ?? c.status}</> : null}
          </p>
          <h1>{p.fullName}</h1>
        </div>
        <StatGrid>
          <Stat label={<>Jersey</>}>{c?.jersey ?? "n/a"}</Stat>
          <Stat label={<>Age</>}>{age(p.birthDate) ?? "n/a"}</Stat>
          <Stat label={<>Height / weight</>}>{[height(p.heightIn), p.weightLb ? `${p.weightLb} lb` : null].filter(Boolean).join(", ") || "n/a"}</Stat>
          <Stat label={<>College</>}>{p.college ?? "n/a"}</Stat>
          <Stat label={<>Drafted</>}>{p.draftYear ? `${p.draftYear}, round ${p.draftRound}, pick ${p.draftPick}${p.draftTeamAbbr ? ` (${p.draftTeamAbbr})` : ""}` : "Undrafted or not reported"}</Stat>
          <Stat label={<>Rookie season</>}>{p.rookieSeason ?? "n/a"}</Stat>
        </StatGrid>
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
        <Panel id="hist" title={<>Roster history</>} aside={<><span className="label">Every recorded change</span></>}>
          <DataTable caption={<>{p.fullName} roster history</>}>
              <thead><tr><th scope="col">Season</th><th scope="col">Week</th><th scope="col">Team</th><th scope="col">Pos</th><th scope="col">Status</th><th scope="col">Recorded</th></tr></thead>
              <tbody>
                {p.history.map((h, i) => (
                  <tr key={i}>
                    <td className="mono">{h.season}</td>
                    <td className="mono">{h.week || ""}</td>
                    <td><Link href={`/nfl/teams/${h.teamAbbr}`}>{h.teamAbbr}</Link></td>
                    <td>{h.position}{h.depth && h.depth !== h.position ? <span className="dim"> ({h.depth})</span> : null}</td>
                    <td>{STATUS_LABEL[h.status ?? ""] ?? h.status}{h.statusDetail ? <span className="dim mono"> {h.statusDetail}</span> : null}</td>
                    <td className="dim small"><Timestamp date={h.capturedAt} /></td>
                  </tr>
                ))}
              </tbody>
          </DataTable>
          <p className="table-note">{seasons.length} team-season{seasons.length === 1 ? "" : "s"} on record. History starts with the first imported season, so earlier career moves may be missing.</p>
        </Panel>

        <div className="stack">
          <Panel id="ids" title={<>Linked identities</>}>
            <div className="body">
              <p className="dim small" style={{ marginBottom: "0.6rem" }}>The same player across data providers. These links are how stats, fantasy and news sources will join up in later phases.</p>
              <dl className="ids">
                {p.externalIds.map((x) => (
                  <div key={x.provider}><dt>{PROVIDER_LABEL[x.provider] ?? x.provider}</dt><dd className="mono">{x.externalId}</dd></div>
                ))}
              </dl>
            </div>
          </Panel>
          <Panel id="next" title={<>Stats, fantasy and news</>}>
            <div className="body">
              <Unavailable title="Not built yet.">
                Player statistics and news arrive in Phase 2, fantasy profiles and projections in Phase 3.
              </Unavailable>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

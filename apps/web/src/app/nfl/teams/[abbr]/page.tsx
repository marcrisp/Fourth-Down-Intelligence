import Link from "next/link";
import { TeamLogo } from "@/components/TeamMark";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import { Unavailable } from "@/components/Unavailable";
import {
  ROSTER_GROUPS, STATUS_LABEL, getCurrentWeek, getRecords, getTeam, getTeamCoaches, getTeamRoster, getTeamSchedule,
} from "@/data/nfl";
import { formatRecord, formatSplit } from "@/lib/records";
import { Panel, Stat, StatGrid, Timestamp } from "@/components/ui";

export default function TeamPage({ params }: PageProps<"/nfl/teams/[abbr]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading team…</p>}>
        <Team params={params} />
      </Suspense>
    </main>
  );
}

async function Team({ params }: { params: PageProps<"/nfl/teams/[abbr]">["params"] }) {
  const { abbr } = await params;
  const team = await getTeam(abbr);
  if (!team) notFound();
  const current = await getCurrentWeek();
  const season = current?.season ?? new Date().getFullYear();
  const [records, schedule, roster, coachRows] = await Promise.all([
    getRecords(season), getTeamSchedule(team.id, season), getTeamRoster(team.id, season), getTeamCoaches(team.id),
  ]);
  const rec = records.get(team.id);
  const headCoach = coachRows.find((c) => c.season === season);
  const last5 = schedule.filter((g) => g.status === "final").slice(-5);
  const rosterUpdated = roster.reduce<Date | null>((m, r) => (!m || r.captured_at > m ? r.captured_at : m), null);

  return (
    <>
      <div className="team-head" style={{ ["--c" as string]: team.color ?? undefined }}>
        <div className="team-head__id">
          <TeamLogo abbr={team.abbr} color={team.color} size={88} className="team-head__logo" />
          <div>
            <p className="label">{team.division} · {team.conference}</p>
            <h1>{team.name}</h1>
          </div>
        </div>
        <StatGrid>
          <Stat label={<>{season} record</>}>{formatRecord(rec)}</Stat>
          <Stat label={<>Home</>}>{rec ? formatSplit(rec.home) : "0-0"}</Stat>
          <Stat label={<>Away</>}>{rec ? formatSplit(rec.away) : "0-0"}</Stat>
          <Stat label={<>Division</>}>{rec ? formatSplit(rec.division) : "0-0"}</Stat>
          <Stat label={<>Head coach</>}>{headCoach?.name ?? "Not reported"}</Stat>
          <div>
            <dt>Last {last5.length}</dt>
            <dd className="form">
              {last5.length === 0 ? "None" : last5.map((g) => {
                const isHome = g.homeId === team.id;
                const us = isHome ? g.homeScore! : g.awayScore!, them = isHome ? g.awayScore! : g.homeScore!;
                const res = us > them ? "W" : us < them ? "L" : "T";
                return <span key={g.id} className={`form__${res}`} title={`${res} ${us}-${them} vs ${isHome ? g.awayAbbr : g.homeAbbr}`}>{res}</span>;
              })}
            </dd>
          </div>
        </StatGrid>
      </div>

      <div className="grid-2">
        <Panel id="sched" title={<>{season} schedule and results</>}>
          <GameTable games={schedule} records={records} caption={`${team.name} ${season} schedule`} />
        </Panel>

        <div className="stack">
          <Panel id="coach" title={<>Head coaches</>} aside={<><span className="label">From game records</span></>}>
            <div className="body">
              {coachRows.length === 0 ? <p className="muted">No coaching data imported.</p> : (
                <ul className="plain">
                  {coachRows.map((c) => <li key={`${c.season}-${c.name}`}><span className="mono dim">{c.season}</span> {c.name}</li>)}
                </ul>
              )}
              <p className="dim small" style={{ marginTop: "0.75rem" }}>Assistant staff isn&apos;t in the current data source.</p>
            </div>
          </Panel>
          <Panel id="later" title={<>Team stats, news, betting trends, fantasy players</>}>
            <div className="body">
              <Unavailable title="Not built yet.">Team statistics and news arrive in Phase 2, fantasy in Phase 3, betting trends in Phase 4.</Unavailable>
            </div>
          </Panel>
        </div>
      </div>

      <section className="panel" aria-labelledby="roster-h">
        <header>
          <h2 id="roster-h">{season} roster</h2>
          <span className="label">Roster as of <Timestamp date={rosterUpdated} /></span>
        </header>
        {roster.length === 0 ? <div className="body muted">No roster data imported for {season}.</div> : (
          ROSTER_GROUPS.map((grp) => {
            const list = roster.filter((r) => r.status && grp.statuses.includes(r.status));
            if (!list.length) return null;
            return (
              <div key={grp.label} className="scroll-x">
                <table className="table">
                  <caption className="cap">{grp.label} <span className="dim">({list.length})</span></caption>
                  <thead>
                    <tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Pos</th><th scope="col">Depth</th><th scope="col">Status</th><th scope="col">College</th></tr>
                  </thead>
                  <tbody>
                    {list.map((p) => (
                      <tr key={p.player_id}>
                        <td className="mono">{p.jersey_number ?? ""}</td>
                        <th scope="row" style={{ fontWeight: 500 }}><Link href={`/nfl/players/${p.player_id}`}>{p.full_name}</Link></th>
                        <td>{p.position}</td>
                        <td className="dim">{p.depth_chart_position}</td>
                        <td>{STATUS_LABEL[p.status ?? ""] ?? p.status}{p.status_detail ? <span className="dim mono"> {p.status_detail}</span> : null}</td>
                        <td className="dim">{p.college}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })
        )}
        <p className="table-note">Depth column is the depth-chart position listed by the source, not a ranked depth chart. Ranked depth charts arrive in Phase 2.</p>
      </section>
    </>
  );
}

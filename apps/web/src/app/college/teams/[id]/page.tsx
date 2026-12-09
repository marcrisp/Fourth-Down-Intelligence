import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import {
  getCollegeCurrentWeek, getCollegeRecords, getCollegeRoster, getCollegeTeam, getCollegeTeamCoaches, getCollegeTeamSchedule, getRankMap, getSchoolNflAlumni,
} from "@/data/college";
import { formatRecord, formatSplit } from "@/lib/records";
import { formatTimestamp } from "@/lib/time";

export default function Page({ params }: PageProps<"/college/teams/[id]">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading team…</p>}>
        <Team params={params} />
      </Suspense>
    </main>
  );
}

const CLASS = ["", "Freshman", "Sophomore", "Junior", "Senior", "Fifth year", "Sixth year"];
const height = (i: number | null) => (i ? `${Math.floor(i / 12)}′${i % 12}″` : "");

async function Team({ params }: { params: PageProps<"/college/teams/[id]">["params"] }) {
  const { id } = await params;
  const team = await getCollegeTeam(id);
  if (!team) notFound();
  const current = await getCollegeCurrentWeek();
  const season = current?.season ?? new Date().getFullYear();
  const [records, ranks, schedule, roster, coachRows, alumni] = await Promise.all([
    getCollegeRecords(season), getRankMap(season), getCollegeTeamSchedule(team.id, season), getCollegeRoster(team.id, season),
    getCollegeTeamCoaches(team.id), getSchoolNflAlumni(team.name),
  ]);
  const rec = records.get(team.id);
  const rank = ranks.get(team.id);
  const coach = coachRows.find((c) => c.season === season);
  const rosterAt = roster.reduce<Date | null>((m, r) => (!m || r.captured_at > m ? r.captured_at : m), null);
  return (
    <>
      <div className="team-head" style={{ ["--c" as string]: team.color ?? undefined }}>
        <div>
          <p className="label">{team.conference ?? "Independent"} · {team.classification?.toUpperCase() ?? "Non-NCAA opponent"}{team.city ? ` · ${team.city}, ${team.state}` : ""}</p>
          <h1>{rank ? <span className="rank big">{rank}</span> : null}{team.name}{team.nickname ? <span className="muted"> {team.nickname}</span> : null}</h1>
        </div>
        <dl className="facts">
          <div><dt>{season} record</dt><dd>{formatRecord(rec)}</dd></div>
          <div><dt>Conference</dt><dd>{rec ? formatSplit(rec.division) : "0-0"}</dd></div>
          <div><dt>Home / away</dt><dd>{rec ? `${formatSplit(rec.home)} / ${formatSplit(rec.away)}` : "0-0"}</dd></div>
          <div><dt>AP rank</dt><dd>{rank ?? "Unranked"}</dd></div>
          <div><dt>Head coach</dt><dd>{coach?.name ?? "Not reported"}</dd></div>
          <div><dt>Stadium</dt><dd>{team.venueName ?? "Not reported"}</dd></div>
        </dl>
      </div>

      <div className="grid-2">
        <section className="panel" aria-labelledby="sched-h">
          <header><h2 id="sched-h">{season} schedule and results</h2></header>
          <GameTable league="college" games={schedule} records={records} ranks={ranks} caption={`${team.name} ${season} schedule`} showLines={false} />
        </section>
        <div className="stack">
          <section className="panel" aria-labelledby="draft-h">
            <header><h2 id="draft-h">In the NFL</h2><span className="label">Drafted, linked</span></header>
            <div className="body">
              {alumni.length === 0 ? <p className="muted small">No drafted players from {team.name} linked in the imported draft years.</p> : (
                <ul className="plain small">
                  {alumni.map((a) => (
                    <li key={a.nflPlayerId}>
                      <span className="mono dim">{a.draftYear} R{a.draftRound}</span> <Link href={`/nfl/players/${a.nflPlayerId}`}>{a.name}</Link>
                      <span className="dim"> {a.position}{a.draftTeam ? `, ${a.draftTeam}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="dim small" style={{ marginTop: "0.6rem" }}>From CFBD draft records matched to NFL rosters. Undrafted players aren&apos;t linked yet.</p>
            </div>
          </section>
          <section className="panel" aria-labelledby="coach-h">
            <header><h2 id="coach-h">Head coaches</h2></header>
            <div className="body">
              {coachRows.length === 0 ? <p className="muted small">No coaching data.</p> : (
                <ul className="plain small">{coachRows.map((c) => <li key={`${c.season}-${c.name}`}><span className="mono dim">{c.season}</span> {c.name}</li>)}</ul>
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="panel" aria-labelledby="roster-h">
        <header><h2 id="roster-h">{season} roster</h2><span className="label">{roster.length} players · as of {formatTimestamp(rosterAt)}</span></header>
        {roster.length === 0 ? <div className="body muted">No roster imported for {season}.</div> : (
          <div className="scroll-x">
            <table className="table">
              <caption className="vh">{team.name} roster</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Pos</th><th scope="col">Class</th><th scope="col">Ht / Wt</th><th scope="col">Hometown</th></tr></thead>
              <tbody>
                {roster.map((p) => (
                  <tr key={p.player_id}>
                    <td className="mono">{p.jersey_number ?? ""}</td>
                    <th scope="row" style={{ fontWeight: 500 }}>
                      <Link href={`/college/players/${p.player_id}`}>{p.full_name}</Link>
                      {p.nfl_player_id ? <> <Link className="chip chip--accent" href={`/nfl/players/${p.nfl_player_id}`}>NFL</Link></> : null}
                    </th>
                    <td>{p.position}</td>
                    <td>{p.class_year ? CLASS[p.class_year] ?? `Year ${p.class_year}` : ""}</td>
                    <td className="mono dim">{[height(p.height_in), p.weight_lb ? `${p.weight_lb}` : ""].filter(Boolean).join(" / ")}</td>
                    <td className="dim">{p.hometown}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="table-note">Roster as published by CollegeFootballData. Injury status and depth charts aren&apos;t in this source; transfer portal activity arrives in Phase 2.</p>
      </section>
    </>
  );
}

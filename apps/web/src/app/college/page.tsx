import Link from "next/link";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import { PollTable } from "@/components/PollTable";
import { Unavailable } from "@/components/Unavailable";
import { POLL_ORDER, getCollegeCurrentWeek, getCollegeRecords, getCollegeWeekGames, getLatestPolls, getRankMap, type Division } from "@/data/college";
import { COLLEGE_ISSUE_URL, collegeConfigured } from "@/lib/college";

export const metadata = { title: "College football" };

export default function CollegePage({ searchParams }: PageProps<"/college">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading college football…</p>}>
        <College searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function College({ searchParams }: { searchParams: PageProps<"/college">["searchParams"] }) {
  const sp = await searchParams;
  const division: Division = sp.div === "fcs" ? "fcs" : "fbs";
  const pollName = typeof sp.poll === "string" ? sp.poll : undefined;
  const current = await getCollegeCurrentWeek();
  if (!current) {
    return (
      <>
        <div className="page-head"><h1>College football</h1></div>
        <Unavailable title="No college football data imported yet.">
          {collegeConfigured() ? <>Run <code>npm run ingest:college</code> to import it.</> : <>Add a CollegeFootballData key (<a href={COLLEGE_ISSUE_URL}>issue #2</a>).</>}
        </Unavailable>
      </>
    );
  }
  const [polls, records, ranks, games] = await Promise.all([
    getLatestPolls(current.season), getCollegeRecords(current.season), getRankMap(current.season),
    getCollegeWeekGames(current.season, current.week, current.gameType, division),
  ]);
  // FBS view: CFP, AP and Coaches. FCS view: the FCS poll. Division II and III polls are out of scope.
  const available = polls.filter((p) => POLL_ORDER.includes(p.poll) && (division === "fcs" ? p.poll.startsWith("FCS") : !p.poll.startsWith("FCS")));
  const poll = available.find((p) => p.poll === pollName) ?? available[0];
  const upcoming = games.filter((g) => g.status === "scheduled");
  const stage = current.gameType === "POST" ? "Postseason" : `Week ${current.week}`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>College football</h1>
          <p>{current.season} season, {division.toUpperCase()}. Data from CollegeFootballData.</p>
        </div>
        <nav className="filters" aria-label="Division">
          <Link className="btn" href="/college" aria-current={division === "fbs" ? "page" : undefined}>FBS</Link>
          <Link className="btn" href="/college?div=fcs" aria-current={division === "fcs" ? "page" : undefined}>FCS</Link>
          <Link className="btn" href={`/college/standings?div=${division}`}>Standings</Link>
          <Link className="btn" href={`/college/schedule?div=${division}`}>Schedule</Link>
        </nav>
      </div>
      <div className="grid-2">
        <section className="panel" aria-labelledby="games-h">
          <header>
            <h2 id="games-h">{stage}{upcoming.length && upcoming.length < games.length ? " (remaining)" : ""}</h2>
            <Link className="label" href={`/college/schedule?div=${division}&season=${current.season}&week=${current.week}&type=${current.gameType}`}>Full week</Link>
          </header>
          <GameTable league="college" games={upcoming.length ? upcoming : games} records={records} ranks={ranks} caption={`${current.season} ${stage} games`} showLines={false} />
          <p className="table-note">Records include postseason games. Ranks are from the latest AP Top 25 (FCS Coaches Poll for FCS). College lines arrive with Phase 4.</p>
        </section>
        <section className="panel" aria-labelledby="poll-h">
          <header>
            <h2 id="poll-h">Rankings</h2>
            <nav className="filters" aria-label="Poll">
              {available.map((p) => (
                <Link key={p.poll} className="btn small-btn" href={`/college?${division === "fcs" ? "div=fcs&" : ""}poll=${encodeURIComponent(p.poll)}`} aria-current={p.poll === poll?.poll ? "page" : undefined}>
                  {p.poll.replace(" Rankings", "").replace(" Top 25", "")}
                </Link>
              ))}
            </nav>
          </header>
          {poll ? <PollTable release={poll} records={records} /> : <div className="body muted">No poll released yet this season.</div>}
        </section>
      </div>
    </>
  );
}

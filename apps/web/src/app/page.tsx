import Link from "next/link";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import { Unavailable } from "@/components/Unavailable";
import { PollTable } from "@/components/PollTable";
import { getCollegeCurrentWeek, getCollegeRecords, getCollegeWeekGames, getLatestPolls, getRankMap } from "@/data/college";
import { getCurrentWeek, getLatestResultsWeek, getRecords, getWeekGames } from "@/data/nfl";
import { COLLEGE_ISSUE_URL, collegeConfigured } from "@/lib/college";

type League = "all" | "nfl" | "college";
const FILTERS: { id: League; label: string }[] = [
  { id: "all", label: "All football" },
  { id: "nfl", label: "NFL" },
  { id: "college", label: "College" },
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="wrap">
      <div className="page-head">
        <h1>Football dashboard</h1>
        <Suspense fallback={null}>
          <LeagueFilter searchParams={searchParams} />
        </Suspense>
      </div>
      <Suspense fallback={<p className="muted">Loading games…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function leagueOf(searchParams: PageProps<"/">["searchParams"]): Promise<League> {
  const v = (await searchParams).league;
  return v === "nfl" || v === "college" ? v : "all";
}

async function LeagueFilter({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const league = await leagueOf(searchParams);
  return (
    <nav className="filters" aria-label="League filter">
      {FILTERS.map((f) => (
        <Link key={f.id} className="btn" href={f.id === "all" ? "/" : `/?league=${f.id}`} aria-current={league === f.id ? "page" : undefined}>
          {f.label}
        </Link>
      ))}
    </nav>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const league = await leagueOf(searchParams);
  const showNfl = league !== "college";
  const showCollege = league !== "nfl";
  return (
    <>
      {showNfl && <NflDashboard />}
      {showCollege && <CollegeDashboard />}
      <section className="grid-3" aria-label="Sections arriving in later phases">
        <Later title="Trending news" phase="Phase 2">News aggregation with sources, timestamps and player links.</Later>
        <Later title="Trending players" phase="Phase 3">Projection, snap-share and ownership movers.</Later>
        <Later title="Trending fantasy players" phase="Phase 3">Most added and dropped, from aggregate ownership data.</Later>
      </section>
    </>
  );
}

async function NflDashboard() {
  const current = await getCurrentWeek();
  if (!current) {
    return <Unavailable title="No NFL games imported yet.">Run <code>npm run ingest:nfl</code> to import schedules.</Unavailable>;
  }
  const [games, records, resultsWeek] = await Promise.all([
    getWeekGames(current.season, current.week, current.gameType),
    getRecords(current.season),
    getLatestResultsWeek(current.season),
  ]);
  const upcoming = games.filter((g) => g.status === "scheduled");
  const results = resultsWeek !== null && resultsWeek !== current.week ? await getWeekGames(current.season, resultsWeek) : games.filter((g) => g.status === "final");
  return (
    <div className="grid-2">
      <section className="panel" aria-labelledby="up-h">
        <header>
          <h2 id="up-h">NFL · {current.season} Week {current.week}{upcoming.length < games.length ? " (remaining)" : ""}</h2>
          <Link href={`/nfl/schedule?season=${current.season}&week=${current.week}`} className="label">Full schedule</Link>
        </header>
        <GameTable games={upcoming.length ? upcoming : games} records={records} caption={`${current.season} week ${current.week} games`} />
        <p className="table-note">
          Records are regular-season finals. Lines are as published in the nflverse schedules dataset, not a live sportsbook
          feed; line shopping and movement arrive in Phase 4.
        </p>
      </section>
      <section className="panel" aria-labelledby="res-h">
        <header>
          <h2 id="res-h">Latest results{resultsWeek !== null ? ` · Week ${resultsWeek}` : ""}</h2>
        </header>
        {results.length ? <GameTable games={results} records={records} caption="Latest results" showLines={false} /> : <div className="body muted">No completed games yet this season.</div>}
      </section>
    </div>
  );
}

function Later({ title, phase, children }: { title: string; phase: string; children: React.ReactNode }) {
  return (
    <div className="panel later">
      <header><h2>{title}</h2><span className="chip">{phase}</span></header>
      <div className="body muted">{children} Not built yet, so nothing is shown.</div>
    </div>
  );
}

async function CollegeDashboard() {
  const current = await getCollegeCurrentWeek();
  if (!current) {
    return (
      <section className="panel" aria-labelledby="cfb-h">
        <header><h2 id="cfb-h">College football</h2></header>
        <div className="body">
          <Unavailable title="No college football data imported yet.">
            {collegeConfigured() ? <>Run <code>npm run ingest:college</code>.</> : <>It needs a CollegeFootballData API key (<a href={COLLEGE_ISSUE_URL}>issue #2</a>).</>}
          </Unavailable>
        </div>
      </section>
    );
  }
  const [games, records, ranks, polls] = await Promise.all([
    getCollegeWeekGames(current.season, current.week, current.gameType, "fbs"),
    getCollegeRecords(current.season), getRankMap(current.season), getLatestPolls(current.season),
  ]);
  // Lead with ranked matchups so the busiest Saturdays stay readable.
  const upcoming = games.filter((g) => g.status === "scheduled");
  const list = (upcoming.length ? upcoming : games)
    .map((g) => ({ g, best: Math.min(ranks.get(g.homeId) ?? 99, ranks.get(g.awayId) ?? 99) }))
    .sort((a, b) => a.best - b.best)
    .slice(0, 12)
    .map((x) => x.g);
  const poll = polls.find((p) => p.poll === "Playoff Committee Rankings") ?? polls.find((p) => p.poll === "AP Top 25");
  const stage = current.gameType === "POST" ? "Postseason" : `Week ${current.week}`;
  return (
    <div className="grid-2">
      <section className="panel" aria-labelledby="cfb-h">
        <header>
          <h2 id="cfb-h">College · {current.season} {stage}</h2>
          <Link href="/college/schedule" className="label">All FBS games ({games.length})</Link>
        </header>
        <GameTable league="college" games={list} records={records} ranks={ranks} caption={`College ${stage} games`} showLines={false} />
        <p className="table-note">Ranked matchups first. Data from CollegeFootballData; not a live feed on the current tier.</p>
      </section>
      <section className="panel" aria-labelledby="poll-dash-h">
        <header><h2 id="poll-dash-h">{poll?.poll ?? "Rankings"}</h2><Link href="/college" className="label">All polls</Link></header>
        {poll ? <PollTable release={poll} records={records} limit={10} /> : <div className="body muted">No poll released yet.</div>}
      </section>
    </div>
  );
}

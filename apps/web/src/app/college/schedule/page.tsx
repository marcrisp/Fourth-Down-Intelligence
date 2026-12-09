import Link from "next/link";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import { getCollegeCurrentWeek, getCollegeRecords, getCollegeSeasons, getCollegeWeekGames, getCollegeWeeks, getRankMap, type Division } from "@/data/college";
import { Panel } from "@/components/ui";

export const metadata = { title: "College schedule" };

export default function Page({ searchParams }: PageProps<"/college/schedule">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading schedule…</p>}>
        <Schedule searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Schedule({ searchParams }: { searchParams: PageProps<"/college/schedule">["searchParams"] }) {
  const sp = await searchParams;
  const division: Division = sp.div === "fcs" ? "fcs" : "fbs";
  const current = await getCollegeCurrentWeek();
  if (!current) return <p className="muted">No college data imported yet.</p>;
  const seasons = await getCollegeSeasons();
  const season = seasons.includes(Number(sp.season)) ? Number(sp.season) : current.season;
  const weeks = await getCollegeWeeks(season);
  const type = sp.type === "POST" ? "POST" : sp.type === "REG" ? "REG" : season === current.season ? current.gameType : "REG";
  const requested = Number(sp.week);
  const valid = weeks.filter((w) => w.gameType === type);
  const week = valid.some((w) => w.week === requested) ? requested : season === current.season && type === current.gameType ? current.week : valid[0]?.week ?? 1;
  const [games, records, ranks] = await Promise.all([getCollegeWeekGames(season, week, type, division), getCollegeRecords(season), getRankMap(season)]);
  const q = (o: Record<string, string | number>) => `/college/schedule?${new URLSearchParams({ div: division, season: String(season), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) })}`;
  return (
    <>
      <div className="page-head">
        <h1>{season} {division.toUpperCase()} schedule</h1>
        <nav className="filters" aria-label="Season and division">
          {seasons.map((s) => <Link key={s} className="btn" href={`/college/schedule?div=${division}&season=${s}`} aria-current={s === season ? "page" : undefined}>{s}</Link>)}
          <Link className="btn" href={`/college/schedule?div=${division === "fbs" ? "fcs" : "fbs"}&season=${season}`}>{division === "fbs" ? "FCS" : "FBS"}</Link>
        </nav>
      </div>
      <nav className="filters weeks" aria-label="Week">
        {weeks.map((w) => (
          <Link key={`${w.gameType}-${w.week}`} className="btn" href={q({ type: w.gameType, week: w.week })} aria-current={w.week === week && w.gameType === type ? "page" : undefined}>
            {w.gameType === "POST" ? `Post ${w.week}` : `Wk ${w.week}`}
          </Link>
        ))}
      </nav>
      <Panel label="Games">
        <GameTable league="college" games={games} records={records} ranks={ranks} caption={`${season} week ${week}`} showLines={false} />
        <p className="table-note">Kickoff times are Eastern. Games involving at least one {division.toUpperCase()} team.</p>
      </Panel>
    </>
  );
}

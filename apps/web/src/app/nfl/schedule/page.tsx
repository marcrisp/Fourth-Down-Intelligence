import Link from "next/link";
import { Suspense } from "react";
import { GameTable } from "@/components/GameTable";
import { getCurrentWeek, getRecords, getSeasons, getWeekGames, getWeeks } from "@/data/nfl";

export const metadata = { title: "NFL schedule" };

export default function SchedulePage({ searchParams }: PageProps<"/nfl/schedule">) {
  return (
    <main className="wrap">
      <Suspense fallback={<p className="muted">Loading schedule…</p>}>
        <Schedule searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const WEEK_LABEL: Record<string, string> = { WC: "Wild Card", DIV: "Divisional", CON: "Conference", SB: "Super Bowl" };

async function Schedule({ searchParams }: { searchParams: PageProps<"/nfl/schedule">["searchParams"] }) {
  const sp = await searchParams;
  const current = await getCurrentWeek();
  if (!current) return <p className="muted">No NFL data imported yet.</p>;
  const seasons = await getSeasons();
  const season = seasons.includes(Number(sp.season)) ? Number(sp.season) : current.season;
  const weeks = await getWeeks(season);
  const requested = Number(sp.week);
  const week = weeks.some((w) => w.week === requested) ? requested : season === current.season ? current.week : weeks[0]?.week ?? 1;
  const [games, records] = await Promise.all([getWeekGames(season, week), getRecords(season)]);
  return (
    <>
      <div className="page-head">
        <h1>{season} NFL schedule</h1>
        <nav className="filters" aria-label="Season">
          {seasons.map((s) => (
            <Link key={s} className="btn" href={`/nfl/schedule?season=${s}`} aria-current={s === season ? "page" : undefined}>{s}</Link>
          ))}
        </nav>
      </div>
      <nav className="filters weeks" aria-label="Week">
        {weeks.map((w) => (
          <Link key={`${w.week}-${w.gameType}`} className="btn" href={`/nfl/schedule?season=${season}&week=${w.week}`} aria-current={w.week === week ? "page" : undefined}>
            {WEEK_LABEL[w.gameType] ?? `Wk ${w.week}`}
          </Link>
        ))}
      </nav>
      <section className="panel" aria-label={`Week ${week} games`}>
        <GameTable games={games} records={records} caption={`${season} week ${week}`} />
        <p className="table-note">Kickoff times are Eastern. Lines are as published in the nflverse schedules dataset, not a live feed.</p>
      </section>
    </>
  );
}

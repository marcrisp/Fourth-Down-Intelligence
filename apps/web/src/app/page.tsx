import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { BrandShield, Icon } from "@/components/brand";
import { Headlines, type Headline } from "@/components/home/Headlines";
import { HomeSection } from "@/components/home/HomeSection";
import { Hubs, type Hub } from "@/components/home/Hubs";
import { ScoreStrip, type StripLeague } from "@/components/home/ScoreStrip";
import { SectionError } from "@/components/home/SectionError";
import { FilmRoom } from "@/components/home/FilmRoom";
import { Videos } from "@/components/home/Videos";
import { getChannelVideos } from "@/data/videos";
import { pickHot } from "@/lib/videos";
import { NAV } from "@/components/SiteHeader";
import { TeamName } from "@/components/TeamName";
import { Unavailable } from "@/components/Unavailable";
import { getCollegeCurrentWeek, getCollegeWeekGames, getCollegeWeeks, getLatestPolls, getPreviousPoll, rankMapFrom } from "@/data/college";
import { getCurrentWeek, getLatestResultsWeek, getPlayerCounts, getRecords, getWeekGames } from "@/data/nfl";
import { closeFinishes, newestRelease, pollMovers, releaseLabel, stageLabel, topRankedMatchup, upsets } from "@/lib/headlines";
import { COLLEGE_ISSUE_URL, collegeConfigured } from "@/lib/college";
import { PHOTOS } from "@/lib/media";
import { kickoffParts } from "@/lib/time";

type League = "all" | "nfl" | "college";
type Params = PageProps<"/">["searchParams"];
const FILTERS: { id: League; label: string }[] = [
  { id: "all", label: "All football" },
  { id: "nfl", label: "NFL" },
  { id: "college", label: "College" },
];

/**
 * The homepage shows what we have and sends people into the hubs; full tables live on the hub pages.
 * Top to bottom: this week's games, hero, headlines, hubs, coming next. Each data section has its own
 * error boundary, so one failed query blanks that section only and the hero and search stay usable.
 */
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="wrap home">
      {/* A ticker, not a titled section: the page's first heading is the hero h1. */}
      <section id="this-week" className="home-week" aria-label="This week's games">
        <p className="home-week__label" aria-hidden="true"><span className="home-down">1st & 10</span> · This week</p>
        <SectionError what="This week's games">
          <Suspense fallback={<div className="strip strip--loading" aria-hidden="true" />}>
            <ThisWeek searchParams={searchParams} />
          </Suspense>
        </SectionError>
      </section>

      <div className="home-hero">
        <div className="home-hero__photo" aria-hidden="true">
          <Image src={PHOTOS.heroNightGame.src} alt="" fill preload sizes="100vw" />
        </div>
        <div className="home-hero__title">
          <BrandShield className="home-hero__emblem" />
          <h1>This week in football</h1>
        </div>
        <SectionError what="The current season">
          <Suspense fallback={<p className="home-hero__weeks">&nbsp;</p>}>
            <HeroWeeks searchParams={searchParams} />
          </Suspense>
        </SectionError>
        <div className="home-hero__actions">
          <form action="/search" className="search home-hero__search" role="search" aria-label="Player search">
            <label htmlFor="hero-q" className="vh">Search players</label>
            <input id="hero-q" name="q" type="search" placeholder="Search NFL and college players" autoComplete="off" minLength={2} />
            <button type="submit" className="btn btn--primary">Search</button>
          </form>
          <Suspense fallback={null}>
            <LeagueFilter searchParams={searchParams} />
          </Suspense>
        </div>
      </div>

      <HomeSection id="headlines" down="2nd & 7" title="Headlines">
        <SectionError what="Headlines">
          <Suspense fallback={<div className="home-loading" aria-hidden="true" />}>
            <HeadlinesData searchParams={searchParams} />
          </Suspense>
        </SectionError>
      </HomeSection>

      <HomeSection id="watch" down="3rd & 7" title="Watch: this week's breakdowns" href="#film-room" linkText="All channels">
        <SectionError what="Breakdown videos">
          <Suspense fallback={<div className="videos-loading" aria-hidden="true" />}>
            <WatchData searchParams={searchParams} />
          </Suspense>
        </SectionError>
      </HomeSection>

      <HomeSection id="hubs" down="3rd & 3" title="Explore">
        <SectionError what="Section counts">
          <Suspense fallback={<div className="hubs-loading" aria-hidden="true" />}>
            <HubsData />
          </Suspense>
        </SectionError>
      </HomeSection>

      <HomeSection id="film-room" down="4th & 2" title="Film room">
        <Suspense fallback={null}>
          <FilmRoomFor searchParams={searchParams} />
        </Suspense>
      </HomeSection>

      <HomeSection id="coming-next" down="4th & 1" title="Coming next" href="/status" linkText="Data status">
        <ul className="coming">
          {NAV.filter((n) => n.phase).map((n) => (
            <li key={n.label}><Icon name={n.icon} />{n.label} <span className="nav__phase">{n.phase}</span></li>
          ))}
        </ul>
      </HomeSection>
    </main>
  );
}

async function leagueOf(searchParams: Params): Promise<League> {
  const v = (await searchParams).league;
  return v === "nfl" || v === "college" ? v : "all";
}

async function LeagueFilter({ searchParams }: { searchParams: Params }) {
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

/* ---- data: one cached loader per league, shared by every section of a request ---- */

const loadNfl = cache(async () => {
  const current = await getCurrentWeek();
  if (!current) return null;
  const [games, records, resultsWeek] = await Promise.all([
    getWeekGames(current.season, current.week, current.gameType),
    getRecords(current.season),
    getLatestResultsWeek(current.season),
  ]);
  const results = resultsWeek !== null && resultsWeek !== current.week ? await getWeekGames(current.season, resultsWeek) : games;
  return { current, games, teams: records.size, stage: stageLabel(current.gameType, current.week), results: results.filter((g) => g.status === "final") };
});

const loadCollege = cache(async () => {
  const current = await getCollegeCurrentWeek();
  if (!current) return null;
  const [games, polls] = await Promise.all([
    getCollegeWeekGames(current.season, current.week, current.gameType, "fbs"),
    getLatestPolls(current.season),
  ]);
  // Rankings and movers follow the newest release; headline ranks are AP only, so they can say so.
  const poll = newestRelease(polls, ["Playoff Committee Rankings", "AP Top 25"]);
  const [previousPoll, results] = await Promise.all([poll ? getPreviousPoll(poll) : null, lastResults(current, games)]);
  const ranks = rankMapFrom(polls);
  // The strip leads with ranked matchups so busy Saturdays stay readable, then reads in kickoff order.
  const featured = [...games]
    .map((g) => ({ g, best: Math.min(ranks.get(g.homeId) ?? 99, ranks.get(g.awayId) ?? 99) }))
    .sort((a, b) => a.best - b.best)
    .slice(0, 12)
    .map((x) => x.g)
    .sort((a, b) => (a.kickoffAt?.getTime() ?? Infinity) - (b.kickoffAt?.getTime() ?? Infinity));
  return { current, games, featured, ranks, apRanks: rankMapFrom(polls, ["AP Top 25"]), poll, previousPoll, results, stage: stageLabel(current.gameType, current.week) };
});

/** Last week's college finals: this week's once games are played, else the week before (the last regular week in bowl season). */
async function lastResults(current: { season: number; week: number; gameType: string }, games: Awaited<ReturnType<typeof getCollegeWeekGames>>) {
  const finals = games.filter((g) => g.status === "final");
  if (finals.length) return finals;
  let week = current.week - 1;
  if (current.gameType !== "REG") week = Math.max(0, ...(await getCollegeWeeks(current.season)).filter((w) => w.gameType === "REG").map((w) => w.week));
  if (week < 1) return [];
  return (await getCollegeWeekGames(current.season, week, "REG", "fbs")).filter((g) => g.status === "final");
}

const loadPlayers = cache(getPlayerCounts);

type Nfl = Awaited<ReturnType<typeof loadNfl>>;
type College = Awaited<ReturnType<typeof loadCollege>>;
type NflGame = NonNullable<Nfl>["results"][number];

/** Only the leagues the switch shows are queried, so a filtered view never waits on (or fails with) the other league. */
async function loadFor(searchParams: Params) {
  const league = await leagueOf(searchParams);
  const [nfl, college] = await Promise.all([league !== "college" ? loadNfl() : null, league !== "nfl" ? loadCollege() : null]);
  return { league, nfl, college };
}

/* ---- 1st & 10: this week's games ---- */

async function ThisWeek({ searchParams }: { searchParams: Params }) {
  const { league, nfl, college } = await loadFor(searchParams);
  const leagues: StripLeague[] = [];
  if (nfl?.games.length) {
    leagues.push({ league: "nfl", label: `NFL · ${nfl.stage}`, games: nfl.games, more: { href: `/nfl/schedule?season=${nfl.current.season}&week=${nfl.current.week}`, text: "Full NFL schedule" } });
  }
  if (college?.featured.length) {
    leagues.push({
      league: "college", label: `College · ${college.stage}`, games: college.featured, ranks: college.ranks,
      more: { href: "/college/schedule", text: `All FBS games (${college.games.length})` },
    });
  }
  const missing = [league !== "college" && !nfl?.games.length ? "NFL" : null, league !== "nfl" && !college?.featured.length ? "college" : null].filter(Boolean);
  if (!leagues.length) {
    return (
      <Unavailable title="No games imported for this week yet.">
        {league !== "college" ? <>Run <code>npm run ingest:nfl</code> for NFL schedules. </> : null}
        {league !== "nfl" ? (collegeConfigured() ? <>Run <code>npm run ingest:college</code> for college games.</> : <>College needs a CollegeFootballData API key (<a href={COLLEGE_ISSUE_URL}>issue #2</a>).</>) : null}
      </Unavailable>
    );
  }
  return (
    <>
      <ScoreStrip leagues={leagues} />
      {missing.length ? <p className="muted home-note">No {missing.join(" or ")} games imported for this week.</p> : null}
    </>
  );
}

/* ---- hero: real season and week ---- */

async function HeroWeeks({ searchParams }: { searchParams: Params }) {
  const { league, nfl, college } = await loadFor(searchParams);
  const parts = [
    league !== "college" ? (nfl ? `NFL ${nfl.current.season} · ${nfl.stage}` : "No NFL season imported") : null,
    league !== "nfl" ? (college ? `College ${college.current.season} · ${college.stage}` : "No college season imported") : null,
  ].filter((p): p is string => p !== null);
  return <p className="home-hero__weeks">{parts.map((p) => <span key={p}>{p}</span>)}</p>;
}

/* ---- 2nd & 7: headlines ---- */

async function HeadlinesData({ searchParams }: { searchParams: Params }) {
  const { nfl, college } = await loadFor(searchParams);
  const items = headlines(nfl, college);
  return (
    <>
      {items.length ? null : <Unavailable title="No results or polls to report yet.">Headlines appear once games are final or a poll is released.</Unavailable>}
      <Headlines items={items} />
    </>
  );
}

const pts = (n: number) => `${n} point${n === 1 ? "" : "s"}`;
const spread = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const nflName = (g: NflGame, side: "home" | "away") => (side === "home" ? g.homeNick ?? g.homeName : g.awayNick ?? g.awayName);
/** An NFL team named in a headline: its colour and its own face. */
const nflTeam = (g: NflGame, side: "home" | "away") => (
  <TeamName display name={nflName(g, side)} color={side === "home" ? g.homeColor : g.awayColor} abbr={side === "home" ? g.homeAbbr : g.awayAbbr} />
);

/** Headlines from real results, lines and polls only, one of each kind before a second close finish. Four at most. */
function headlines(nfl: Nfl, college: College): Headline[] {
  const out: Headline[] = [];

  const upset = nfl ? upsets(nfl.results)[0] : undefined;
  if (upset) {
    const g = upset.game;
    const loser = upset.winner === "home" ? "away" : "home";
    const [ws, ls] = upset.winner === "home" ? [g.homeScore, g.awayScore] : [g.awayScore, g.homeScore];
    out.push({
      key: `upset-${g.id}`, kind: `Upset · NFL ${stageLabel(g.gameType, g.week)}`, href: `/nfl/games/${g.slug}`,
      team: upset.winner === "home" ? g.homeAbbr : g.awayAbbr,
      title: <>{nflTeam(g, upset.winner)} beat the {nflTeam(g, loser)} {ws}–{ls}</>,
      detail: `Won as ${spread(upset.spread)}-point underdogs on the published line.`,
    });
  }

  const matchup = college ? topRankedMatchup(college.games, college.apRanks) : null;
  if (college && matchup) {
    const g = matchup.game;
    const when = kickoffParts(g.kickoffAt, !!g.kickoffTbd);
    out.push({
      key: `matchup-${g.id}`, kind: `Top-ranked matchup · College ${college.stage}`, href: `/college/games/${g.slug}`,
      title: <>No. {matchup.awayRank} <TeamName display name={g.awayName} color={g.awayColor} /> {g.neutralSite ? "vs" : "at"} No. {matchup.homeRank} <TeamName display name={g.homeName} color={g.homeColor} /></>,
      detail: `${when.day}, ${when.time}. Ranks from the latest AP Top 25.`,
    });
  }

  if (college?.poll && college.previousPoll) {
    const { poll, previousPoll } = college;
    const { risers, fallers } = pollMovers(poll.entries, previousPoll.entries);
    const teams = new Map([...previousPoll.entries, ...poll.entries].map((e) => [e.teamId, e]));
    const move = (m: (typeof risers)[number]) => {
      const t = teams.get(m.teamId);
      const name = <TeamName display name={t?.school} color={t?.color} />;
      return m.from === null ? <>{name} enters at No. {m.to}</> : m.to === null ? <>{name} drops out from No. {m.from}</> : <>{name} No. {m.from} → No. {m.to}</>;
    };
    const lines = [
      ...risers.slice(0, 2).map((m) => ({ key: `up-${m.teamId}`, text: move(m), tone: "up" as const })),
      ...fallers.slice(0, 2).map((m) => ({ key: `down-${m.teamId}`, text: move(m), tone: "down" as const })),
    ];
    if (lines.length) {
      const rel = releaseLabel(poll);
      out.push({
        key: "movers", kind: `Poll movers · ${poll.poll}`, href: "/college", lines,
        title: "Who jumped, who fell",
        detail: `${rel[0].toUpperCase()}${rel.slice(1)} release against ${releaseLabel(previousPoll)}.`,
      });
    }
  }

  const close = [
    ...(nfl ? closeFinishes(nfl.results).filter((c) => c.game.id !== upset?.game.id).slice(0, 1).map((c) => ({ ...c, league: "nfl" as const })) : []),
    ...(college ? closeFinishes(college.results).slice(0, 1).map((c) => ({ ...c, league: "college" as const })) : []),
  ];
  for (const c of close) {
    const g = c.game;
    const homeWon = g.homeScore! > g.awayScore!;
    const name = (side: "home" | "away") => (c.league === "nfl"
      ? nflTeam(g as NflGame, side)
      : <TeamName display name={side === "home" ? g.homeName : g.awayName} color={side === "home" ? g.homeColor : g.awayColor} />);
    const [w, l] = homeWon ? (["home", "away"] as const) : (["away", "home"] as const);
    const [ws, ls] = homeWon ? [g.homeScore, g.awayScore] : [g.awayScore, g.homeScore];
    out.push({
      key: `close-${c.league}-${g.id}`,
      kind: `Close finish · ${c.league === "nfl" ? "NFL" : "College"} ${stageLabel(g.gameType, g.week)}`,
      href: c.league === "nfl" ? `/nfl/games/${g.slug}` : `/college/games/${g.slug}`,
      team: c.league === "nfl" ? (homeWon ? g.homeAbbr : g.awayAbbr) : undefined,
      title: c.margin === 0 ? <>{name("away")} and {name("home")} tied {ws}–{ls}</> : <>{name(w)} edged {name(l)} {ws}–{ls}</>,
      detail: c.margin === 0 ? "Ended level." : `Decided by ${pts(c.margin)}${g.overtime ? " in overtime" : ""}.`,
    });
  }
  // Four cards at most, so the grid always closes (see .headlines in globals.css).
  return out.slice(0, 4);
}

/* ---- 3rd & 7: this week's most-watched breakdowns from the film-room channels ---- */

async function WatchData({ searchParams }: { searchParams: Params }) {
  const league = await leagueOf(searchParams);
  await connection();
  const now = new Date();
  const all = (await getChannelVideos()).filter((v) => league === "all" || v.league === league);
  const { videos, thisWeek } = pickHot(all, now);
  if (!videos.length) {
    return <Unavailable title="No new breakdown videos in the last three weeks.">The channels in the film room below are still worth a look.</Unavailable>;
  }
  return (
    <>
      {thisWeek ? null : <p className="muted home-note">Few new videos this week, so these are the most watched from the last three weeks.</p>}
      <Videos videos={videos} now={now} />
    </>
  );
}

/* ---- 4th & 2: film room (follows the league switch) ---- */

async function FilmRoomFor({ searchParams }: { searchParams: Params }) {
  return <FilmRoom league={await leagueOf(searchParams)} />;
}

/* ---- 3rd & 3: hubs ---- */

/** Hub facts cover both leagues whatever the switch says: the hubs are the site's navigation. */
async function HubsData() {
  const [nfl, college, players] = await Promise.all([loadNfl(), loadCollege(), loadPlayers()]);
  return <Hubs hubs={hubs(nfl, college, players)} />;
}

function hubs(nfl: Nfl, college: College, players: { nfl: number; college: number }): Hub[] {
  const n = (x: number) => x.toLocaleString("en-US");
  const games = (x: number, what: string) => `${n(x)} ${what} game${x === 1 ? "" : "s"}`;
  const playerTotal = players.nfl + players.college;
  return [
    { title: "NFL", href: "/nfl", icon: "football", fact: nfl ? `${nfl.teams} teams · ${nfl.stage}` : null, blurb: "Divisions, teams, rosters and games.", photo: PHOTOS.heroNightGame.src },
    { title: "College", href: "/college", icon: "football", fact: college ? `${games(college.games.length, "FBS")} · ${college.stage}` : null, blurb: "FBS and FCS polls, teams and games.", photo: PHOTOS.goalPostSunrise.src },
    {
      title: "Schedule", href: nfl ? `/nfl/schedule?season=${nfl.current.season}&week=${nfl.current.week}` : "/college/schedule", icon: "live",
      fact: nfl ? `${games(nfl.games.length, "NFL")} · ${nfl.stage}` : college ? games(college.games.length, "FBS") : null,
      blurb: "Kickoffs, results and published lines.", photo: PHOTOS.nightStadium.src,
    },
    { title: "Standings", href: "/college/standings", icon: "analytics", fact: college ? `${college.current.season} FBS conferences` : null, blurb: "Conference tables with overall records.", photo: PHOTOS.fiftyYardLine.src },
    {
      title: "Rankings", href: "/college", icon: "watchlist",
      fact: college?.poll?.entries[0] ? <>No. 1 <TeamName display name={college.poll.entries[0].school} color={college.poll.entries[0].color} /></> : null,
      blurb: college?.poll ? `${college.poll.poll}, ${releaseLabel(college.poll)}.` : "AP, Coaches and Playoff Committee polls.", photo: PHOTOS.lightTowersSunset.src,
    },
    { title: "Players", href: "/search", icon: "fantasy", fact: playerTotal ? `${n(playerTotal)} players` : null, blurb: "Search NFL and college careers, linked.", photo: PHOTOS.nightSideline.src },
  ];
}

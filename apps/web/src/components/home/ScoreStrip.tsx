import Link from "next/link";
import { TeamHelmet } from "@/components/TeamMark";
import { TeamName } from "@/components/TeamName";
import { kickoffParts } from "@/lib/time";

/** The fields a scoreboard card reads; NFL and college game rows both carry them. */
export interface StripGame {
  id: number;
  slug: string;
  status: string;
  kickoffAt: Date | null;
  kickoffTbd?: boolean | null;
  neutralSite: boolean | null;
  overtime: boolean | null;
  homeAbbr?: string | null; awayAbbr?: string | null; homeColor?: string | null; awayColor?: string | null;
  homeId: number; homeName: string; homeNick: string | null; homeScore: number | null;
  awayId: number; awayName: string; awayNick: string | null; awayScore: number | null;
}

export interface StripLeague { league: "nfl" | "college"; label: string; games: StripGame[]; ranks?: Map<number, number>; more?: { href: string; text: string } }

/**
 * THIS WEEK banner: one scoreboard card per game, in a strip that scrolls sideways with snap points.
 * Server-rendered links only; no script, so it works with keyboard and without JS.
 */
export function ScoreStrip({ leagues }: { leagues: StripLeague[] }) {
  const cards = leagues.flatMap((l) => l.games.map((g) => ({ l, g })));
  return (
    <ul className="strip" aria-label="This week's games">
      {cards.map(({ l, g }) => <ScoreCard key={`${l.league}-${g.id}`} league={l} game={g} />)}
      {leagues.map((l) => (l.more ? (
        <li key={`${l.league}-more`} className="strip__item">
          <Link className="strip__card strip__more" href={l.more.href}>{l.more.text} <span aria-hidden="true">→</span></Link>
        </li>
      ) : null))}
    </ul>
  );
}

function ScoreCard({ league, game: g }: { league: StripLeague; game: StripGame }) {
  const final = g.status === "final" && g.homeScore !== null && g.awayScore !== null;
  const when = kickoffParts(g.kickoffAt, !!g.kickoffTbd);
  const name = (full: string, nick: string | null) => (league.league === "nfl" ? nick ?? full : full);
  const row = (id: number, abbr: string | null | undefined, color: string | null | undefined, full: string, nick: string | null, score: number | null, won: boolean) => {
    const rank = league.ranks?.get(id);
    return (
      <span className={`strip__team${final && won ? " is-won" : ""}`}>
        {league.league === "nfl" ? <TeamHelmet abbr={abbr} size={22} /> : rank ? <span className="strip__rank">{rank}</span> : null}
        <span className="strip__name"><TeamName name={name(full, nick)} color={color} /></span>
        {final ? <span className="strip__score">{score}</span> : null}
      </span>
    );
  };
  const ranked = (id: number, full: string, nick: string | null) => `${league.ranks?.get(id) ? `No. ${league.ranks.get(id)} ` : ""}${name(full, nick)}`;
  const away = ranked(g.awayId, g.awayName, g.awayNick);
  const home = ranked(g.homeId, g.homeName, g.homeNick);
  const result = final ? `final${g.overtime ? " in overtime" : ""}, ${g.awayScore} to ${g.homeScore}` : `${when.day} ${when.time}`;
  const label = `${league.label}: ${away} ${g.neutralSite ? "vs" : "at"} ${home}, ${result}`;
  return (
    <li className="strip__item">
      <Link className="strip__card" href={league.league === "nfl" ? `/nfl/games/${g.slug}` : `/college/games/${g.slug}`} aria-label={label}>
        <span className="strip__meta" aria-hidden="true">
          <span>{league.label}</span>
          <span className={final ? "strip__final" : undefined}>{final ? (g.overtime ? "Final/OT" : "Final") : when.day}</span>
        </span>
        <span className="strip__teams" aria-hidden="true">
          {row(g.awayId, g.awayAbbr, g.awayColor, g.awayName, g.awayNick, g.awayScore, final && g.awayScore! > g.homeScore!)}
          {row(g.homeId, g.homeAbbr, g.homeColor, g.homeName, g.homeNick, g.homeScore, final && g.homeScore! > g.awayScore!)}
        </span>
        {final ? null : <span className="strip__time" aria-hidden="true">{when.time}</span>}
      </Link>
    </li>
  );
}

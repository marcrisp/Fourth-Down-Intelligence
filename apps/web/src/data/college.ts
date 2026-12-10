/**
 * Read side for college football pages (CollegeFootballData). Like the NFL
 * queries, every function waits for a request so pages show current data.
 */
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { connection } from "next/server";
import { db } from "@/db/client";
import { conferences, games, gameSnapshots, ingestRuns, playerExternalIds, playerLinks, players, rosterSnapshots, teamCoachSeasons, coaches, teams } from "@/db/schema";
import { computeRecords, type TeamRecord } from "@/lib/records";

const LEAGUE = "NCAAF";
const home = alias(teams, "home");
const away = alias(teams, "away");
export type Division = "fbs" | "fcs";

/** Teams use the CFBD id in URLs; it is stored as the team's abbr "cfbd-<id>". */
export const cfbdId = (abbr: string) => abbr.replace(/^cfbd-/, "");

export const POLL_ORDER = ["Playoff Committee Rankings", "AP Top 25", "Coaches Poll", "FCS Coaches Poll"];

export async function getCollegeFreshness() {
  await connection();
  const [ok] = await db()
    .select({ finishedAt: ingestRuns.finishedAt })
    .from(ingestRuns)
    .where(and(eq(ingestRuns.sourceKey, "cfbd"), sql`${ingestRuns.dataset} LIKE 'games:%'`, inArray(ingestRuns.status, ["success", "unchanged"])))
    .orderBy(desc(ingestRuns.startedAt))
    .limit(1);
  return { hasData: !!ok, lastSuccessAt: ok?.finishedAt ?? null };
}

export async function getCollegeCurrentWeek(): Promise<{ season: number; week: number; gameType: string } | null> {
  await connection();
  const [latest] = await db().select({ season: sql<number>`max(${games.season})` }).from(games).where(eq(games.league, LEAGUE));
  if (!latest?.season) return null;
  const [next] = await db()
    .select({ week: games.week, gameType: games.gameType })
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .where(and(eq(games.league, LEAGUE), eq(games.season, latest.season), eq(games.status, "scheduled"), eq(home.classification, "fbs")))
    .orderBy(asc(games.kickoffAt))
    .limit(1);
  if (next) return { season: latest.season, ...next };
  const [last] = await db()
    .select({ week: games.week, gameType: games.gameType })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, latest.season)))
    .orderBy(desc(games.kickoffAt))
    .limit(1);
  return { season: latest.season, ...last };
}

export async function getCollegeSeasons(): Promise<number[]> {
  await connection();
  const rows = await db().selectDistinct({ season: games.season }).from(games).where(eq(games.league, LEAGUE)).orderBy(desc(games.season));
  return rows.map((r) => r.season);
}

export async function getCollegeRecords(season: number): Promise<Map<number, TeamRecord>> {
  await connection();
  const rows = await db()
    .select({
      homeTeamId: games.homeTeamId, awayTeamId: games.awayTeamId, homeScore: games.homeScore, awayScore: games.awayScore,
      status: games.status, gameType: games.gameType, divisionGame: games.conferenceGame,
    })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, season)));
  return computeRecords(rows, { types: ["REG", "POST"] });
}

// ----------------------------------------------------------------- rankings

export interface PollEntry { teamId: number; teamAbbr: string; school: string; color: string | null; rank: number | null; points: number | null; firstPlaceVotes: number | null }
export interface PollRelease { poll: string; season: number; seasonType: string; week: number; capturedAt: Date; entries: PollEntry[] }

/** The most recent release of each poll in a season. */
export async function getLatestPolls(season: number): Promise<PollRelease[]> {
  await connection();
  const heads = await db().execute<{ poll: string; season_type: string; week: number; release_hash: string; captured_at: string }>(sql`
    SELECT DISTINCT ON (poll) poll, season_type, week, release_hash, captured_at FROM poll_snapshots
    WHERE league = ${LEAGUE} AND season = ${season}
    ORDER BY poll, (season_type = 'postseason') DESC, week DESC, captured_at DESC, id DESC`);
  const out = await Promise.all([...heads].map((h) => pollRelease(season, h)));
  return out.sort((a, b) => POLL_ORDER.indexOf(a.poll) - POLL_ORDER.indexOf(b.poll));
}

/** The release of a poll before the given one (an earlier week, or the regular season before the postseason). Null for the season's first. */
export async function getPreviousPoll(release: PollRelease): Promise<PollRelease | null> {
  await connection();
  const [h] = await db().execute<{ poll: string; season_type: string; week: number; release_hash: string; captured_at: string }>(sql`
    SELECT poll, season_type, week, release_hash, captured_at FROM poll_snapshots
    WHERE league = ${LEAGUE} AND season = ${release.season} AND poll = ${release.poll}
      AND ((season_type = 'postseason') < ${release.seasonType === "postseason"}
        OR ((season_type = 'postseason') = ${release.seasonType === "postseason"} AND week < ${release.week}))
    ORDER BY (season_type = 'postseason') DESC, week DESC, captured_at DESC, id DESC
    LIMIT 1`);
  return h ? pollRelease(release.season, h) : null;
}

async function pollRelease(season: number, h: { poll: string; season_type: string; week: number; release_hash: string; captured_at: string }): Promise<PollRelease> {
  const rows = await db().execute<{ team_id: number; abbr: string; name: string; color_primary: string | null; rank: number | null; points: number | null; first_place_votes: number | null }>(sql`
    SELECT p.team_id, t.abbr, t.name, t.color_primary, p.rank, p.points, p.first_place_votes
    FROM poll_snapshots p JOIN teams t ON t.id = p.team_id
    WHERE p.league = ${LEAGUE} AND p.season = ${season} AND p.poll = ${h.poll} AND p.season_type = ${h.season_type}
      AND p.week = ${h.week} AND p.release_hash = ${h.release_hash}
    ORDER BY p.rank NULLS LAST, p.points DESC NULLS LAST`);
  return {
    poll: h.poll, season, seasonType: h.season_type, week: h.week, capturedAt: new Date(h.captured_at),
    entries: [...rows].map((r) => ({ teamId: r.team_id, teamAbbr: r.abbr, school: r.name, color: r.color_primary, rank: r.rank, points: r.points, firstPlaceVotes: r.first_place_votes })),
  };
}

/** Rank by team id from the latest AP poll (FCS Coaches Poll for FCS teams), for labelling games. */
export async function getRankMap(season: number): Promise<Map<number, number>> {
  return rankMapFrom(await getLatestPolls(season));
}

/** getRankMap over polls already loaded, so a page that also shows the polls queries them once. */
export function rankMapFrom(polls: PollRelease[], names = ["AP Top 25", "FCS Coaches Poll"]): Map<number, number> {
  const map = new Map<number, number>();
  for (const name of names) {
    const p = polls.find((x) => x.poll === name);
    for (const e of p?.entries ?? []) if (e.rank !== null && !map.has(e.teamId)) map.set(e.teamId, e.rank);
  }
  return map;
}

// --------------------------------------------------------------------- games

const gameColumns = {
  id: games.id, slug: games.slug, season: games.season, week: games.week, gameType: games.gameType, kickoffAt: games.kickoffAt,
  kickoffTbd: games.kickoffTbd, status: games.status, homeScore: games.homeScore, awayScore: games.awayScore, overtime: games.overtime,
  neutralSite: games.neutralSite, venueName: games.venueName, divisionGame: games.conferenceGame, notes: games.notes,
  homeId: home.id, homeAbbr: home.abbr, homeName: home.name, homeNick: home.name, homeColor: home.colorPrimary, homeClass: home.classification,
  awayId: away.id, awayAbbr: away.abbr, awayName: away.name, awayNick: away.name, awayColor: away.colorPrimary, awayClass: away.classification,
};

export type CollegeGame = Awaited<ReturnType<typeof getCollegeWeekGames>>[number];

export async function getCollegeWeekGames(season: number, week: number, gameType: string, division: Division) {
  await connection();
  const rows = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(
      eq(games.league, LEAGUE), eq(games.season, season), eq(games.week, week), eq(games.gameType, gameType),
      or(eq(home.classification, division), eq(away.classification, division)),
    ))
    .orderBy(asc(games.kickoffAt), asc(games.id));
  return rows.map((r) => ({ ...r, odds: null }));
}

export async function getCollegeWeeks(season: number) {
  await connection();
  return db()
    .selectDistinct({ week: games.week, gameType: games.gameType })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, season)))
    .orderBy(asc(games.gameType), asc(games.week));
}

export async function getCollegeGame(slug: string) {
  await connection();
  const [g] = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(eq(games.league, LEAGUE), eq(games.slug, slug)));
  if (!g) return null;
  const [history, records, ranks, h2h] = await Promise.all([
    db().select().from(gameSnapshots).where(eq(gameSnapshots.gameId, g.id)).orderBy(asc(gameSnapshots.capturedAt), asc(gameSnapshots.id)),
    getCollegeRecords(g.season),
    getRankMap(g.season),
    db()
      .select(gameColumns)
      .from(games)
      .innerJoin(home, eq(home.id, games.homeTeamId))
      .innerJoin(away, eq(away.id, games.awayTeamId))
      .where(and(
        eq(games.league, LEAGUE), eq(games.status, "final"),
        or(and(eq(games.homeTeamId, g.homeId), eq(games.awayTeamId, g.awayId)), and(eq(games.homeTeamId, g.awayId), eq(games.awayTeamId, g.homeId))),
      ))
      .orderBy(desc(games.kickoffAt)),
  ]);
  return {
    ...g, history, homeRecord: records.get(g.homeId), awayRecord: records.get(g.awayId),
    homeRank: ranks.get(g.homeId) ?? null, awayRank: ranks.get(g.awayId) ?? null, h2h: h2h.filter((x) => x.id !== g.id),
  };
}

// --------------------------------------------------------------------- teams

export async function getConferenceStandings(season: number, division: Division) {
  await connection();
  const conf = alias(conferences, "conf");
  const list = await db()
    .select({ id: teams.id, abbr: teams.abbr, name: teams.name, color: teams.colorPrimary, conference: conf.name })
    .from(teams)
    .leftJoin(conf, eq(conf.id, teams.divisionId))
    .where(and(eq(teams.league, LEAGUE), eq(teams.classification, division)))
    .orderBy(asc(conf.name), asc(teams.name));
  const records = await getCollegeRecords(season);
  const byConf = new Map<string, (typeof list[number] & { record?: TeamRecord })[]>();
  for (const t of list) {
    const key = t.conference ?? "Independent";
    byConf.set(key, [...(byConf.get(key) ?? []), { ...t, record: records.get(t.id) }]);
  }
  return byConf;
}

export async function getCollegeTeam(cfbd: string) {
  await connection();
  if (!/^\d+$/.test(cfbd)) return null;
  const conf = alias(conferences, "conf");
  const [t] = await db()
    .select({
      id: teams.id, abbr: teams.abbr, name: teams.name, nickname: teams.nickname, color: teams.colorPrimary, classification: teams.classification,
      city: teams.city, state: teams.state, venueName: teams.venueName, conference: conf.name,
    })
    .from(teams)
    .leftJoin(conf, eq(conf.id, teams.divisionId))
    .where(and(eq(teams.league, LEAGUE), eq(teams.abbr, `cfbd-${cfbd}`)));
  return t ?? null;
}

export async function getCollegeTeamSchedule(teamId: number, season: number) {
  await connection();
  const rows = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(eq(games.league, LEAGUE), eq(games.season, season), or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))))
    .orderBy(asc(games.kickoffAt));
  return rows.map((r) => ({ ...r, odds: null }));
}

export async function getCollegeTeamCoaches(teamId: number) {
  await connection();
  return db()
    .select({ season: teamCoachSeasons.season, name: coaches.fullName })
    .from(teamCoachSeasons)
    .innerJoin(coaches, eq(coaches.id, teamCoachSeasons.coachId))
    .where(eq(teamCoachSeasons.teamId, teamId))
    .orderBy(desc(teamCoachSeasons.season));
}

export async function getCollegeRoster(teamId: number, season: number) {
  await connection();
  const rows = await db().execute<{
    player_id: number; full_name: string; position: string | null; jersey_number: number | null; class_year: number | null;
    height_in: number | null; weight_lb: number | null; hometown: string | null; captured_at: string; nfl_player_id: number | null;
  }>(sql`
    WITH latest AS (
      SELECT DISTINCT ON (r.player_id) r.* FROM roster_snapshots r JOIN players p ON p.id = r.player_id
      WHERE r.season = ${season} AND p.league = ${LEAGUE}
      ORDER BY r.player_id, r.captured_at DESC, r.id DESC
    )
    SELECT l.player_id, p.full_name, l.position, l.jersey_number, l.class_year, p.height_in, p.weight_lb, p.hometown, l.captured_at,
      (SELECT pl.nfl_player_id FROM player_links pl WHERE pl.college_player_id = p.id LIMIT 1) AS nfl_player_id
    FROM latest l JOIN players p ON p.id = l.player_id
    WHERE l.team_id = ${teamId}
    ORDER BY l.position NULLS LAST, l.jersey_number NULLS LAST, p.last_name`);
  return [...rows].map((r) => ({ ...r, captured_at: new Date(r.captured_at) }));
}

/** Players from this school who are linked to an NFL record, via the draft. */
export async function getSchoolNflAlumni(school: string) {
  await connection();
  return db()
    .select({ nflPlayerId: playerLinks.nflPlayerId, name: players.fullName, position: players.position, draftYear: players.draftYear, draftRound: players.draftRound, draftPick: players.draftPick, draftTeam: players.draftTeamAbbr })
    .from(playerLinks)
    .innerJoin(players, eq(players.id, playerLinks.nflPlayerId))
    .where(inArray(playerLinks.collegePlayerId, db().select({ id: players.id }).from(players).where(and(eq(players.league, LEAGUE), eq(players.college, school)))))
    .orderBy(desc(players.draftYear), asc(players.draftPick));
}

// ------------------------------------------------------------------- players

export async function getCollegePlayer(id: number) {
  await connection();
  const [p] = await db().select().from(players).where(and(eq(players.id, id), eq(players.league, LEAGUE)));
  if (!p) return null;
  const [ids, history, links] = await Promise.all([
    db().select({ provider: playerExternalIds.provider, externalId: playerExternalIds.externalId }).from(playerExternalIds).where(eq(playerExternalIds.playerId, id)),
    db()
      .select({
        season: rosterSnapshots.season, position: rosterSnapshots.position, jersey: rosterSnapshots.jerseyNumber, classYear: rosterSnapshots.classYear,
        capturedAt: rosterSnapshots.capturedAt, teamAbbr: teams.abbr, teamName: teams.name,
      })
      .from(rosterSnapshots)
      .innerJoin(teams, eq(teams.id, rosterSnapshots.teamId))
      .where(eq(rosterSnapshots.playerId, id))
      .orderBy(desc(rosterSnapshots.season), desc(rosterSnapshots.capturedAt)),
    getLinksForCollege(id),
  ]);
  return { ...p, externalIds: ids, history, links };
}

export async function getLinksForCollege(collegePlayerId: number) {
  return db()
    .select({ nflPlayerId: playerLinks.nflPlayerId, name: players.fullName, evidence: playerLinks.evidence, method: playerLinks.method })
    .from(playerLinks)
    .innerJoin(players, eq(players.id, playerLinks.nflPlayerId))
    .where(eq(playerLinks.collegePlayerId, collegePlayerId));
}

export async function getLinksForNfl(nflPlayerId: number) {
  await connection();
  return db()
    .select({ collegePlayerId: playerLinks.collegePlayerId, name: players.fullName, college: players.college, evidence: playerLinks.evidence })
    .from(playerLinks)
    .innerJoin(players, eq(players.id, playerLinks.collegePlayerId))
    .where(eq(playerLinks.nflPlayerId, nflPlayerId));
}

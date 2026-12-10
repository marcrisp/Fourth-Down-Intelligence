/**
 * Read side for NFL pages. Every function waits for a request (connection())
 * so pages always show what is in the database now, never a build-time copy.
 */
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { connection } from "next/server";
import { db } from "@/db/client";
import {
  coaches, conferences, dataSources, games, gameSnapshots, ingestRuns, oddsSnapshots, playerExternalIds, players,
  rosterSnapshots, teamCoachSeasons, teams,
} from "@/db/schema";
import { computeRecords, type TeamRecord } from "@/lib/records";

const LEAGUE = "NFL";
const home = alias(teams, "home");
const away = alias(teams, "away");

/** Statuses that put a player on a team's current roster page, in display order. */
export const ROSTER_GROUPS: { label: string; statuses: string[] }[] = [
  { label: "Active roster", statuses: ["ACT"] },
  { label: "Reserve and inactive", statuses: ["RES", "INA", "EXE"] },
  { label: "Practice squad", statuses: ["DEV"] },
];

export const STATUS_LABEL: Record<string, string> = {
  ACT: "Active", RES: "Reserve", INA: "Inactive", DEV: "Practice squad", CUT: "Released", RET: "Retired",
  TRD: "Traded", EXE: "Exempt", TRC: "Transferred", TRT: "Transferred", UFA: "Free agent",
};

// ------------------------------------------------------------------ freshness

export interface Freshness {
  hasData: boolean;
  lastSuccessAt: Date | null;
  lastAttemptAt: Date | null;
  lastAttemptFailed: boolean;
  stale: boolean;
}

/** Schedules are the heartbeat dataset: if they're old, the dashboard is old. */
export async function getFreshness(): Promise<Freshness> {
  await connection();
  const runs = await db()
    .select({ status: ingestRuns.status, finishedAt: ingestRuns.finishedAt, startedAt: ingestRuns.startedAt })
    .from(ingestRuns)
    .where(and(eq(ingestRuns.sourceKey, "nflverse"), eq(ingestRuns.dataset, "games")))
    .orderBy(desc(ingestRuns.startedAt))
    .limit(20);
  const ok = runs.find((r) => r.status === "success" || r.status === "unchanged");
  const last = runs[0];
  const lastSuccessAt = ok?.finishedAt ?? null;
  return {
    hasData: !!ok,
    lastSuccessAt,
    lastAttemptAt: last?.startedAt ?? null,
    lastAttemptFailed: last?.status === "failed",
    stale: !lastSuccessAt || Date.now() - lastSuccessAt.getTime() > 36 * 3600_000,
  };
}

export async function getSourceStatus() {
  await connection();
  const sources = await db().select().from(dataSources);
  const runs = await db().execute<{
    source_key: string; dataset: string; status: string; started_at: Date; finished_at: Date | null; rows_read: number;
    rows_rejected: number; rows_written: number; error: string | null; warnings: string | null; source_url: string;
    last_success_at: Date | null;
  }>(sql`
    SELECT DISTINCT ON (r.source_key, r.dataset) r.source_key, r.dataset, r.status, r.started_at, r.finished_at, r.rows_read,
      r.rows_rejected, r.rows_written, r.error, r.warnings, r.source_url,
      (SELECT max(s.finished_at) FROM ingest_runs s WHERE s.source_key = r.source_key AND s.dataset = r.dataset
         AND s.status IN ('success', 'unchanged')) AS last_success_at
    FROM ingest_runs r ORDER BY r.source_key, r.dataset, r.started_at DESC`);
  return { sources, runs: [...runs] };
}

// --------------------------------------------------------------------- season

export async function getCurrentWeek(): Promise<{ season: number; week: number; gameType: string } | null> {
  await connection();
  const [latest] = await db().select({ season: sql<number>`max(${games.season})` }).from(games).where(eq(games.league, LEAGUE));
  if (!latest?.season) return null;
  const [next] = await db()
    .select({ week: games.week, gameType: games.gameType })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, latest.season), eq(games.status, "scheduled")))
    .orderBy(asc(games.kickoffAt), asc(games.week))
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

export async function getSeasons(): Promise<number[]> {
  await connection();
  const rows = await db().selectDistinct({ season: games.season }).from(games).where(eq(games.league, LEAGUE)).orderBy(desc(games.season));
  return rows.map((r) => r.season);
}

export async function getRecords(season: number): Promise<Map<number, TeamRecord>> {
  await connection();
  const rows = await db()
    .select({
      homeTeamId: games.homeTeamId, awayTeamId: games.awayTeamId, homeScore: games.homeScore, awayScore: games.awayScore,
      status: games.status, gameType: games.gameType, divisionGame: games.divisionGame,
    })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, season)));
  return computeRecords(rows);
}

// ---------------------------------------------------------------------- games

const gameColumns = {
  id: games.id, slug: games.slug, season: games.season, week: games.week, gameType: games.gameType, kickoffAt: games.kickoffAt,
  status: games.status, homeScore: games.homeScore, awayScore: games.awayScore, overtime: games.overtime,
  neutralSite: games.neutralSite, venueName: games.venueName, divisionGame: games.divisionGame,
  homeId: home.id, homeAbbr: home.abbr, homeName: home.name, homeNick: home.nickname, homeColor: home.colorPrimary,
  awayId: away.id, awayAbbr: away.abbr, awayName: away.name, awayNick: away.nickname, awayColor: away.colorPrimary,
};

export type GameListItem = Awaited<ReturnType<typeof getWeekGames>>[number];

export async function getWeekGames(season: number, week: number, gameType?: string) {
  await connection();
  const rows = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(eq(games.league, LEAGUE), eq(games.season, season), eq(games.week, week), gameType ? eq(games.gameType, gameType) : undefined))
    .orderBy(asc(games.kickoffAt), asc(games.slug));
  return withLatestOdds(rows);
}

async function withLatestOdds<T extends { id: number }>(rows: T[]) {
  if (rows.length === 0) return [] as (T & { odds: OddsRow | null })[];
  const odds = await db()
    .selectDistinctOn([oddsSnapshots.gameId])
    .from(oddsSnapshots)
    .where(inArray(oddsSnapshots.gameId, rows.map((r) => r.id)))
    .orderBy(oddsSnapshots.gameId, desc(oddsSnapshots.capturedAt), desc(oddsSnapshots.id));
  const byGame = new Map(odds.map((o) => [o.gameId, o]));
  return rows.map((r) => ({ ...r, odds: byGame.get(r.id) ?? null }));
}
export type OddsRow = typeof oddsSnapshots.$inferSelect;

export async function getWeeks(season: number) {
  await connection();
  return db()
    .selectDistinct({ week: games.week, gameType: games.gameType })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, season)))
    .orderBy(asc(games.week));
}

/** The most recent week in a season with at least one final. */
export async function getLatestResultsWeek(season: number) {
  await connection();
  const [row] = await db()
    .select({ week: games.week })
    .from(games)
    .where(and(eq(games.league, LEAGUE), eq(games.season, season), eq(games.status, "final")))
    .orderBy(desc(games.kickoffAt))
    .limit(1);
  return row?.week ?? null;
}

export async function getGame(slug: string) {
  await connection();
  const [g] = await db()
    .select({
      ...gameColumns, roof: games.roof, surface: games.surface, tempF: games.tempF, windMph: games.windMph,
      homeCoach: games.homeCoach, awayCoach: games.awayCoach, homeQbName: games.homeQbName, awayQbName: games.awayQbName,
      homeQbPlayerId: games.homeQbPlayerId, awayQbPlayerId: games.awayQbPlayerId, updatedAt: games.updatedAt,
    })
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(eq(games.league, LEAGUE), eq(games.slug, slug)));
  if (!g) return null;
  const [odds, history] = await Promise.all([
    db().select().from(oddsSnapshots).where(eq(oddsSnapshots.gameId, g.id)).orderBy(asc(oddsSnapshots.capturedAt), asc(oddsSnapshots.id)),
    db().select().from(gameSnapshots).where(eq(gameSnapshots.gameId, g.id)).orderBy(asc(gameSnapshots.capturedAt), asc(gameSnapshots.id)),
  ]);
  const records = await getRecords(g.season);
  return { ...g, oddsHistory: odds, history, homeRecord: records.get(g.homeId), awayRecord: records.get(g.awayId) };
}

/** Head-to-head finals between two teams in the stored seasons, newest first. */
export async function getHeadToHead(teamA: number, teamB: number, excludeGameId: number) {
  await connection();
  const rows = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(
      eq(games.status, "final"),
      or(and(eq(games.homeTeamId, teamA), eq(games.awayTeamId, teamB)), and(eq(games.homeTeamId, teamB), eq(games.awayTeamId, teamA))),
    ))
    .orderBy(desc(games.kickoffAt));
  return rows.filter((r) => r.id !== excludeGameId);
}

// ---------------------------------------------------------------------- teams

export async function getTeamsWithDivisions() {
  await connection();
  const division = alias(conferences, "division");
  const conference = alias(conferences, "conference");
  return db()
    .select({
      id: teams.id, abbr: teams.abbr, name: teams.name, nickname: teams.nickname, color: teams.colorPrimary,
      division: division.name, conference: conference.name,
    })
    .from(teams)
    .leftJoin(division, eq(division.id, teams.divisionId))
    .leftJoin(conference, eq(conference.id, division.parentId))
    .where(and(eq(teams.league, LEAGUE), eq(teams.active, true)))
    .orderBy(asc(conference.name), asc(division.name), asc(teams.name));
}

export async function getTeam(abbr: string) {
  await connection();
  const all = await getTeamsWithDivisions();
  return all.find((t) => t.abbr === abbr.toUpperCase()) ?? null;
}

export async function getTeamSchedule(teamId: number, season: number) {
  await connection();
  const rows = await db()
    .select(gameColumns)
    .from(games)
    .innerJoin(home, eq(home.id, games.homeTeamId))
    .innerJoin(away, eq(away.id, games.awayTeamId))
    .where(and(eq(games.season, season), or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))))
    .orderBy(asc(games.kickoffAt));
  return withLatestOdds(rows);
}

export async function getTeamCoaches(teamId: number) {
  await connection();
  return db()
    .select({ season: teamCoachSeasons.season, name: coaches.fullName, kickoffAt: games.kickoffAt })
    .from(teamCoachSeasons)
    .innerJoin(coaches, eq(coaches.id, teamCoachSeasons.coachId))
    .leftJoin(games, eq(games.id, teamCoachSeasons.lastSeenGameId))
    .where(eq(teamCoachSeasons.teamId, teamId))
    .orderBy(desc(teamCoachSeasons.season), desc(games.kickoffAt));
}

/** Each player's latest roster state this season, kept where it puts them on this team. */
export async function getTeamRoster(teamId: number, season: number) {
  await connection();
  const rows = await db().execute<{
    player_id: number; full_name: string; position: string | null; depth_chart_position: string | null;
    jersey_number: number | null; status: string | null; status_detail: string | null; week: number; captured_at: Date;
    college: string | null; height_in: number | null; weight_lb: number | null; birth_date: string | null;
  }>(sql`
    WITH latest AS (
      SELECT DISTINCT ON (player_id) * FROM roster_snapshots WHERE season = ${season}
      ORDER BY player_id, captured_at DESC, id DESC
    )
    SELECT l.player_id, p.full_name, l.position, l.depth_chart_position, l.jersey_number, l.status, l.status_detail,
      l.week, l.captured_at, p.college, p.height_in, p.weight_lb, p.birth_date
    FROM latest l JOIN players p ON p.id = l.player_id
    WHERE l.team_id = ${teamId}
    ORDER BY l.position NULLS LAST, l.jersey_number NULLS LAST, p.last_name`);
  // Raw queries return timestamps as strings; normalize so callers always get Dates.
  return [...rows].map((r) => ({ ...r, captured_at: new Date(r.captured_at) }));
}

// -------------------------------------------------------------------- players

export async function getPlayer(id: number) {
  await connection();
  const [p] = await db().select().from(players).where(and(eq(players.id, id), eq(players.league, LEAGUE)));
  if (!p) return null;
  const [ids, history] = await Promise.all([
    db().select({ provider: playerExternalIds.provider, externalId: playerExternalIds.externalId }).from(playerExternalIds)
      .where(eq(playerExternalIds.playerId, id)).orderBy(asc(playerExternalIds.provider)),
    db()
      .select({
        season: rosterSnapshots.season, week: rosterSnapshots.week, gameType: rosterSnapshots.gameType, status: rosterSnapshots.status,
        statusDetail: rosterSnapshots.statusDetail, position: rosterSnapshots.position, depth: rosterSnapshots.depthChartPosition,
        jersey: rosterSnapshots.jerseyNumber, capturedAt: rosterSnapshots.capturedAt, teamAbbr: teams.abbr, teamName: teams.name,
      })
      .from(rosterSnapshots)
      .innerJoin(teams, eq(teams.id, rosterSnapshots.teamId))
      .where(eq(rosterSnapshots.playerId, id))
      .orderBy(desc(rosterSnapshots.season), desc(rosterSnapshots.capturedAt), desc(rosterSnapshots.id)),
  ]);
  return { ...p, externalIds: ids, history, current: history[0] ?? null };
}

/** Imported player records per league, for the homepage Players hub. */
export async function getPlayerCounts(): Promise<{ nfl: number; college: number }> {
  await connection();
  const rows = await db().execute<{ league: string; n: number }>(sql`SELECT league, count(*)::int AS n FROM players GROUP BY league`);
  const by = new Map([...rows].map((r) => [r.league, r.n]));
  return { nfl: by.get("NFL") ?? 0, college: by.get("NCAAF") ?? 0 };
}

export async function searchPlayers(q: string, limit = 40) {
  await connection();
  const term = q.trim();
  if (term.length < 2) return [];
  const rows = await db().execute<{ id: number; league: string; full_name: string; position: string | null; team_abbr: string | null; team_name: string | null; status: string | null; season: number | null }>(sql`
    WITH latest AS (
      SELECT DISTINCT ON (player_id) player_id, team_id, status, season FROM roster_snapshots
      ORDER BY player_id, season DESC, captured_at DESC, id DESC
    )
    SELECT p.id, p.league, p.full_name, p.position, t.abbr AS team_abbr, t.name AS team_name, l.status, l.season
    FROM players p LEFT JOIN latest l ON l.player_id = p.id LEFT JOIN teams t ON t.id = l.team_id
    WHERE p.full_name ILIKE ${"%" + term.replace(/[%_]/g, "\\$&") + "%"}
    ORDER BY (p.league = 'NFL') DESC, (l.status = 'ACT') DESC NULLS LAST, l.season DESC NULLS LAST, p.full_name
    LIMIT ${limit}`);
  return [...rows];
}

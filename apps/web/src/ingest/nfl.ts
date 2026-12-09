/**
 * NFL import from nflverse: teams, rosters (players + identity map), player
 * draft details, and games (with coaches, quarterbacks and published lines).
 */
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import {
  coaches, conferences, dataSources, gameExternalIds, games, gameSnapshots, leagues, oddsSnapshots,
  playerExternalIds, players, rosterSnapshots, teamCoachSeasons, teamExternalIds, teams,
} from "@/db/schema";
import { fetchText as defaultFetch } from "./http";
import {
  GameRow, PlayerRow, RosterRow, SOURCE, TeamRow, URLS, fingerprint, normalizeGame, normalizeRosterRow, normalizeTeams,
} from "./providers/nflverse/normalize";
import { runDataset, type DatasetResult, type Tx } from "./runner";

const LEAGUE = "NFL";

export interface IngestNflOptions {
  seasons: number[];
  force?: boolean;
  fetchText?: (url: string) => Promise<string>;
  /** Skip the 7 MB players file (draft details). Used by tests. */
  skipPlayerDetails?: boolean;
  now?: Date;
}

export async function ensureReferenceData(db: DB) {
  await db
    .insert(leagues)
    .values([{ id: "NFL", name: "National Football League" }, { id: "NCAAF", name: "NCAA Football" }])
    .onConflictDoNothing();
  await db
    .insert(dataSources)
    .values({ key: SOURCE.key, name: SOURCE.name, homepage: SOURCE.homepage, licenseNote: SOURCE.licenseNote })
    .onConflictDoUpdate({ target: dataSources.key, set: { licenseNote: SOURCE.licenseNote, homepage: SOURCE.homepage } });
}

export async function ingestNfl(db: DB, opts: IngestNflOptions): Promise<DatasetResult[]> {
  const fetchText = opts.fetchText ?? ((u: string) => defaultFetch(u));
  const common = { db, sourceKey: SOURCE.key, fetchText, force: opts.force };
  await ensureReferenceData(db);
  const results: DatasetResult[] = [];

  const teamsResult = await runDataset({ ...common, dataset: "teams", url: URLS.teams, schema: TeamRow, write: writeTeams });
  results.push(teamsResult);
  if (teamsResult.status === "failed") return results; // nothing else can be mapped without teams

  for (const season of [...opts.seasons].sort()) {
    results.push(
      await runDataset({ ...common, dataset: `rosters:${season}`, url: URLS.roster(season), schema: RosterRow, write: writeRoster }),
    );
  }
  if (!opts.skipPlayerDetails) {
    results.push(
      await runDataset({ ...common, dataset: "players", url: URLS.players, schema: PlayerRow, maxRejectRate: 0.05, write: writePlayerDetails }),
    );
  }
  const seasonSet = new Set(opts.seasons);
  results.push(
    await runDataset({
      ...common,
      dataset: "games",
      url: URLS.games,
      schema: GameRow,
      write: (tx, rows, runId) => writeGames(tx, rows.filter((r) => seasonSet.has(r.season)), runId, opts.now ?? new Date()),
    }),
  );
  return results;
}

// --------------------------------------------------------------------- teams

async function writeTeams(tx: Tx, rows: TeamRow[]) {
  const { teams: list, aliases } = normalizeTeams(rows);
  const confIds = new Map<string, number>();
  for (const name of [...new Set(list.map((t) => t.conference))]) {
    const [c] = await tx
      .insert(conferences)
      .values({ league: LEAGUE, name, kind: "conference" })
      .onConflictDoUpdate({ target: [conferences.league, conferences.name], set: { kind: "conference" } })
      .returning({ id: conferences.id });
    confIds.set(name, c.id);
  }
  const divIds = new Map<string, number>();
  for (const t of list) {
    if (divIds.has(t.division)) continue;
    const [d] = await tx
      .insert(conferences)
      .values({ league: LEAGUE, name: t.division, kind: "division", parentId: confIds.get(t.conference) })
      .onConflictDoUpdate({ target: [conferences.league, conferences.name], set: { parentId: confIds.get(t.conference) } })
      .returning({ id: conferences.id });
    divIds.set(t.division, d.id);
  }
  const ids = new Map<string, number>();
  for (const t of list) {
    const values = {
      league: LEAGUE, abbr: t.abbr, name: t.name, nickname: t.nickname, divisionId: divIds.get(t.division),
      colorPrimary: t.colorPrimary, colorSecondary: t.colorSecondary, active: true,
    };
    const [row] = await tx
      .insert(teams)
      .values(values)
      .onConflictDoUpdate({ target: [teams.league, teams.abbr], set: { ...values, updatedAt: new Date() } })
      .returning({ id: teams.id });
    ids.set(t.abbr, row.id);
  }
  const extIds = [
    ...list.map((t) => ({ provider: "nflverse", externalId: t.abbr, teamId: ids.get(t.abbr)! })),
    ...Object.entries(aliases).map(([alias, abbr]) => ({ provider: "nflverse", externalId: alias, teamId: ids.get(abbr)! })),
  ];
  await tx.insert(teamExternalIds).values(extIds).onConflictDoNothing();
  return { written: list.length };
}

async function teamIdMap(tx: Tx) {
  const rows = await tx
    .select({ externalId: teamExternalIds.externalId, teamId: teamExternalIds.teamId })
    .from(teamExternalIds)
    .where(eq(teamExternalIds.provider, "nflverse"));
  return new Map(rows.map((r) => [r.externalId, r.teamId]));
}

async function gsisMap(tx: Tx) {
  const rows = await tx
    .select({ externalId: playerExternalIds.externalId, playerId: playerExternalIds.playerId })
    .from(playerExternalIds)
    .where(eq(playerExternalIds.provider, "gsis"));
  return new Map(rows.map((r) => [r.externalId, r.playerId]));
}

// ------------------------------------------------------------------- rosters

async function writeRoster(tx: Tx, rows: RosterRow[], runId: number) {
  const warnings: string[] = [];
  const teamIds = await teamIdMap(tx);
  const byGsis = await gsisMap(tx);
  const entries = rows.map(normalizeRosterRow);
  let written = 0;

  // 1. players: create unknown ones, refresh bio for known ones
  for (const e of entries) {
    let playerId = byGsis.get(e.gsisId);
    if (playerId === undefined) {
      const [p] = await tx.insert(players).values({ league: LEAGUE, ...e.player }).returning({ id: players.id });
      playerId = p.id;
      byGsis.set(e.gsisId, playerId);
    } else {
      await tx.update(players).set({ ...e.player, updatedAt: new Date() }).where(eq(players.id, playerId));
    }
  }

  // 2. identity map, in bulk. A provider id already linked to a different player is
  //    a conflict: the existing link is kept and the conflict is reported, never silently reassigned.
  const claims = entries.flatMap((e) => e.externalIds.map((x) => ({ ...x, playerId: byGsis.get(e.gsisId)!, name: e.player.fullName })));
  for (let i = 0; i < claims.length; i += 1000) {
    await tx
      .insert(playerExternalIds)
      .values(claims.slice(i, i + 1000).map(({ provider, externalId, playerId }) => ({ provider, externalId, playerId })))
      .onConflictDoNothing();
  }
  const linked = await tx
    .select({ provider: playerExternalIds.provider, externalId: playerExternalIds.externalId, playerId: playerExternalIds.playerId })
    .from(playerExternalIds)
    .where(inArray(playerExternalIds.externalId, [...new Set(claims.map((c) => c.externalId))]));
  const owner = new Map(linked.map((l) => [`${l.provider}:${l.externalId}`, l.playerId]));
  for (const c of claims) {
    const o = owner.get(`${c.provider}:${c.externalId}`);
    if (o !== undefined && o !== c.playerId) {
      warnings.push(`Identity conflict: ${c.provider} id ${c.externalId} is linked to player ${o}, also claimed by ${c.name}. Kept the existing link.`);
    }
  }

  // 3. roster snapshots: append only where the player's state changed
  const season = entries[0]?.season;
  const latest = new Map<number, string>();
  if (season !== undefined) {
    const prev = await tx.execute<{ player_id: number; team_id: number; week: number; game_type: string; position: string | null; depth_chart_position: string | null; jersey_number: number | null; status: string | null; status_detail: string | null }>(sql`
      SELECT DISTINCT ON (player_id) player_id, team_id, week, game_type, position, depth_chart_position, jersey_number, status, status_detail
      FROM roster_snapshots WHERE season = ${season} ORDER BY player_id, captured_at DESC, id DESC`);
    for (const p of prev) {
      latest.set(p.player_id, fingerprint([p.team_id, p.position, p.depth_chart_position, p.jersey_number, p.status, p.status_detail]));
    }
  }
  const inserts = [];
  for (const e of entries) {
    const teamId = teamIds.get(e.teamAbbr);
    if (teamId === undefined) {
      warnings.push(`Unknown team code ${e.teamAbbr} for ${e.player.fullName}; roster row skipped.`);
      continue;
    }
    const playerId = byGsis.get(e.gsisId)!;
    // The file's "week" only says how current the file is; a new week with nothing else changed is not a roster change.
    const fp = fingerprint([teamId, e.position, e.depthChartPosition, e.jerseyNumber, e.status, e.statusDetail]);
    if (latest.get(playerId) === fp) continue;
    latest.set(playerId, fp);
    inserts.push({
      playerId, teamId, season: e.season, week: e.week, gameType: e.gameType, position: e.position,
      depthChartPosition: e.depthChartPosition, jerseyNumber: e.jerseyNumber, status: e.status,
      statusDetail: e.statusDetail, ingestRunId: runId,
    });
  }
  for (let i = 0; i < inserts.length; i += 500) {
    await tx.insert(rosterSnapshots).values(inserts.slice(i, i + 500));
  }
  written += inserts.length;
  return { written, warnings };
}

// ------------------------------------------------------------ player details

async function writePlayerDetails(tx: Tx, rows: PlayerRow[]) {
  const byGsis = await gsisMap(tx);
  let written = 0;
  for (const r of rows) {
    if (!r.gsis_id) continue;
    const playerId = byGsis.get(r.gsis_id);
    if (playerId === undefined) continue; // only enrich players we track
    if (r.draft_year === null && r.draft_round === null) continue;
    await tx
      .update(players)
      .set({ draftYear: r.draft_year, draftRound: r.draft_round, draftPick: r.draft_pick, draftTeamAbbr: r.draft_team })
      .where(eq(players.id, playerId));
    written++;
  }
  return { written };
}

// --------------------------------------------------------------------- games

async function writeGames(tx: Tx, rows: GameRow[], runId: number, now: Date) {
  const warnings: string[] = [];
  const teamIds = await teamIdMap(tx);
  const byGsis = await gsisMap(tx);
  let written = 0;

  const existing = await tx.select({ id: games.id, slug: games.slug }).from(games).where(eq(games.league, LEAGUE));
  const idBySlug = new Map(existing.map((g) => [g.slug, g.id]));
  const lastGameFp = await latestFingerprints(tx, "game");
  const lastOddsFp = await latestFingerprints(tx, "odds");
  const coachSeen: { teamId: number; season: number; coach: string; gameId: number; kickoff: number }[] = [];

  for (const r of rows) {
    const g = normalizeGame(r);
    const homeTeamId = teamIds.get(g.homeAbbr);
    const awayTeamId = teamIds.get(g.awayAbbr);
    if (homeTeamId === undefined || awayTeamId === undefined) {
      warnings.push(`Unknown team code in ${g.slug}; game skipped.`);
      continue;
    }
    const values = {
      league: LEAGUE, slug: g.slug, season: g.season, gameType: g.gameType, week: g.week, kickoffAt: g.kickoffAt,
      homeTeamId, awayTeamId, neutralSite: g.neutralSite, divisionGame: g.divisionGame, venueName: g.venueName,
      roof: g.roof, surface: g.surface, status: g.status, homeScore: g.homeScore, awayScore: g.awayScore,
      overtime: g.overtime, homeCoach: g.homeCoach, awayCoach: g.awayCoach,
      homeQbPlayerId: g.homeQbGsis ? byGsis.get(g.homeQbGsis) ?? null : null,
      awayQbPlayerId: g.awayQbGsis ? byGsis.get(g.awayQbGsis) ?? null : null,
      homeQbName: g.homeQbName, awayQbName: g.awayQbName, tempF: g.tempF, windMph: g.windMph,
    };
    let gameId = idBySlug.get(g.slug);
    if (gameId === undefined) {
      const [row] = await tx.insert(games).values(values).returning({ id: games.id });
      gameId = row.id;
      idBySlug.set(g.slug, gameId);
    } else {
      await tx.update(games).set({ ...values, updatedAt: new Date() }).where(eq(games.id, gameId));
    }
    await tx.insert(gameExternalIds).values(g.externalIds.map((x) => ({ ...x, gameId: gameId! }))).onConflictDoNothing();

    const gfp = fingerprint([g.status, g.homeScore, g.awayScore, g.kickoffAt]);
    if (lastGameFp.get(gameId) !== gfp) {
      await tx.insert(gameSnapshots).values({
        gameId, status: g.status, homeScore: g.homeScore, awayScore: g.awayScore, kickoffAt: g.kickoffAt, hash: gfp, ingestRunId: runId,
      });
      lastGameFp.set(gameId, gfp);
    }
    written++;
    if (g.odds) {
      const ofp = fingerprint(Object.values(g.odds));
      if (lastOddsFp.get(gameId) !== ofp) {
        await tx.insert(oddsSnapshots).values({ gameId, sourceKey: SOURCE.key, ...g.odds, hash: ofp, ingestRunId: runId });
        lastOddsFp.set(gameId, ofp);
      }
    }
    const kickoff = g.kickoffAt?.getTime() ?? 0;
    if (g.homeCoach) coachSeen.push({ teamId: homeTeamId, season: g.season, coach: g.homeCoach, gameId, kickoff });
    if (g.awayCoach) coachSeen.push({ teamId: awayTeamId, season: g.season, coach: g.awayCoach, gameId, kickoff });
  }

  // Head coaches by team-season: every coach seen is kept (mid-season changes stay in history).
  // Only games already kicked off count, so a schedule's pre-filled coach never overrides reality.
  const played = coachSeen.filter((c) => c.kickoff <= now.getTime() || coachSeen.every((o) => o.teamId !== c.teamId || o.season !== c.season || o.kickoff > now.getTime()));
  const latestByKey = new Map<string, (typeof coachSeen)[number]>();
  for (const c of played) {
    const key = `${c.teamId}:${c.season}:${c.coach}`;
    const prev = latestByKey.get(key);
    if (!prev || c.kickoff > prev.kickoff) latestByKey.set(key, c);
  }
  const names = [...new Set([...latestByKey.values()].map((c) => c.coach))];
  if (names.length) {
    await tx.insert(coaches).values(names.map((fullName) => ({ league: LEAGUE, fullName }))).onConflictDoNothing();
    const coachRows = await tx.select({ id: coaches.id, fullName: coaches.fullName }).from(coaches).where(and(eq(coaches.league, LEAGUE), inArray(coaches.fullName, names)));
    const coachId = new Map(coachRows.map((c) => [c.fullName, c.id]));
    for (const c of latestByKey.values()) {
      await tx
        .insert(teamCoachSeasons)
        .values({ teamId: c.teamId, season: c.season, coachId: coachId.get(c.coach)!, role: "head", lastSeenGameId: c.gameId, ingestRunId: runId })
        .onConflictDoUpdate({
          target: [teamCoachSeasons.teamId, teamCoachSeasons.season, teamCoachSeasons.coachId, teamCoachSeasons.role],
          set: { lastSeenGameId: c.gameId, ingestRunId: runId },
        });
    }
  }
  return { written, warnings };
}

async function latestFingerprints(tx: Tx, kind: "game" | "odds") {
  const table = kind === "game" ? gameSnapshots : oddsSnapshots;
  const rows = await tx
    .selectDistinctOn([table.gameId], { gameId: table.gameId, hash: table.hash })
    .from(table)
    .orderBy(table.gameId, desc(table.capturedAt), desc(table.id));
  return new Map(rows.map((r) => [r.gameId, r.hash]));
}

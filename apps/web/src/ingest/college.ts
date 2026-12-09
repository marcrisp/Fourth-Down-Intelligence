/**
 * College football import from CollegeFootballData: conferences, teams,
 * games, rosters, polls, head coaches, and NFL draft picks, which link
 * college players to their NFL records.
 *
 * Every CFBD request costs one call from a monthly quota. The importer
 * checks the remaining quota first (the /info endpoint is free) and refuses
 * to start a run that would dig into the reserve.
 */
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import {
  coaches, conferences, dataSources, games, gameSnapshots, ingestRuns, leagues, playerExternalIds, playerLinks, players,
  pollSnapshots, rosterSnapshots, teamCoachSeasons, teamExternalIds, teams,
} from "@/db/schema";
import { fetchText as defaultFetch } from "./http";
import {
  CoachRow, ConferenceRow, DraftPickRow, GameRow, PollWeekRow, RosterRow, SOURCE, TeamRow, URLS, fullName, hometown, lastNameKey, nameKey,
  normalizeCollegeGame, parseJson,
} from "./providers/cfbd/normalize";
import { fingerprint } from "./providers/nflverse/normalize";
import { runDataset, type DatasetResult, type Tx } from "./runner";

const LEAGUE = "NCAAF";

export interface Usage {
  monthlyLimit: number;
  remainingCalls: number;
  usedCalls: number;
  resetAt: string;
  tierName: string;
}

export interface IngestCollegeOptions {
  apiKey: string;
  seasons: number[];
  draftYears: number[];
  force?: boolean;
  /** Calls to keep in hand for the rest of the month. */
  reserve?: number;
  fetchText?: (url: string) => Promise<string>;
  log?: (msg: string) => void;
}

export function cfbdFetcher(apiKey: string) {
  return (url: string) => defaultFetch(url, { headers: { authorization: `Bearer ${apiKey}`, accept: "application/json" }, retries: 2 });
}

export async function getUsage(fetchText: (url: string) => Promise<string>): Promise<Usage> {
  return JSON.parse(await fetchText(URLS.info)) as Usage;
}

export async function ensureCollegeReference(db: DB) {
  await db.insert(leagues).values([{ id: "NFL", name: "National Football League" }, { id: "NCAAF", name: "NCAA Football" }]).onConflictDoNothing();
  await db
    .insert(dataSources)
    .values({ key: SOURCE.key, name: SOURCE.name, homepage: SOURCE.homepage, licenseNote: SOURCE.licenseNote })
    .onConflictDoUpdate({ target: dataSources.key, set: { licenseNote: SOURCE.licenseNote, homepage: SOURCE.homepage } });
}

/** Draft years already imported successfully. Completed drafts never change, so they aren't fetched again. */
async function doneDraftYears(db: DB): Promise<Set<number>> {
  const rows = await db
    .select({ dataset: ingestRuns.dataset })
    .from(ingestRuns)
    .where(and(eq(ingestRuns.sourceKey, SOURCE.key), inArray(ingestRuns.status, ["success", "unchanged"]), sql`${ingestRuns.dataset} LIKE 'draft:%'`));
  return new Set(rows.map((r) => Number(r.dataset.split(":")[1])));
}

export async function planCollegeCalls(db: DB, opts: Pick<IngestCollegeOptions, "seasons" | "draftYears" | "force">) {
  const done = opts.force ? new Set<number>() : await doneDraftYears(db);
  const draftYears = opts.draftYears.filter((y) => !done.has(y));
  // conferences + teams, then per season: 2 game calls, 2 roster calls, rankings, coaches
  const calls = 2 + opts.seasons.length * 6 + draftYears.length;
  return { calls, draftYears };
}

export async function ingestCollege(db: DB, opts: IngestCollegeOptions): Promise<{ results: DatasetResult[]; usage: Usage | null; plannedCalls: number }> {
  const fetchText = opts.fetchText ?? cfbdFetcher(opts.apiKey);
  const log = opts.log ?? (() => {});
  await ensureCollegeReference(db);

  const { calls, draftYears } = await planCollegeCalls(db, opts);
  const usage = await getUsage(fetchText);
  const reserve = opts.reserve ?? 100;
  log(`CFBD quota: ${usage.remainingCalls} of ${usage.monthlyLimit} calls left (resets ${usage.resetAt}). This run needs up to ${calls}.`);
  if (usage.remainingCalls - calls < reserve) {
    throw new Error(`Not enough CFBD calls left: ${usage.remainingCalls} remaining, this run needs ${calls}, and ${reserve} are held in reserve.`);
  }

  const common = { db, sourceKey: SOURCE.key, fetchText, force: opts.force, parse: parseJson, allowEmpty: true };
  const results: DatasetResult[] = [];
  const latest = Math.max(...opts.seasons);

  results.push(await runDataset({ ...common, dataset: "conferences", url: URLS.conferences, schema: ConferenceRow, write: writeConferences }));
  const teamsRun = await runDataset({ ...common, allowEmpty: false, dataset: "teams", url: URLS.teams(latest), schema: TeamRow, write: writeTeams });
  results.push(teamsRun);
  if (teamsRun.status === "failed") return { results, usage, plannedCalls: calls };

  for (const season of [...opts.seasons].sort()) {
    for (const cls of ["fbs", "fcs"] as const) {
      results.push(await runDataset({ ...common, dataset: `games:${season}:${cls}`, url: URLS.games(season, cls), schema: GameRow, maxRejectRate: 0.01, write: writeGames }));
    }
    for (const cls of ["fbs", "fcs"] as const) {
      results.push(
        await runDataset({
          ...common, dataset: `roster:${season}:${cls}`, url: URLS.roster(season, cls), schema: RosterRow, maxRejectRate: 0.02,
          write: (tx, rows, runId) => writeRoster(tx, rows, runId, season),
        }),
      );
    }
    results.push(await runDataset({ ...common, dataset: `rankings:${season}`, url: URLS.rankings(season), schema: PollWeekRow, write: writePolls }));
    results.push(
      await runDataset({ ...common, dataset: `coaches:${season}`, url: URLS.coaches(season), schema: CoachRow, write: (tx, rows, runId) => writeCoaches(tx, rows, runId, season) }),
    );
  }
  for (const year of draftYears) {
    results.push(await runDataset({ ...common, force: true, dataset: `draft:${year}`, url: URLS.draft(year), schema: DraftPickRow, write: writeDraft }));
  }
  const after = await getUsage(fetchText).catch(() => null);
  return { results, usage: after ?? usage, plannedCalls: calls };
}

// ------------------------------------------------------------- reference

async function writeConferences(tx: Tx, rows: ConferenceRow[]) {
  for (const c of rows) {
    await tx
      .insert(conferences)
      .values({ league: LEAGUE, name: c.name, kind: "conference", abbr: c.abbreviation, classification: c.classification })
      .onConflictDoUpdate({ target: [conferences.league, conferences.name], set: { abbr: c.abbreviation, classification: c.classification } });
  }
  return { written: rows.length };
}

async function writeTeams(tx: Tx, rows: TeamRow[]) {
  const confRows = await tx.select({ id: conferences.id, name: conferences.name }).from(conferences).where(eq(conferences.league, LEAGUE));
  const confId = new Map(confRows.map((c) => [c.name, c.id]));
  for (const t of rows) {
    if (t.conference && !confId.has(t.conference)) {
      // A team's conference that /conferences didn't list (e.g. an independents group): record it rather than drop the link.
      const [c] = await tx
        .insert(conferences)
        .values({ league: LEAGUE, name: t.conference, kind: "conference", classification: t.classification })
        .onConflictDoUpdate({ target: [conferences.league, conferences.name], set: { kind: "conference" } })
        .returning({ id: conferences.id });
      confId.set(t.conference, c.id);
    }
    const values = {
      league: LEAGUE, abbr: `cfbd-${t.id}`, name: t.school, nickname: t.mascot, divisionId: t.conference ? confId.get(t.conference) : null,
      colorPrimary: t.color, colorSecondary: t.alternateColor, classification: t.classification,
      city: t.location?.city ?? null, state: t.location?.state ?? null, venueName: t.location?.name ?? null, active: true,
    };
    const [row] = await tx
      .insert(teams)
      .values(values)
      .onConflictDoUpdate({ target: [teams.league, teams.abbr], set: { ...values, updatedAt: new Date() } })
      .returning({ id: teams.id });
    await tx
      .insert(teamExternalIds)
      .values([
        { provider: "cfbd", externalId: String(t.id), teamId: row.id },
        { provider: "cfbd_school", externalId: t.school, teamId: row.id },
        ...(t.abbreviation ? [{ provider: "cfbd_abbr", externalId: `${t.abbreviation}:${t.id}`, teamId: row.id }] : []),
      ])
      .onConflictDoNothing();
  }
  return { written: rows.length };
}

async function teamMap(tx: Tx, provider: "cfbd" | "cfbd_school") {
  const rows = await tx
    .select({ externalId: teamExternalIds.externalId, teamId: teamExternalIds.teamId })
    .from(teamExternalIds)
    .where(eq(teamExternalIds.provider, provider));
  return new Map(rows.map((r) => [r.externalId, r.teamId]));
}

async function playerMap(tx: Tx, provider: string) {
  const rows = await tx
    .select({ externalId: playerExternalIds.externalId, playerId: playerExternalIds.playerId })
    .from(playerExternalIds)
    .where(eq(playerExternalIds.provider, provider));
  return new Map(rows.map((r) => [r.externalId, r.playerId]));
}

// --------------------------------------------------------------------- games

async function writeGames(tx: Tx, rows: GameRow[], runId: number) {
  const warnings: string[] = [];
  const byCfbd = await teamMap(tx, "cfbd");
  const existing = await tx.select({ id: games.id, slug: games.slug }).from(games).where(eq(games.league, LEAGUE));
  const idBySlug = new Map(existing.map((g) => [g.slug, g.id]));
  const prev = await tx
    .selectDistinctOn([gameSnapshots.gameId], { gameId: gameSnapshots.gameId, hash: gameSnapshots.hash })
    .from(gameSnapshots)
    .innerJoin(games, eq(games.id, gameSnapshots.gameId))
    .where(eq(games.league, LEAGUE))
    .orderBy(gameSnapshots.gameId, desc(gameSnapshots.capturedAt), desc(gameSnapshots.id));
  const lastFp = new Map(prev.map((p) => [p.gameId, p.hash]));
  let written = 0;

  for (const r of rows) {
    const g = normalizeCollegeGame(r);
    if (!g) continue;
    // Opponents outside the NCAA teams list (e.g. NAIA schools) are recorded from the game itself.
    for (const [id, name, cls] of [[r.homeId, r.homeTeam, r.homeClassification], [r.awayId, r.awayTeam, r.awayClassification]] as const) {
      if (byCfbd.has(String(id))) continue;
      const [t] = await tx
        .insert(teams)
        .values({ league: LEAGUE, abbr: `cfbd-${id}`, name, classification: cls, active: true })
        .onConflictDoUpdate({ target: [teams.league, teams.abbr], set: { name } })
        .returning({ id: teams.id });
      await tx.insert(teamExternalIds).values({ provider: "cfbd", externalId: String(id), teamId: t.id }).onConflictDoNothing();
      byCfbd.set(String(id), t.id);
      warnings.push(`Added ${name} (CFBD team ${id}) from game ${g.slug}: not in the teams list, so it has no conference or colours.`);
    }
    const homeTeamId = byCfbd.get(String(g.homeCfbdId))!;
    const awayTeamId = byCfbd.get(String(g.awayCfbdId))!;
    const values = {
      league: LEAGUE, slug: g.slug, season: g.season, gameType: g.gameType, week: g.week, kickoffAt: g.kickoffAt,
      kickoffTbd: g.kickoffTbd, homeTeamId, awayTeamId, neutralSite: g.neutralSite, conferenceGame: g.conferenceGame,
      divisionGame: false, venueName: g.venueName, notes: g.notes, status: g.status, homeScore: g.homeScore, awayScore: g.awayScore,
    };
    let gameId = idBySlug.get(g.slug);
    if (gameId === undefined) {
      const [row] = await tx.insert(games).values(values).returning({ id: games.id });
      gameId = row.id;
      idBySlug.set(g.slug, gameId);
    } else {
      await tx.update(games).set({ ...values, updatedAt: new Date() }).where(eq(games.id, gameId));
    }
    const fp = fingerprint([g.status, g.homeScore, g.awayScore, g.kickoffAt]);
    if (lastFp.get(gameId) !== fp) {
      await tx.insert(gameSnapshots).values({ gameId, status: g.status, homeScore: g.homeScore, awayScore: g.awayScore, kickoffAt: g.kickoffAt, hash: fp, ingestRunId: runId });
      lastFp.set(gameId, fp);
    }
    written++;
  }
  return { written, warnings: dedupe(warnings) };
}

// ------------------------------------------------------------------- rosters

async function writeRoster(tx: Tx, rows: RosterRow[], runId: number, season: number) {
  const warnings: string[] = [];
  const bySchool = await teamMap(tx, "cfbd_school");
  const byCfbd = await playerMap(tx, "cfbd");

  const entries = [];
  for (const r of rows) {
    const teamId = bySchool.get(r.team);
    const name = fullName(r.firstName, r.lastName);
    if (teamId === undefined || !name) {
      warnings.push(teamId === undefined ? `Unknown school "${r.team}"; player ${r.id} skipped.` : `Player ${r.id} has no name; skipped.`);
      continue;
    }
    entries.push({ r, teamId, name });
  }

  for (const e of entries) {
    const bio = {
      fullName: e.name, firstName: e.r.firstName, lastName: e.r.lastName, position: e.r.position,
      heightIn: e.r.height === null ? null : Math.round(e.r.height), weightLb: e.r.weight, college: e.r.team, hometown: hometown(e.r),
    };
    let playerId = byCfbd.get(e.r.id);
    if (playerId === undefined) {
      const [p] = await tx.insert(players).values({ league: LEAGUE, ...bio }).returning({ id: players.id });
      playerId = p.id;
      byCfbd.set(e.r.id, playerId);
      await tx.insert(playerExternalIds).values({ provider: "cfbd", externalId: e.r.id, playerId }).onConflictDoNothing();
    } else {
      await tx.update(players).set({ ...bio, updatedAt: new Date() }).where(eq(players.id, playerId));
    }
    if (e.r.recruitIds.length) {
      await tx
        .insert(playerExternalIds)
        .values(e.r.recruitIds.map((id) => ({ provider: "cfbd_recruit", externalId: id, playerId: playerId! })))
        .onConflictDoNothing();
    }
  }

  const prev = await tx.execute<{ player_id: number; team_id: number; position: string | null; jersey_number: number | null; class_year: number | null }>(sql`
    SELECT DISTINCT ON (r.player_id) r.player_id, r.team_id, r.position, r.jersey_number, r.class_year
    FROM roster_snapshots r JOIN players p ON p.id = r.player_id
    WHERE r.season = ${season} AND p.league = ${LEAGUE}
    ORDER BY r.player_id, r.captured_at DESC, r.id DESC`);
  const latest = new Map(prev.map((p) => [p.player_id, fingerprint([p.team_id, p.position, p.jersey_number, p.class_year])]));
  const inserts = [];
  for (const e of entries) {
    const playerId = byCfbd.get(e.r.id)!;
    const fp = fingerprint([e.teamId, e.r.position, e.r.jersey, e.r.year]);
    if (latest.get(playerId) === fp) continue;
    latest.set(playerId, fp);
    inserts.push({
      playerId, teamId: e.teamId, season, week: 0, gameType: "REG", position: e.r.position, depthChartPosition: null,
      jerseyNumber: e.r.jersey, status: null, statusDetail: null, classYear: e.r.year, ingestRunId: runId,
    });
  }
  for (let i = 0; i < inserts.length; i += 500) await tx.insert(rosterSnapshots).values(inserts.slice(i, i + 500));
  return { written: inserts.length, warnings: dedupe(warnings) };
}

// ------------------------------------------------------------------- rankings

async function writePolls(tx: Tx, rows: PollWeekRow[], runId: number) {
  const warnings: string[] = [];
  const byCfbd = await teamMap(tx, "cfbd");
  const prev = await tx.execute<{ season: number; season_type: string; week: number; poll: string; release_hash: string }>(sql`
    SELECT DISTINCT ON (season, season_type, week, poll) season, season_type, week, poll, release_hash
    FROM poll_snapshots WHERE league = ${LEAGUE}
    ORDER BY season, season_type, week, poll, captured_at DESC, id DESC`);
  const latest = new Map(prev.map((p) => [`${p.season}:${p.season_type}:${p.week}:${p.poll}`, p.release_hash]));
  let written = 0;
  for (const w of rows) {
    for (const p of w.polls) {
      const key = `${w.season}:${w.seasonType}:${w.week}:${p.poll}`;
      const hash = fingerprint(p.ranks.map((r) => [r.teamId, r.rank, r.points, r.firstPlaceVotes]));
      if (latest.get(key) === hash) continue;
      const values = [];
      for (const r of p.ranks) {
        const teamId = byCfbd.get(String(r.teamId));
        if (teamId === undefined) {
          warnings.push(`${p.poll} week ${w.week}: team ${r.school} (${r.teamId}) unknown; skipped.`);
          continue;
        }
        values.push({
          league: LEAGUE, season: w.season, seasonType: w.seasonType, week: w.week, poll: p.poll, teamId, rank: r.rank,
          firstPlaceVotes: r.firstPlaceVotes, points: r.points, releaseHash: hash, ingestRunId: runId,
        });
      }
      if (values.length) await tx.insert(pollSnapshots).values(values);
      latest.set(key, hash);
      written += values.length;
    }
  }
  return { written, warnings: dedupe(warnings) };
}

// -------------------------------------------------------------------- coaches

async function writeCoaches(tx: Tx, rows: CoachRow[], runId: number, season: number) {
  const byCfbd = await teamMap(tx, "cfbd");
  let written = 0;
  for (const c of rows) {
    const name = `${c.firstName} ${c.lastName}`.trim();
    const [coach] = await tx
      .insert(coaches)
      .values({ league: LEAGUE, fullName: name })
      .onConflictDoUpdate({ target: [coaches.league, coaches.fullName], set: { fullName: name } })
      .returning({ id: coaches.id });
    for (const s of c.seasons.filter((x) => x.year === season)) {
      const teamId = byCfbd.get(String(s.teamId));
      if (teamId === undefined) continue;
      await tx
        .insert(teamCoachSeasons)
        .values({ teamId, season, coachId: coach.id, role: "head", ingestRunId: runId })
        .onConflictDoUpdate({
          target: [teamCoachSeasons.teamId, teamCoachSeasons.season, teamCoachSeasons.coachId, teamCoachSeasons.role],
          set: { ingestRunId: runId },
        });
      written++;
    }
  }
  return { written };
}

// ----------------------------------------------------------------------- draft

/**
 * Links college and NFL records for drafted players. CFBD's collegeAthleteId is
 * the athlete's ESPN id, which nflverse also carries for NFL players. A link is
 * made only when that id matches AND the names agree; anything else is reported.
 */
async function writeDraft(tx: Tx, rows: DraftPickRow[], runId: number) {
  const warnings: string[] = [];
  const bySchool = await teamMap(tx, "cfbd_school");
  const collegeByCfbd = await playerMap(tx, "cfbd");
  const nflByEspn = await playerMap(tx, "espn");
  let written = 0;

  for (const p of rows) {
    if (p.collegeAthleteId === null) continue;
    const espnId = String(p.collegeAthleteId);
    const nflId = nflByEspn.get(espnId);
    if (nflId === undefined) continue; // not on an imported NFL roster
    const [nfl] = await tx
      .select({ league: players.league, fullName: players.fullName, draftYear: players.draftYear, draftPick: players.draftPick })
      .from(players)
      .where(eq(players.id, nflId));
    if (!nfl || nfl.league !== "NFL") continue;
    const sameName = nameKey(nfl.fullName) === nameKey(p.name);
    const sameSlot = nfl.draftYear === p.year && nfl.draftPick === p.overall;
    const slotKnownAndDiffers = nfl.draftYear !== null && !sameSlot;
    // Link only when two independent signals agree with the shared ESPN id:
    //   the names match and the draft slot doesn't contradict it, or
    //   the last names and the exact draft slot match (covers "Sauce" / "Ahmad" Gardner).
    const linkable = (sameName && !slotKnownAndDiffers) || (sameSlot && lastNameKey(nfl.fullName) === lastNameKey(p.name));
    if (!linkable) {
      const why = slotKnownAndDiffers
        ? `nflverse lists draft ${nfl.draftYear} pick ${nfl.draftPick}, CFBD lists ${p.year} pick ${p.overall}`
        : `the names differ (${nfl.fullName} / ${p.name})`;
      const existingCollege = collegeByCfbd.get(espnId);
      if (existingCollege !== undefined) {
        const removed = await tx
          .delete(playerLinks)
          .where(and(eq(playerLinks.collegePlayerId, existingCollege), eq(playerLinks.nflPlayerId, nflId)))
          .returning({ id: playerLinks.id });
        if (removed.length) warnings.push(`Removed an earlier link for ${p.name}: ${why}.`);
      }
      warnings.push(`Not linked: ESPN id ${espnId} matches ${nfl.fullName}, but ${why}.`);
      continue;
    }

    let collegeId = collegeByCfbd.get(espnId);
    if (collegeId === undefined) {
      // Drafted before the imported college seasons: create the college record from the draft entry.
      const [c] = await tx
        .insert(players)
        .values({
          league: LEAGUE, fullName: p.name, position: p.position, college: p.collegeTeam,
          heightIn: p.height === null ? null : Math.round(p.height), weightLb: p.weight,
        })
        .returning({ id: players.id });
      collegeId = c.id;
      collegeByCfbd.set(espnId, collegeId);
      await tx.insert(playerExternalIds).values({ provider: "cfbd", externalId: espnId, playerId: collegeId }).onConflictDoNothing();
      const teamId = p.collegeTeam ? bySchool.get(p.collegeTeam) : undefined;
      if (teamId === undefined && p.collegeTeam) warnings.push(`${p.name}: college ${p.collegeTeam} not in the teams list.`);
    }
    const evidence =
      `${p.year} NFL Draft, round ${p.round}, pick ${p.overall} from ${p.collegeTeam ?? "unknown school"} (CFBD). ` +
      `ESPN athlete id ${espnId} matches the NFL record` +
      (sameName ? ", the names agree" : `, the last names agree (${nfl.fullName} / ${p.name})`) +
      (sameSlot ? ", and the nflverse draft slot is the same." : ".");
    const inserted = await tx
      .insert(playerLinks)
      .values({ collegePlayerId: collegeId, nflPlayerId: nflId, method: "cfbd_draft_espn_id", evidence, ingestRunId: runId })
      .onConflictDoUpdate({ target: [playerLinks.collegePlayerId, playerLinks.nflPlayerId], set: { evidence, ingestRunId: runId } })
      .returning({ id: playerLinks.id, createdAt: playerLinks.createdAt });
    written += inserted.length;
  }
  return { written, warnings: dedupe(warnings) };
}

function dedupe(list: string[]) {
  return [...new Set(list)];
}

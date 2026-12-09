/**
 * Database schema.
 *
 * Two rules shape every table here (spec §9):
 * 1. Entities are normalized and league-aware, so college football (issue #2)
 *    slots into the same tables as the NFL.
 * 2. History is never overwritten. Current state lives on the entity row;
 *    every change is also appended to a *_snapshots table, and every row that
 *    came from a provider records which ingest run wrote it.
 */
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const leagues = pgTable("leagues", {
  id: text("id").primaryKey(), // 'NFL' | 'NCAAF'
  name: text("name").notNull(),
});

// ---------------------------------------------------------------- provenance

export const dataSources = pgTable("data_sources", {
  key: text("key").primaryKey(), // e.g. 'nflverse'
  name: text("name").notNull(),
  homepage: text("homepage").notNull(),
  licenseNote: text("license_note").notNull(),
  createdAt: createdAt(),
});

export const ingestRuns = pgTable(
  "ingest_runs",
  {
    id: serial("id").primaryKey(),
    sourceKey: text("source_key").notNull().references(() => dataSources.key),
    dataset: text("dataset").notNull(), // e.g. 'teams', 'games', 'rosters:2026'
    sourceUrl: text("source_url").notNull(),
    status: text("status").notNull(), // running | success | unchanged | failed
    contentHash: text("content_hash"),
    rowsRead: integer("rows_read").notNull().default(0),
    rowsRejected: integer("rows_rejected").notNull().default(0),
    rowsWritten: integer("rows_written").notNull().default(0),
    error: text("error"),
    warnings: text("warnings"), // e.g. identity conflicts, unknown team codes
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("ingest_runs_dataset_idx").on(t.sourceKey, t.dataset, t.startedAt)],
);

// -------------------------------------------------------------- organization

export const conferences = pgTable(
  "conferences",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    name: text("name").notNull(), // 'AFC', 'AFC East', 'SEC'
    kind: text("kind").notNull(), // conference | division
    parentId: integer("parent_id"),
    abbr: text("abbr"),
    classification: text("classification"), // college: fbs | fcs | ii | iii
  },
  (t) => [uniqueIndex("conferences_league_name_uq").on(t.league, t.name)],
);

export const teams = pgTable(
  "teams",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    abbr: text("abbr").notNull(),
    name: text("name").notNull(),
    nickname: text("nickname"),
    divisionId: integer("division_id").references(() => conferences.id),
    colorPrimary: text("color_primary"),
    colorSecondary: text("color_secondary"),
    classification: text("classification"), // college: fbs | fcs | ii | iii
    city: text("city"),
    state: text("state"),
    venueName: text("venue_name"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("teams_league_abbr_uq").on(t.league, t.abbr)],
);

/** Every provider's identifier for a team, including historical aliases (LAR, OAK). */
export const teamExternalIds = pgTable(
  "team_external_ids",
  {
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    teamId: integer("team_id").notNull().references(() => teams.id),
  },
  (t) => [primaryKey({ columns: [t.provider, t.externalId] })],
);

export const coaches = pgTable(
  "coaches",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    fullName: text("full_name").notNull(),
  },
  (t) => [uniqueIndex("coaches_league_name_uq").on(t.league, t.fullName)],
);

/** Who coached a team in a season, and where we learned it. */
export const teamCoachSeasons = pgTable(
  "team_coach_seasons",
  {
    teamId: integer("team_id").notNull().references(() => teams.id),
    season: integer("season").notNull(),
    coachId: integer("coach_id").notNull().references(() => coaches.id),
    role: text("role").notNull(), // 'head'
    lastSeenGameId: integer("last_seen_game_id"),
    ingestRunId: integer("ingest_run_id").references(() => ingestRuns.id),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.season, t.coachId, t.role] })],
);

// ------------------------------------------------------------------- players

export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    fullName: text("full_name").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    position: text("position"),
    birthDate: date("birth_date"),
    heightIn: integer("height_in"),
    weightLb: integer("weight_lb"),
    college: text("college"),
    hometown: text("hometown"),
    rookieSeason: integer("rookie_season"),
    draftYear: integer("draft_year"),
    draftRound: integer("draft_round"),
    draftPick: integer("draft_pick"),
    draftTeamAbbr: text("draft_team_abbr"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("players_name_idx").on(t.league, t.lastName, t.firstName)],
);

/**
 * Identity map. One row per provider ID. This is what makes college-to-NFL
 * linking (spec §13) and cross-provider joins (Sleeper, ESPN, PFR) possible.
 */
export const playerExternalIds = pgTable(
  "player_external_ids",
  {
    provider: text("provider").notNull(), // gsis | espn | sleeper | pfr | sportradar | ...
    externalId: text("external_id").notNull(),
    playerId: integer("player_id").notNull().references(() => players.id),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.externalId] }),
    index("player_external_ids_player_idx").on(t.playerId),
  ],
);

/** A player's roster state, appended whenever it changes. Never overwritten. */
export const rosterSnapshots = pgTable(
  "roster_snapshots",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull().references(() => players.id),
    teamId: integer("team_id").notNull().references(() => teams.id),
    season: integer("season").notNull(),
    week: integer("week").notNull(),
    gameType: text("game_type").notNull(),
    position: text("position"),
    depthChartPosition: text("depth_chart_position"),
    jerseyNumber: integer("jersey_number"),
    status: text("status"),
    statusDetail: text("status_detail"),
    classYear: integer("class_year"), // college: 1 = freshman ... 5+
    ingestRunId: integer("ingest_run_id").notNull().references(() => ingestRuns.id),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("roster_snapshots_player_idx").on(t.playerId, t.season, t.capturedAt),
    index("roster_snapshots_team_idx").on(t.teamId, t.season, t.week),
  ],
);

// --------------------------------------------------------------------- games

export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    slug: text("slug").notNull(), // provider game id, used in URLs: 2026_14_DEN_NYJ
    season: integer("season").notNull(),
    gameType: text("game_type").notNull(), // REG | WC | DIV | CON | SB
    week: integer("week").notNull(),
    kickoffAt: timestamp("kickoff_at", { withTimezone: true }),
    homeTeamId: integer("home_team_id").notNull().references(() => teams.id),
    awayTeamId: integer("away_team_id").notNull().references(() => teams.id),
    neutralSite: boolean("neutral_site").notNull().default(false),
    divisionGame: boolean("division_game").notNull().default(false),
    conferenceGame: boolean("conference_game").notNull().default(false),
    kickoffTbd: boolean("kickoff_tbd").notNull().default(false),
    notes: text("notes"), // e.g. bowl or playoff name
    venueName: text("venue_name"),
    roof: text("roof"),
    surface: text("surface"),
    status: text("status").notNull(), // scheduled | final
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    overtime: boolean("overtime"),
    homeCoach: text("home_coach"),
    awayCoach: text("away_coach"),
    homeQbPlayerId: integer("home_qb_player_id").references(() => players.id),
    awayQbPlayerId: integer("away_qb_player_id").references(() => players.id),
    homeQbName: text("home_qb_name"),
    awayQbName: text("away_qb_name"),
    tempF: integer("temp_f"),
    windMph: integer("wind_mph"),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("games_league_slug_uq").on(t.league, t.slug),
    index("games_season_week_idx").on(t.league, t.season, t.week),
    index("games_kickoff_idx").on(t.kickoffAt),
  ],
);

export const gameExternalIds = pgTable(
  "game_external_ids",
  {
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    gameId: integer("game_id").notNull().references(() => games.id),
  },
  (t) => [primaryKey({ columns: [t.provider, t.externalId] })],
);

/** Every observed change to a game's status, score or kickoff. */
export const gameSnapshots = pgTable(
  "game_snapshots",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id").notNull().references(() => games.id),
    status: text("status").notNull(),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    kickoffAt: timestamp("kickoff_at", { withTimezone: true }),
    hash: text("hash").notNull(),
    ingestRunId: integer("ingest_run_id").notNull().references(() => ingestRuns.id),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("game_snapshots_game_idx").on(t.gameId, t.capturedAt)],
);

/**
 * Betting lines as published by a source, appended whenever they change, so
 * line movement can be reconstructed later (Phase 4). Lines from the
 * schedules dataset are not a live sportsbook feed; the UI says so.
 */
export const oddsSnapshots = pgTable(
  "odds_snapshots",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id").notNull().references(() => games.id),
    sourceKey: text("source_key").notNull().references(() => dataSources.key),
    spreadLine: real("spread_line"), // home perspective: positive = home favored
    totalLine: real("total_line"),
    homeMoneyline: integer("home_moneyline"),
    awayMoneyline: integer("away_moneyline"),
    homeSpreadOdds: integer("home_spread_odds"),
    awaySpreadOdds: integer("away_spread_odds"),
    overOdds: integer("over_odds"),
    underOdds: integer("under_odds"),
    hash: text("hash").notNull(),
    ingestRunId: integer("ingest_run_id").notNull().references(() => ingestRuns.id),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("odds_snapshots_game_idx").on(t.gameId, t.capturedAt)],
);

/**
 * Poll and ranking releases (AP, Coaches, CFP, FCS). A release is appended
 * whenever its contents change; the latest capture of a week is the current one.
 */
export const pollSnapshots = pgTable(
  "poll_snapshots",
  {
    id: serial("id").primaryKey(),
    league: text("league").notNull().references(() => leagues.id),
    season: integer("season").notNull(),
    seasonType: text("season_type").notNull(),
    week: integer("week").notNull(),
    poll: text("poll").notNull(),
    teamId: integer("team_id").notNull().references(() => teams.id),
    rank: integer("rank"),
    firstPlaceVotes: integer("first_place_votes"),
    points: integer("points"),
    releaseHash: text("release_hash").notNull(),
    ingestRunId: integer("ingest_run_id").notNull().references(() => ingestRuns.id),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("poll_snapshots_week_idx").on(t.league, t.season, t.poll, t.week, t.capturedAt)],
);

/**
 * One person, two careers: links a college player record to the NFL player
 * record for the same athlete. Every link records how it was made.
 */
export const playerLinks = pgTable(
  "player_links",
  {
    id: serial("id").primaryKey(),
    collegePlayerId: integer("college_player_id").notNull().references(() => players.id),
    nflPlayerId: integer("nfl_player_id").notNull().references(() => players.id),
    method: text("method").notNull(), // e.g. 'cfbd_draft_espn_id'
    evidence: text("evidence").notNull(),
    ingestRunId: integer("ingest_run_id").references(() => ingestRuns.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("player_links_uq").on(t.collegePlayerId, t.nflPlayerId)],
);

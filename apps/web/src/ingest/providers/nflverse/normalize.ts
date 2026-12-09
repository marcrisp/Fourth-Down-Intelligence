/**
 * nflverse: row validation and normalization. Pure functions, no I/O.
 *
 * Every row is validated. A row that fails is rejected and counted, never
 * patched with a guess. The loader fails the whole dataset if too many rows
 * are rejected, because that usually means the upstream format changed.
 */
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { easternToInstant } from "@/lib/time";

export const SOURCE = {
  key: "nflverse",
  name: "nflverse",
  homepage: "https://github.com/nflverse/nflverse-data",
  licenseNote:
    "nflverse-data releases are licensed CC-BY-4.0 (attribution required). Schedules come from Lee Sharpe's nfldata. The repository does not state who owns the underlying NFL data, so commercial use is pending review. Not a live feed.",
} as const;

const BASE = "https://github.com/nflverse/nflverse-data/releases/download";
export const URLS = {
  teams: `${BASE}/teams/teams_colors_logos.csv`,
  games: `${BASE}/schedules/games.csv`,
  players: `${BASE}/players/players.csv`,
  roster: (season: number) => `${BASE}/rosters/roster_${season}.csv`,
};

/** Historical abbreviations that map onto a current franchise. */
export const TEAM_ALIASES: Record<string, string> = { LAR: "LA", OAK: "LV", SD: "LAC", STL: "LA" };

// ------------------------------------------------------------------ helpers

const str = z.string().transform((v) => (v.trim() === "" ? null : v.trim()));
const reqStr = z.string().trim().min(1);
const int = str.transform((v, ctx) => {
  if (v === null) return null;
  const n = Number(v);
  if (!Number.isInteger(n)) {
    ctx.addIssue({ code: "custom", message: `not an integer: ${v}` });
    return z.NEVER;
  }
  return n;
});
const num = str.transform((v, ctx) => {
  if (v === null) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) {
    ctx.addIssue({ code: "custom", message: `not a number: ${v}` });
    return z.NEVER;
  }
  return n;
});
const bool01 = str.transform((v) => (v === null ? null : v === "1"));
const isoDate = str.refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "bad date");

export function readCsv(text: string): Record<string, string>[] {
  return parse(text, { columns: true, skip_empty_lines: true, relax_column_count: false });
}

export interface Rejected {
  row: number;
  reason: string;
}

export function validateRows<T>(rows: unknown[], schema: z.ZodType<T>) {
  const ok: T[] = [];
  const rejected: Rejected[] = [];
  rows.forEach((r, i) => {
    const res = schema.safeParse(r);
    if (res.success) ok.push(res.data);
    else rejected.push({ row: i + 2, reason: res.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ") });
  });
  return { ok, rejected };
}

// -------------------------------------------------------------------- teams

export const TeamRow = z.object({
  team_abbr: reqStr,
  team_name: reqStr,
  team_nick: str,
  team_conf: reqStr,
  team_division: reqStr,
  team_color: str,
  team_color2: str,
});
export type TeamRow = z.infer<typeof TeamRow>;

export interface NormalizedTeam {
  abbr: string;
  name: string;
  nickname: string | null;
  conference: string;
  division: string;
  colorPrimary: string | null;
  colorSecondary: string | null;
}

/** Drops historical aliases; they are recorded as external ids of the current team instead. */
export function normalizeTeams(rows: TeamRow[]): { teams: NormalizedTeam[]; aliases: Record<string, string> } {
  const teams = rows
    .filter((r) => !(r.team_abbr in TEAM_ALIASES))
    .map((r) => ({
      abbr: r.team_abbr,
      name: r.team_name,
      nickname: r.team_nick,
      conference: r.team_conf,
      division: r.team_division,
      colorPrimary: r.team_color,
      colorSecondary: r.team_color2,
    }));
  return { teams, aliases: TEAM_ALIASES };
}

// -------------------------------------------------------------------- games

export const GameRow = z.object({
  game_id: reqStr,
  season: int.pipe(z.number()),
  game_type: z.enum(["REG", "WC", "DIV", "CON", "SB"]),
  week: int.pipe(z.number()),
  gameday: isoDate,
  gametime: str,
  away_team: reqStr,
  away_score: int,
  home_team: reqStr,
  home_score: int,
  location: str,
  overtime: bool01,
  gsis: str,
  pfr: str,
  espn: str,
  away_moneyline: int,
  home_moneyline: int,
  spread_line: num,
  away_spread_odds: int,
  home_spread_odds: int,
  total_line: num,
  under_odds: int,
  over_odds: int,
  div_game: bool01,
  roof: str,
  surface: str,
  temp: int,
  wind: int,
  away_qb_id: str,
  home_qb_id: str,
  away_qb_name: str,
  home_qb_name: str,
  away_coach: str,
  home_coach: str,
  stadium: str,
});
export type GameRow = z.infer<typeof GameRow>;

export interface NormalizedGame {
  slug: string;
  season: number;
  gameType: string;
  week: number;
  kickoffAt: Date | null;
  homeAbbr: string;
  awayAbbr: string;
  neutralSite: boolean;
  divisionGame: boolean;
  venueName: string | null;
  roof: string | null;
  surface: string | null;
  status: "scheduled" | "final";
  homeScore: number | null;
  awayScore: number | null;
  overtime: boolean | null;
  homeCoach: string | null;
  awayCoach: string | null;
  homeQbGsis: string | null;
  awayQbGsis: string | null;
  homeQbName: string | null;
  awayQbName: string | null;
  tempF: number | null;
  windMph: number | null;
  externalIds: { provider: string; externalId: string }[];
  odds: NormalizedOdds | null;
}

export interface NormalizedOdds {
  spreadLine: number | null;
  totalLine: number | null;
  homeMoneyline: number | null;
  awayMoneyline: number | null;
  homeSpreadOdds: number | null;
  awaySpreadOdds: number | null;
  overOdds: number | null;
  underOdds: number | null;
}

export const canonicalAbbr = (abbr: string) => TEAM_ALIASES[abbr] ?? abbr;

export function normalizeGame(r: GameRow): NormalizedGame {
  // A game is final only when both scores are present. Partial data stays scheduled.
  const final = r.home_score !== null && r.away_score !== null;
  const odds: NormalizedOdds = {
    spreadLine: r.spread_line,
    totalLine: r.total_line,
    homeMoneyline: r.home_moneyline,
    awayMoneyline: r.away_moneyline,
    homeSpreadOdds: r.home_spread_odds,
    awaySpreadOdds: r.away_spread_odds,
    overOdds: r.over_odds,
    underOdds: r.under_odds,
  };
  const hasOdds = Object.values(odds).some((v) => v !== null);
  const externalIds = (
    [
      ["nflverse", r.game_id],
      ["gsis", r.gsis],
      ["pfr", r.pfr],
      ["espn", r.espn],
    ] as const
  )
    .filter(([, id]) => id)
    .map(([provider, externalId]) => ({ provider, externalId: externalId as string }));

  return {
    slug: r.game_id,
    season: r.season,
    gameType: r.game_type,
    week: r.week,
    kickoffAt: easternToInstant(r.gameday, r.gametime),
    homeAbbr: canonicalAbbr(r.home_team),
    awayAbbr: canonicalAbbr(r.away_team),
    neutralSite: r.location === "Neutral",
    divisionGame: r.div_game === true,
    venueName: r.stadium,
    roof: r.roof,
    surface: r.surface,
    status: final ? "final" : "scheduled",
    homeScore: final ? r.home_score : null,
    awayScore: final ? r.away_score : null,
    overtime: final ? r.overtime : null,
    homeCoach: r.home_coach,
    awayCoach: r.away_coach,
    homeQbGsis: r.home_qb_id,
    awayQbGsis: r.away_qb_id,
    homeQbName: r.home_qb_name,
    awayQbName: r.away_qb_name,
    tempF: r.temp,
    windMph: r.wind,
    externalIds,
    odds: hasOdds ? odds : null,
  };
}

// ------------------------------------------------------------------ rosters

export const RosterRow = z.object({
  season: int.pipe(z.number()),
  team: reqStr,
  position: str,
  depth_chart_position: str,
  jersey_number: int,
  status: str,
  full_name: reqStr,
  first_name: str,
  last_name: str,
  birth_date: isoDate,
  height: int,
  weight: int,
  college: str,
  gsis_id: reqStr,
  espn_id: str,
  sportradar_id: str,
  yahoo_id: str,
  rotowire_id: str,
  pff_id: str,
  pfr_id: str,
  fantasy_data_id: str,
  sleeper_id: str,
  week: int,
  game_type: str,
  status_description_abbr: str,
  entry_year: int,
  rookie_year: int,
  draft_club: str,
  draft_number: int,
});
export type RosterRow = z.infer<typeof RosterRow>;

export interface NormalizedRosterEntry {
  gsisId: string;
  teamAbbr: string;
  season: number;
  week: number;
  gameType: string;
  position: string | null;
  depthChartPosition: string | null;
  jerseyNumber: number | null;
  status: string | null;
  statusDetail: string | null;
  player: {
    fullName: string;
    firstName: string | null;
    lastName: string | null;
    position: string | null;
    birthDate: string | null;
    heightIn: number | null;
    weightLb: number | null;
    college: string | null;
    rookieSeason: number | null;
  };
  externalIds: { provider: string; externalId: string }[];
}

const ROSTER_ID_COLUMNS = [
  ["gsis", "gsis_id"],
  ["espn", "espn_id"],
  ["sportradar", "sportradar_id"],
  ["yahoo", "yahoo_id"],
  ["rotowire", "rotowire_id"],
  ["pff", "pff_id"],
  ["pfr", "pfr_id"],
  ["fantasy_data", "fantasy_data_id"],
  ["sleeper", "sleeper_id"],
] as const;

export function normalizeRosterRow(r: RosterRow): NormalizedRosterEntry {
  return {
    gsisId: r.gsis_id,
    teamAbbr: canonicalAbbr(r.team),
    season: r.season,
    week: r.week ?? 0,
    gameType: r.game_type ?? "REG",
    position: r.position,
    depthChartPosition: r.depth_chart_position,
    jerseyNumber: r.jersey_number,
    status: r.status,
    statusDetail: r.status_description_abbr,
    player: {
      fullName: r.full_name,
      firstName: r.first_name,
      lastName: r.last_name,
      position: r.position,
      birthDate: r.birth_date,
      heightIn: r.height,
      weightLb: r.weight,
      college: r.college,
      rookieSeason: r.rookie_year ?? r.entry_year,
    },
    externalIds: ROSTER_ID_COLUMNS.map(([provider, col]) => ({ provider, externalId: r[col] }))
      .filter((x): x is { provider: (typeof ROSTER_ID_COLUMNS)[number][0]; externalId: string } => !!x.externalId),
  };
}

// ------------------------------------------------------------------ players

/** Used only to enrich players we already know from rosters with draft details. */
export const PlayerRow = z.object({
  gsis_id: str,
  display_name: str,
  draft_year: int,
  draft_round: int,
  draft_pick: int,
  draft_team: str,
});
export type PlayerRow = z.infer<typeof PlayerRow>;

// --------------------------------------------------------------- derivations

/** Stable fingerprint of the fields that matter, for change detection. */
export function fingerprint(values: unknown[]): string {
  return JSON.stringify(values, (_k, v) => (v instanceof Date ? v.toISOString() : v));
}

/**
 * CollegeFootballData (CFBD): endpoints, row validation and normalization.
 * Pure functions, no I/O. Responses are JSON arrays; each element is a row.
 */
import { z } from "zod";

export const SOURCE = {
  key: "cfbd",
  name: "CollegeFootballData",
  homepage: "https://collegefootballdata.com",
  licenseNote:
    "Data provided by CollegeFootballData.com. Commercial use is permitted under its terms; the data may not be redistributed as a standalone dataset, raw feed or mirror, or presented as official NCAA data. Free tier: 1,000 calls a month shared with college basketball. Not a live feed on this tier.",
} as const;

const BASE = "https://api.collegefootballdata.com";
export const URLS = {
  info: `${BASE}/info`,
  teams: (year: number) => `${BASE}/teams?year=${year}`,
  conferences: `${BASE}/conferences`,
  games: (year: number, classification: "fbs" | "fcs") => `${BASE}/games?year=${year}&seasonType=both&classification=${classification}`,
  roster: (year: number, classification: "fbs" | "fcs") => `${BASE}/roster?year=${year}&classification=${classification}`,
  rankings: (year: number) => `${BASE}/rankings?year=${year}&seasonType=both`,
  coaches: (year: number) => `${BASE}/coaches?year=${year}`,
  draft: (year: number) => `${BASE}/draft/picks?year=${year}`,
};

export const parseJson = (text: string): unknown[] => {
  const v: unknown = JSON.parse(text);
  if (!Array.isArray(v)) throw new Error("Expected a JSON array from CFBD");
  return v;
};

const nstr = z.string().nullish().transform((v) => (v == null || v.trim() === "" ? null : v.trim()));
const nint = z.number().int().nullish().transform((v) => v ?? null);
const nnum = z.number().nullish().transform((v) => v ?? null);

// --------------------------------------------------------------------- teams

export const TeamRow = z.object({
  id: z.number().int(),
  school: z.string().min(1),
  mascot: nstr,
  abbreviation: nstr,
  conference: nstr,
  classification: nstr,
  color: nstr,
  alternateColor: nstr,
  location: z
    .object({ name: nstr, city: nstr, state: nstr })
    .nullish()
    .transform((v) => v ?? null),
});
export type TeamRow = z.infer<typeof TeamRow>;

export const ConferenceRow = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  abbreviation: nstr,
  classification: nstr,
});
export type ConferenceRow = z.infer<typeof ConferenceRow>;

// --------------------------------------------------------------------- games

export const GameRow = z.object({
  id: z.number().int(),
  season: z.number().int(),
  week: z.number().int(),
  seasonType: z.string(),
  startDate: z.string(),
  startTimeTBD: z.boolean().nullish().transform((v) => v ?? false),
  completed: z.boolean(),
  neutralSite: z.boolean().nullish().transform((v) => v ?? false),
  conferenceGame: z.boolean().nullish().transform((v) => v ?? false),
  venue: nstr,
  homeId: z.number().int(),
  homeTeam: z.string().min(1),
  homeClassification: nstr,
  homePoints: nint,
  awayId: z.number().int(),
  awayTeam: z.string().min(1),
  awayClassification: nstr,
  awayPoints: nint,
  notes: nstr,
});
export type GameRow = z.infer<typeof GameRow>;

export interface NormalizedCollegeGame {
  slug: string;
  season: number;
  gameType: "REG" | "POST";
  week: number;
  kickoffAt: Date | null;
  kickoffTbd: boolean;
  homeCfbdId: number;
  awayCfbdId: number;
  neutralSite: boolean;
  conferenceGame: boolean;
  venueName: string | null;
  notes: string | null;
  status: "scheduled" | "final";
  homeScore: number | null;
  awayScore: number | null;
}

export function normalizeCollegeGame(r: GameRow): NormalizedCollegeGame | null {
  // Only regular and postseason games; spring and all-star games are out of scope.
  if (r.seasonType !== "regular" && r.seasonType !== "postseason") return null;
  const d = new Date(r.startDate);
  // A game is final only when CFBD marks it completed and both scores are present.
  const final = r.completed && r.homePoints !== null && r.awayPoints !== null;
  return {
    slug: String(r.id),
    season: r.season,
    gameType: r.seasonType === "regular" ? "REG" : "POST",
    week: r.week,
    kickoffAt: Number.isNaN(d.getTime()) ? null : d,
    kickoffTbd: r.startTimeTBD,
    homeCfbdId: r.homeId,
    awayCfbdId: r.awayId,
    neutralSite: r.neutralSite,
    conferenceGame: r.conferenceGame,
    venueName: r.venue,
    notes: r.notes,
    status: final ? "final" : "scheduled",
    homeScore: final ? r.homePoints : null,
    awayScore: final ? r.awayPoints : null,
  };
}

// ------------------------------------------------------------------- rosters

export const RosterRow = z.object({
  id: z.string().min(1),
  firstName: nstr,
  lastName: nstr,
  team: z.string().min(1),
  height: nnum,
  weight: nint,
  jersey: nint,
  year: nint,
  position: nstr,
  homeCity: nstr,
  homeState: nstr,
  homeCountry: nstr,
  recruitIds: z.array(z.string()).nullish().transform((v) => v ?? []),
});
export type RosterRow = z.infer<typeof RosterRow>;

export function hometown(r: RosterRow): string | null {
  const place = [r.homeCity, r.homeState].filter(Boolean).join(", ");
  if (!place) return r.homeCountry && r.homeCountry !== "USA" ? r.homeCountry : null;
  return r.homeCountry && r.homeCountry !== "USA" ? `${place}, ${r.homeCountry}` : place;
}

export function fullName(first: string | null, last: string | null): string | null {
  const n = [first, last].filter(Boolean).join(" ").trim();
  return n || null;
}

// ------------------------------------------------------------------ rankings

const PollRank = z.object({
  rank: nint,
  teamId: z.number().int(),
  school: z.string(),
  firstPlaceVotes: nint,
  points: nint,
});
export const PollWeekRow = z.object({
  season: z.number().int(),
  seasonType: z.string(),
  week: z.number().int(),
  polls: z.array(z.object({ poll: z.string().min(1), ranks: z.array(PollRank) })),
});
export type PollWeekRow = z.infer<typeof PollWeekRow>;

// ------------------------------------------------------------------- coaches

export const CoachRow = z.object({
  firstName: z.string(),
  lastName: z.string(),
  seasons: z.array(z.object({ teamId: z.number().int(), year: z.number().int() })),
});
export type CoachRow = z.infer<typeof CoachRow>;

// --------------------------------------------------------------------- draft

export const DraftPickRow = z.object({
  collegeAthleteId: nint,
  nflAthleteId: nint,
  collegeId: nint,
  collegeTeam: nstr,
  nflTeam: nstr,
  year: z.number().int(),
  overall: nint,
  round: nint,
  pick: nint,
  name: z.string().min(1),
  position: nstr,
  height: nnum,
  weight: nint,
});
export type DraftPickRow = z.infer<typeof DraftPickRow>;

/** Normalize a name for comparison: case, punctuation and suffixes ignored. */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[.'’-]/g, "")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Last word of a name after normalization, e.g. "gardner". */
export function lastNameKey(name: string): string {
  const parts = nameKey(name).split(" ");
  return parts[parts.length - 1] ?? "";
}

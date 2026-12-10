/**
 * Provider schedules give kickoff as a US Eastern wall-clock date and time.
 * Convert to a real instant, handling daylight saving correctly.
 */
const ET = "America/New_York";

function zonedParts(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
}

/** '2026-12-13' + '13:00' (Eastern) -> Date. Returns null if either part is missing or malformed. */
export function easternToInstant(day: string | null | undefined, time: string | null | undefined): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? "");
  const t = /^(\d{1,2}):(\d{2})$/.exec(time ?? "");
  if (!d || !t) return null;
  const wall = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
  // Start from the wall clock read as UTC, then correct by the zone's offset at that instant.
  let guess = wall;
  for (let i = 0; i < 3; i++) {
    const diff = zonedParts(guess, ET) - wall;
    if (diff === 0) break;
    guess -= diff;
  }
  return new Date(guess);
}

export function formatKickoff(d: Date | null, opts: { withDate?: boolean } = {}): string {
  if (!d) return "Time TBD";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: ET,
    weekday: opts.withDate === false ? undefined : "short",
    month: opts.withDate === false ? undefined : "short",
    day: opts.withDate === false ? undefined : "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(d);
}

export function formatTimestamp(d: Date | null | undefined): string {
  if (!d) return "never";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: ET, month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(d);
}

/** For games whose start time hasn't been announced. */
export function formatKickoffDate(d: Date | null): string {
  if (!d) return "Date TBD";
  return new Intl.DateTimeFormat("en-US", { timeZone: ET, weekday: "short", month: "short", day: "numeric" }).format(d) + ", time TBD";
}

/** Kickoff split for compact cards: "Sun, Dec 14" and "1:00 PM EST". */
export function kickoffParts(d: Date | null, tbd = false): { day: string; time: string } {
  if (!d) return { day: "Date TBD", time: "TBD" };
  const day = new Intl.DateTimeFormat("en-US", { timeZone: ET, weekday: "short", month: "short", day: "numeric" }).format(d);
  if (tbd) return { day, time: "Time TBD" };
  return { day, time: new Intl.DateTimeFormat("en-US", { timeZone: ET, hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d) };
}

/**
 * Which URL paths name a database entity, and how to recognise a well-formed id.
 * Pure: shared by Proxy (to return a real 404) and its tests.
 */
export type EntityKind = "nfl-team" | "nfl-player" | "nfl-game" | "college-team" | "college-player" | "college-game";

const ROUTES: { re: RegExp; kind: EntityKind; valid: (key: string) => boolean }[] = [
  { re: /^\/nfl\/teams\/([^/]+)\/?$/, kind: "nfl-team", valid: (k) => /^[A-Za-z]{2,3}$/.test(k) },
  { re: /^\/nfl\/players\/([^/]+)\/?$/, kind: "nfl-player", valid: (k) => /^[1-9]\d{0,9}$/.test(k) },
  { re: /^\/nfl\/games\/([^/]+)\/?$/, kind: "nfl-game", valid: (k) => /^\d{4}_\d{2}_[A-Z]{2,3}_[A-Z]{2,3}$/.test(k) },
  { re: /^\/college\/teams\/([^/]+)\/?$/, kind: "college-team", valid: (k) => /^\d{1,9}$/.test(k) },
  { re: /^\/college\/players\/([^/]+)\/?$/, kind: "college-player", valid: (k) => /^[1-9]\d{0,9}$/.test(k) },
  { re: /^\/college\/games\/([^/]+)\/?$/, kind: "college-game", valid: (k) => /^\d{1,12}$/.test(k) },
];

/** Returns the entity a path refers to, or null if the path isn't an entity page. `valid` false means the id is malformed. */
export function parseEntityPath(pathname: string): { kind: EntityKind; key: string; valid: boolean } | null {
  for (const r of ROUTES) {
    const m = r.re.exec(pathname);
    if (m) {
      const key = decodeURIComponent(m[1]);
      return { kind: r.kind, key, valid: r.valid(key) };
    }
  }
  return null;
}

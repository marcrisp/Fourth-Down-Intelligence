import localFont from "next/font/local";

/*
 * Football display fonts, self-hosted from the owner's font collection (licences: docs/ASSETS.md "Fonts",
 * credits at /credits). Only the base display face is preloaded; team faces load the first time a page
 * names that team.
 */

/** Collegiate block for headings site-wide. */
// unicode-range keeps each face to the characters it draws well; digits (the athletic 0 reads as 8)
// and anything else (–, →, ·, ’) fall through to the next font in the stack. size-adjust scales each
// face so its capitals stand as tall as Archivo's (68.6% of the em, measured in Chrome), so mixed faces
// in one line read at one size. adjustFontFallback is off so those characters reach Archivo, not
// next/font's generated Arial fallback, which sits first in the stack otherwise.
export const displayFont = localFont({
  src: "./indian-steeds.otf", variable: "--font-display-athletic", display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0020-002F, U+003A-007E" }, { prop: "size-adjust", value: "97.4%" }],
});

/** Fallback face for any team without its own font (most NFL clubs and every college team). */
export const teamGeneric = localFont({ src: "./killer-college.ttf", variable: "--font-team", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "100.3%" }] });

// next/font needs literal options, so each face is spelled out.
export const teamDet = localFont({ src: "./team-det.ttf", variable: "--font-team-det", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "85.8%" }] });
export const teamJax = localFont({ src: "./team-jax.ttf", variable: "--font-team-jax", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "98.0%" }] });
export const teamLac = localFont({ src: "./team-lac.ttf", variable: "--font-team-lac", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "98.0%" }] });
export const teamMia = localFont({ src: "./team-mia.ttf", variable: "--font-team-mia", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "85.8%" }] });
export const teamMin = localFont({ src: "./team-min.ttf", variable: "--font-team-min", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "98.0%" }] });
export const teamPhi = localFont({ src: "./team-phi.otf", variable: "--font-team-phi", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "93.7%" }] });
export const teamSea = localFont({ src: "./team-sea.ttf", variable: "--font-team-sea", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "85.8%" }] });
export const teamTb = localFont({ src: "./team-tb.ttf", variable: "--font-team-tb", display: "swap", adjustFontFallback: false, preload: false, declarations: [{ prop: "unicode-range", value: "U+0020, U+0041-005A, U+0061-007A" }, { prop: "size-adjust", value: "97.7%" }] });

/** Every font's CSS variable class, for <html>. */
export const fontVariables = [displayFont, teamGeneric, teamDet, teamJax, teamLac, teamMia, teamMin, teamPhi, teamSea, teamTb].map((f) => f.variable).join(" ");

/** NFL abbreviations with their own face; anything else uses --font-team. */
export const TEAM_FONTS = new Set(["DET", "JAX", "LAC", "MIA", "MIN", "PHI", "SEA", "TB"]);

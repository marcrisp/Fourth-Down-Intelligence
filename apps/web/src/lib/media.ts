/**
 * Outside media the site shows: openly licensed photos (Wikimedia Commons) and YouTube film-breakdown
 * channels. Every entry is a real, checked source (ADR-0003); credits render at /credits.
 * Photos are resized and re-encoded as WebP in public/photos/ ("modified" for the licence notice).
 */

export interface Photo {
  src: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

export const PHOTOS = {
  heroNightGame: {
    src: "/photos/hero-night-game.webp", title: "A night game at Princeton Stadium", author: "Kenneth C. Zirkel",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", source: "https://commons.wikimedia.org/wiki/File:A_night_game_at_Princeton_Stadium.jpg",
  },
  nightStadium: {
    src: "/photos/atmos-night-stadium.webp", title: "Roosevelt Stadium night 2", author: "JonRidinger",
    license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", source: "https://commons.wikimedia.org/wiki/File:Roosevelt_Stadium_night_2.jpg",
  },
  goalPostSunrise: {
    src: "/photos/goal-post-sunrise.webp", title: "Goal post on Churchill High School's football field", author: "Rick Obst",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", source: "https://commons.wikimedia.org/wiki/File:Goal_post_on_Churchill_High_School%27s_football_field.jpg",
  },
  fiftyYardLine: {
    src: "/photos/fifty-yard-line.webp", title: "Churchill High School football field on the 50 yard line", author: "Rick Obst",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", source: "https://commons.wikimedia.org/wiki/File:Churchill_High_School_football_field_on_the_50_yard_line.jpg",
  },
  lightTowersSunset: {
    src: "/photos/light-towers-sunset.webp", title: "Ratliff stadium", author: "Zorin09",
    license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", source: "https://commons.wikimedia.org/wiki/File:Ratliff_stadium.JPG",
  },
  nightSideline: {
    src: "/photos/night-sideline.webp", title: "A night game at Duane Stadium at Merrimack College", author: "Kenneth C. Zirkel",
    license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", source: "https://commons.wikimedia.org/wiki/File:A_night_game_at_Duane_Stadium_at_Merrimack_College.jpg",
  },
} satisfies Record<string, Photo>;

/** Display fonts in apps/web/src/fonts (from the owner's collection, via FontSpace). */
export const FONTS = [
  { name: "Indian Steeds", use: "Headings site-wide", license: "Freeware; commercial use requires a donation", source: "https://www.fontspace.com/indian-steeds-2-font-f91139" },
  { name: "Killer College", use: "Team names without their own face", license: "Freeware, non-commercial", source: "https://www.fontspace.com/killer-college-font-f23490" },
  { name: "NFL Detroit Lions", use: "Lions", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-detroit-lions-font-f20183" },
  { name: "NFL Jacksonville Jaguars", use: "Jaguars", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-jacksonville-jaguars-font-f20180" },
  { name: "NFL San Diego Chargers", use: "Chargers", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-san-diego-chargers-font-f20181" },
  { name: "NFL Miami Dolphins", use: "Dolphins", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-miami-dolphins-font-f20182" },
  { name: "NFL Minnesota Vikings", use: "Vikings", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-minnesota-vikings-font-f20179" },
  { name: "Go Eagles", use: "Eagles", license: "Freeware, non-commercial", source: "https://www.fontspace.com/go-eagles-font-f173244" },
  { name: "NFL Seattle Seahawks Flat", use: "Seahawks", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-seattle-seahawks-flat-font-f20177" },
  { name: "NFL Tampa Bay Buccaneers", use: "Buccaneers", license: "Freeware, non-commercial", source: "https://www.fontspace.com/nfl-tampa-bay-buccaneers-font-f20468" },
];

export interface FilmChannel {
  name: string;
  league: "nfl" | "college";
  url: string;
  /** YouTube channel id, for the public uploads feed. */
  channelId: string;
  /** What the channel covers, from its own channel description. */
  about: string;
}

/** YouTube channels for film breakdowns. Handles and channel ids checked against youtube.com on 2026-12-09/10. */
export const FILM_CHANNELS: FilmChannel[] = [
  { name: "Brett Kollmann", league: "nfl", url: "https://www.youtube.com/@BrettKollmann", channelId: "UCYzfVBuCfGz-oF3aOCGgO5g", about: "Scheme and player film breakdowns for all 32 teams." },
  { name: "The QB School", league: "nfl", url: "https://www.youtube.com/@TheQBSchool", channelId: "UCGfxHp2yuimtLsFaq1r7aIQ", about: "Quarterback play broken down snap by snap, for fans, players and coaches." },
  { name: "Cover 1", league: "nfl", url: "https://www.youtube.com/@Cover1", channelId: "UClL6eJS1s8xmRoYRQbYgxQQ", about: "The complexities of football made accessible: X's and O's film rooms." },
  { name: "NFL Films", league: "nfl", url: "https://www.youtube.com/@NFLFilms", channelId: "UCY3NEq2LYrmdoGkevo9BH5A", about: "The league's own film studio: mic'd-up and game film features." },
  { name: "The Joel Klatt Show", league: "college", url: "https://www.youtube.com/@JoelKlattShow", channelId: "UCJn33SOv86632dLg_qVVlcg", about: "FOX Sports analyst Joel Klatt breaks down college football's biggest games." },
  { name: "Josh Pate's College Football Show", league: "college", url: "https://www.youtube.com/@JoshPateCFB", channelId: "UCg-q_MDeWQrjizr1VPLEpYg", about: "College football news, reactions, predictions and rankings." },
  { name: "College Football Nerds", league: "college", url: "https://www.youtube.com/@CollegeFootballNerds", channelId: "UCyuSWrvwBP2j2Wowuoio0vw", about: "Analytics-driven previews of big games and weekly Saturday recaps." },
  { name: "King Cold Sports", league: "college", url: "https://www.youtube.com/@KingColdSports", channelId: "UCyELf6Y5iYSJpyf8ShW6WDg", about: "College football, recruiting and NFL Draft film breakdowns." },
];

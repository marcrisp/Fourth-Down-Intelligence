import Link from "next/link";
import { BrandMark, Icon, type IconName } from "@/components/brand";

/** The spec's nine sections. Unbuilt ones are listed, marked with the phase that delivers them, and not linked. */
export const NAV: { label: string; icon: IconName; href?: string; phase?: string }[] = [
  { label: "Home", icon: "home", href: "/" },
  { label: "NFL", icon: "football", href: "/nfl" },
  { label: "College Football", icon: "football", href: "/college" },
  { label: "Live Scores", icon: "live", phase: "Phase 2" },
  { label: "Betting Analytics", icon: "betting", phase: "Phase 4" },
  { label: "Fantasy Football", icon: "fantasy", phase: "Phase 3" },
  { label: "Player Rankings", icon: "analytics", phase: "Phase 3" },
  { label: "News", icon: "news", phase: "Phase 2" },
  { label: "My Watchlist", icon: "watchlist", phase: "Needs accounts" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header__in">
        <Link href="/" className="brand" aria-label="Fourth Down Intelligence, home">
          <BrandMark />
          <span>Fourth Down <span className="brand__soft">Intelligence</span></span>
        </Link>
        <form action="/search" className="search" role="search" aria-label="Site search">
          <label htmlFor="q" className="vh">Search players</label>
          <input id="q" name="q" type="search" placeholder="Search NFL and college players" autoComplete="off" minLength={2} />
        </form>
      </div>
      <nav className="wrap nav" aria-label="Sections">
        <ul>
          {NAV.map((n) =>
            n.href ? (
              <li key={n.label}><Link href={n.href}><Icon name={n.icon} />{n.label}</Link></li>
            ) : (
              <li key={n.label}>
                <span className="nav__off" aria-disabled="true" title={`Not built yet: ${n.phase}`}>
                  <Icon name={n.icon} />{n.label} <span className="nav__phase">{n.phase}</span>
                </span>
              </li>
            ),
          )}
        </ul>
      </nav>
    </header>
  );
}

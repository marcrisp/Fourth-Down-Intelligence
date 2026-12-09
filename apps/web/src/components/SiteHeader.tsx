import Link from "next/link";

/** The spec's nine sections. Unbuilt ones are listed, marked with the phase that delivers them, and not linked. */
const NAV: { label: string; href?: string; phase?: string }[] = [
  { label: "Home", href: "/" },
  { label: "NFL", href: "/nfl" },
  { label: "College Football", href: "/college" },
  { label: "Live Scores", phase: "Phase 2" },
  { label: "Betting Analytics", phase: "Phase 4" },
  { label: "Fantasy Football", phase: "Phase 3" },
  { label: "Player Rankings", phase: "Phase 3" },
  { label: "News", phase: "Phase 2" },
  { label: "My Watchlist", phase: "Needs accounts" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header__in">
        <Link href="/" className="brand" aria-label="Fourth Down Intelligence, home">
          <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="4" width="18" height="16" rx="2" /><rect x="15" y="20" width="2" height="9" /></svg>
          <span>Fourth Down <span className="brand__soft">Intelligence</span></span>
        </Link>
        <form action="/search" className="search" role="search">
          <label htmlFor="q" className="vh">Search players</label>
          <input id="q" name="q" type="search" placeholder="Search NFL and college players" autoComplete="off" minLength={2} />
        </form>
      </div>
      <nav className="wrap nav" aria-label="Sections">
        <ul>
          {NAV.map((n) =>
            n.href ? (
              <li key={n.label}><Link href={n.href}>{n.label}</Link></li>
            ) : (
              <li key={n.label}>
                <span className="nav__off" aria-disabled="true" title={`Not built yet: ${n.phase}`}>
                  {n.label} <span className="nav__phase">{n.phase}</span>
                </span>
              </li>
            ),
          )}
        </ul>
      </nav>
    </header>
  );
}

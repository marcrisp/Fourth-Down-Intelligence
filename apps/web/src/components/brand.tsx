/**
 * Brand marks and navigation icons. The standalone files in public/brand/ (fdi-mark.svg,
 * fdi-shield.svg and the horizontal logos) are drawn from the same shapes; change both together.
 */

/** Primary symbol: the FDI monogram on a deep-navy tile. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--fd-night)" />
      <rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="var(--fd-line)" strokeOpacity=".45" strokeWidth="2" />
      <path d="M10 20h15v5h-10v5h8v4.5h-8V44h-5z" fill="var(--fd-ink)" />
      <path d="M31.5 22.5v19h3a9.5 9.5 0 0 0 0-19z" fill="none" stroke="var(--fd-ink)" strokeWidth="5" />
      <rect x="50" y="20" width="5" height="24" fill="var(--fd-line)" />
    </svg>
  );
}

/** Secondary sports emblem: shield, diamond and the first-down line. */
export function BrandShield({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 4 56 12v18c0 16-11 25-24 30C19 55 8 46 8 30V12z" fill="var(--fd-night)" stroke="var(--fd-line)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 18 46 32 32 46 18 32z" fill="none" stroke="var(--fd-ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="14" y="31" width="36" height="2" fill="var(--fd-line)" />
    </svg>
  );
}

export type IconName = "home" | "football" | "live" | "analytics" | "news" | "fantasy" | "predictions" | "betting" | "watchlist";

/** 24px line icons, drawn in currentColor. */
const ICONS: Record<IconName, React.ReactNode> = {
  home: <path d="M4 11 12 4l8 7M6 9.5V20h12V9.5" />,
  football: <><ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)" /><path d="m9.5 14.5 5-5M10.5 11l2.5 2.5M12 9.5l2.5 2.5" /></>,
  live: <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />,
  analytics: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  news: <><path d="M4 5h13v15H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2h-1" /><path d="M7.5 9h6M7.5 12.5h6M7.5 16h4" /></>,
  fantasy: <path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c-.5 1.7-2 3-4 3S8.5 4.7 8 3z" />,
  predictions: <><path d="m3 17 6-6 4 4 7-8" /><path d="M15 7h5v5" /></>,
  betting: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M9 6v12" strokeDasharray="2 2" /><path d="M13 10.5h5M13 13.5h3" /></>,
  watchlist: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { TeamBadge } from "@/components/TeamMark";
import { Chip } from "@/components/ui";

export interface Headline {
  key: string;
  /** Kind of story, shown as the card's eyebrow: "Upset · Week 14". */
  kind: string;
  title: ReactNode;
  detail: string;
  /** Short lines under the title, e.g. poll moves. */
  lines?: { key: string; text: ReactNode; tone?: "up" | "down" }[];
  href?: string;
  /** NFL team the story is about: shows its large badge. */
  team?: string;
}

/**
 * HEADLINES: stories built only from imported results, lines and polls. The first card leads.
 * News is not built yet, so a labelled card says so instead of inventing stories (ADR-0003).
 */
export function Headlines({ items }: { items: Headline[] }) {
  return (
    <ul className="headlines" data-count={items.length + 1}>
      {items.map((h, i) => (
        <li key={h.key} className={`headline${i === 0 ? " headline--lead" : ""}`}>
          <HeadlineBody h={h} />
        </li>
      ))}
      <li className="headline headline--soon">
        <p className="label">News <Chip>Coming soon</Chip></p>
        <p className="headline__title">News coming soon</p>
        <p className="headline__detail">
          Sourced news arrives in Phase 2 (<a href="https://github.com/marcrisp/Fourth-Down-Intelligence/issues/54">#54</a>,{" "}
          <a href="https://github.com/marcrisp/Fourth-Down-Intelligence/issues/64">#64</a>). Until then, headlines here come only from results and polls.
        </p>
      </li>
    </ul>
  );
}

function HeadlineBody({ h }: { h: Headline }) {
  const body = (
    <>
      {h.team ? <TeamBadge abbr={h.team} className="headline__badge" /> : null}
      <p className="label">{h.kind}</p>
      <p className="headline__title">{h.title}</p>
      {h.lines?.length ? (
        <ul className="headline__lines">
          {h.lines.map((l) => (
            <li key={l.key} className={l.tone ? `is-${l.tone}` : undefined}>
              {l.tone ? <span aria-hidden="true">{l.tone === "up" ? "▲ " : "▼ "}</span> : null}{l.text}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="headline__detail">{h.detail}</p>
    </>
  );
  return h.href ? <Link href={h.href} className="headline__link">{body}</Link> : <div className="headline__link">{body}</div>;
}

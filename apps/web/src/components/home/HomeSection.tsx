import Link from "next/link";
import type { ReactNode } from "react";

/**
 * A named region of the homepage. The header reads like a down-and-distance graphic
 * ("1st & 10 · This week") and carries at most one link: the section's main action.
 */
export function HomeSection({ id, down, title, href, linkText, children }: {
  id: string;
  /** Down-and-distance label shown before the title, e.g. "1st & 10". Optional. */
  down?: string;
  title: ReactNode;
  href?: string;
  linkText?: string;
  children: ReactNode;
}) {
  const headingId = `${id}-h`;
  return (
    <section id={id} className="home-section" aria-labelledby={headingId}>
      <header>
        <h2 id={headingId}>{down ? <span className="home-down" aria-hidden="true">{down} · </span> : null}{title}</h2>
        {href && linkText ? <Link href={href} className="label home-section__link">{linkText}</Link> : null}
      </header>
      {children}
    </section>
  );
}

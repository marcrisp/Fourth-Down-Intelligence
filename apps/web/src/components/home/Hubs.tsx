import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/brand";

export interface Hub {
  title: string;
  href: string;
  icon: IconName;
  /** One real count or fact, e.g. "32 teams". Null when the data isn't imported. */
  fact: ReactNode | null;
  blurb: string;
  /** Decorative photo across the top of the tile (src/lib/media.ts). */
  photo: string;
}

/** HUBS: large tiles into the section pages, the main way to move around the site (#154). */
export function Hubs({ hubs }: { hubs: Hub[] }) {
  return (
    <ul className="hubs">
      {hubs.map((h) => (
        <li key={h.title}>
          <Link href={h.href} className="hub">
            <span className="hub__photo" aria-hidden="true">
              <Image src={h.photo} alt="" fill sizes="(min-width: 1100px) 26rem, 50vw" />
            </span>
            <Icon name={h.icon} />
            <span className="hub__title">{h.title}</span>
            <span className="hub__fact">{h.fact ?? "Not imported yet"}</span>
            <span className="hub__blurb">{h.blurb}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

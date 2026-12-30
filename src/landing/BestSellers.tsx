import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Piece } from "@/boutique/pieces";

export type Best = Pick<Piece, "slug" | "name" | "price" | "colour"> & { shot: Piece["shots"][number] | null };
const ALL = "/category/best-sellers";

/** Two copies of the same cards, so half the row's width is one full loop. Motion.tsx moves it against the text behind. */
function Lane({ items, className }: { items: Best[]; className: string }) {
  // A short list is repeated until it is wider than any screen.
  const times = Math.max(1, Math.ceil(8 / items.length));
  const cards = Array.from({ length: times * 2 }, () => items).flat();
  return (
    <div className={`ld-lane ${className}`}>
      <ul>
        {cards.map((b, i) => {
          const copy = i >= items.length;
          return (
            <li key={i} aria-hidden={copy || undefined} data-copy={copy || undefined}>
              <Link href={`${ALL}?piece=${b.slug}`} prefetch={false} draggable={false} tabIndex={copy ? -1 : undefined} style={{ "--c": b.colour } as CSSProperties}>
                <span className="ld-tile">
                  {b.shot && <Image src={b.shot.src} alt="" fill sizes="(max-width: 820px) 130px, 260px" draggable={false} data-cut={b.shot.cut || undefined} />}
                </span>
                <span className="ld-name">{b.name.replace("\n", " ")}</span>
                <span className="ld-price">{b.price}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function BestSellers({ items }: { items: Best[] }) {
  const second = items.filter((_, i) => i % 2);
  return (
    <>
      <Lane items={items.filter((_, i) => i % 2 === 0)} className="ld-lane1" />
      <Lane items={second.length ? second : items} className="ld-lane2" />
    </>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SORTS } from "@/components/SortSelect";
import type { Cat } from "@/storefront/catalog";
import type { Piece } from "./pieces";
import Stage from "./Stage";

const ORDER: Record<string, (a: Piece, b: Piece) => number> = {
  "price-asc": (a, b) => a.cents - b.cents,
  "price-desc": (a, b) => b.cents - a.cents,
  "title-asc": (a, b) => a.title.localeCompare(b.title),
};

/** The shop page as a section of the landing: categories and sorting work in place. */
export default function Showcase({ bar, cats, pieces }: { bar: ReactNode; cats: Cat[]; pieces: Piece[] }) {
  const [slug, setSlug] = useState("all");
  const [sort, setSort] = useState("featured");
  const cat = cats.find((c) => c.slug === slug);
  const list = useMemo(() => {
    const kept = cat ? pieces.filter((p) => p.cat === cat.key) : pieces;
    return ORDER[sort] ? kept.toSorted(ORDER[sort]) : kept;
  }, [pieces, cat, sort]);

  // The entrance waits until the section is on screen.
  const frame = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -30% 0px" });
    io.observe(frame.current!);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={frame} className="pc pc-in" data-seen={seen || undefined}>
      {bar}
      <Stage
        embedded
        list={`${slug}:${sort}`}
        title={cat?.label ?? "The collection"}
        line={null}
        tabs={[{ slug: "all", label: "Everything" }, ...cats].map((t) => ({ href: `/category/${t.slug}`, label: t.label, on: t.slug === slug, pick: () => setSlug(t.slug) }))}
        sort={
          <select className="pc-select" aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        }
        all={`/category/${slug}`}
        pieces={list}
      />
    </div>
  );
}

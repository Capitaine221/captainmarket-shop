"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { focus, portrait, type Cat, type CatKey, type Item } from "./catalog";
import { Grid } from "./ui";

const FIRST = 12;

/** The category names are the navigation. Each category reveals its own portrait on its page, not here. */
export default function Home({ items, cats }: { items: Item[]; cats: Cat[] }) {
  const [cat, setCat] = useState<CatKey | null>(null);

  const rows = [{ label: "Everything", slug: "all" }, ...cats];
  const pool = cat ? items.filter((i) => i.cat === cat) : items;
  const scents = items.filter((i) => i.cat === "perfumes").slice(0, 4);

  return (
    <>
      <section className="ve-hero">
        <div className="ve-pics">
          <Image src={portrait(null)} alt="" fill priority style={focus(null)} sizes="(min-width: 900px) 50vw, 100vw" />
        </div>
        <div className="ve-side">
          <h1>Clothing and fragrance, chosen with care.</h1>
          <nav aria-label="Shop by category">
            {rows.map((r) => (
              <Link key={r.slug} href={`/category/${r.slug}`}>{r.label}</Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="pieces">
        <div className="p-top">
          <h2>{cats.find((c) => c.key === cat)?.label ?? "The collection"}</h2>
          <div className="tabs" role="group" aria-label="Filter by category">
            <button type="button" aria-pressed={!cat} onClick={() => setCat(null)}>All</button>
            {cats.map((c) => <button key={c.key} type="button" aria-pressed={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</button>)}
          </div>
        </div>
        <Grid items={pool.slice(0, FIRST)} />
        {pool.length > FIRST && <Link className="g-more" href={`/category/${cats.find((c) => c.key === cat)?.slug ?? "all"}`}>See all {pool.length} pieces</Link>}
      </section>

      {scents.length > 0 && (
        <section className="ve-scent">
          <div><Image src={portrait("perfumes")} alt="Glass perfume bottles and a peony on green marble" fill sizes="(min-width: 900px) 50vw, 100vw" /></div>
          <div>
            <h2>The last thing you put on</h2>
            <ul>{scents.map((s) => <li key={s.id}><Link href={`/product/${s.slug}`}><span>{s.title}</span><span>{s.price}</span></Link></li>)}</ul>
          </div>
        </section>
      )}
    </>
  );
}

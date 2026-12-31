"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";
import type { Piece, PieceVariant } from "./pieces";

export const css = (v: Record<string, string | number>) => v as CSSProperties;

/** Named colours the background can follow; black, white and beige keep the product's own. */
const TINTS: Record<string, string> = { green: "#5E7131", blue: "#2C74B8", purple: "#7D4590", pink: "#C9465F", navy: "#3F4F8F", red: "#B8323A" };
export const tint = (p: Piece, c: Choice) => TINTS[c.values[p.options.findIndex((o) => /^colou?r$/i.test(o.name))]?.toLowerCase() ?? ""] ?? p.colour;

export type Choice = { values: (string | null)[]; shot: string | null; qty: number };

/** Opens on a variant in stock, preferably the one already pictured in the column. */
export function firstChoice(p: Piece): Choice {
  const stock = p.variants.filter((v) => v.stock);
  const v = stock.find((x) => x.imageUrl === p.shots[0]?.url) ?? stock[0] ?? p.variants[0];
  return { values: v?.values ?? [], shot: v?.imageUrl ?? p.shots[0]?.url ?? null, qty: 1 };
}

export const same = (a: (string | null)[], b: (string | null)[]) => a.every((x, i) => x === b[i]);

/** The variant once one option changes. A size missing in the new colour moves to one that exists. */
export function change(p: Piece, c: Choice, index: number, value: string): Choice {
  const values = c.values.map((v, i) => (i === index ? value : v));
  const v = p.variants.find((x) => same(x.values, values)) ?? p.variants.find((x) => x.values[index] === value);
  return { ...c, values: v?.values ?? values, shot: v?.imageUrl ?? c.shot };
}

/** Everything to choose and buy, laid over the product's colour. Shared by the opened column and the product page. */
export default function Detail({ p, choice, variant, added, pick, setChoice, add, full = false, external }: {
  p: Piece; choice: Choice; variant?: PieceVariant; added: boolean;
  pick: (index: number, value: string) => void; setChoice: (f: (c: Choice) => Choice) => void; add: () => void;
  /** The product page itself: no link to it, and every picture. */
  full?: boolean;
  /** Sold on another site: the button goes there. */
  external?: string | null;
}) {
  const stocked = (index: number, value: string) => p.variants.some((v) => v.stock && v.values.every((x, i) => (i === index ? x === value : p.options[i].size || x === choice.values[i])));
  const step = (d: number) => setChoice((c) => ({ ...c, qty: Math.min(99, Math.max(1, c.qty + d)) }));
  const shots = full ? p.shots : p.shots.slice(0, 8);
  const at = Math.max(0, shots.findIndex((s) => s.url === choice.shot));
  const turn = (d: number) => setChoice((c) => ({ ...c, shot: shots[(at + d + shots.length) % shots.length].url }));
  return (
    <div className="pc-detail">
      <div className="pc-links pc-up" style={css({ "--d": 0 })}>
        {!full && <Link href={`/product/${p.slug}`}>Full details</Link>}
        <WishlistButton slug={p.slug} className="pc-save" />
      </div>
      <div className="pc-side pc-up" style={css({ "--d": 1 })}>
        {p.shots.length > 1 && (
          <div className="pc-thumbs" role="group" aria-label="Product pictures">
            {shots.map((s, n) => (
              <button key={s.url} type="button" aria-pressed={s.url === choice.shot} aria-label={`View ${n + 1}`} onClick={() => setChoice((c) => ({ ...c, shot: s.url }))}>
                <Image src={s.src} alt="" fill sizes="90px" data-cut={s.cut} />
              </button>
            ))}
          </div>
        )}
        {full && shots.length > 1 && (
          <div className="pp-turn" role="group" aria-label="Browse the pictures">
            <button type="button" onClick={() => turn(-1)} aria-label="Previous picture"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M7 1L3 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></button>
            <span aria-live="polite">{at + 1} / {shots.length}</span>
            <button type="button" onClick={() => turn(1)} aria-label="Next picture"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></button>
          </div>
        )}
        {!external && <div className="pc-qty" role="group" aria-label="Quantity">
          <button type="button" onClick={() => step(-1)} disabled={choice.qty === 1} aria-label="Decrease quantity">−</button>
          <span aria-live="polite"><b key={choice.qty}>{choice.qty}</b></span>
          <button type="button" onClick={() => step(1)} aria-label="Increase quantity">+</button>
        </div>}
      </div>
      <div className="pc-options pc-up" style={css({ "--d": 2 })}>
        {p.options.map((o, index) => {
          if (o.values.length < 2 && !o.size) return null;
          if (o.values.length > 8 || o.values.some((v) => v.label.length > 12)) {
            return (
              <label key={o.name} className="pc-pick">
                <span>{o.name === "Options" ? "Style" : o.name}</span>
                <select value={choice.values[index] ?? ""} onChange={(e) => pick(index, e.target.value)}>
                  {o.values.map((v) => <option key={v.value} value={v.value} disabled={!stocked(index, v.value)}>{v.label}</option>)}
                </select>
              </label>
            );
          }
          return (
            <fieldset key={o.name} className={o.size ? "pc-sizes" : "pc-values"}>
              <legend className="pc-sr">{o.name}</legend>
              {o.values.map((v) => (
                <label key={v.value}>
                  <input type="radio" name={`${p.id}-${o.name}`} value={v.value} checked={choice.values[index] === v.value} disabled={!stocked(index, v.value)} aria-label={`${o.name} ${v.value}`} onChange={() => pick(index, v.value)} />
                  <span>{v.label}</span>
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
      <div className="pc-buy">
        <p>{variant?.was && <s>{variant.was}</s>}{variant?.price ?? p.price}</p>
        {external
          ? <a href={external} target="_blank" rel="noopener noreferrer">Buy</a>
          : <button type="button" onClick={add} disabled={!variant?.stock} aria-live="polite">{!variant?.stock ? "Sold out" : added ? "Added ✓" : "Add to bag"}</button>}
      </div>
    </div>
  );
}

"use client";

import { useRef, type CSSProperties, type TouchEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";
import { picturesFor } from "@/storefront/catalog";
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
  return { values: v?.values ?? [], shot: v?.imageUrl ?? picturesFor(p.shots, v?.values[0])[0]?.url ?? null, qty: 1 };
}

export const same = (a: (string | null)[], b: (string | null)[]) => a.every((x, i) => x === b[i]);

/** The variant once one option changes. A size missing in the new colour moves to one that exists. */
export function change(p: Piece, c: Choice, index: number, value: string): Choice {
  const values = c.values.map((v, i) => (i === index ? value : v));
  const v = p.variants.find((x) => same(x.values, values)) ?? p.variants.find((x) => x.values[index] === value);
  // Another size of the same colour keeps the picture on screen.
  const shown = picturesFor(p.shots, v?.values[0] ?? values[0]);
  const moved = v?.imageUrl && v.imageUrl !== p.variants.find((x) => same(x.values, c.values))?.imageUrl ? v.imageUrl : null;
  return { ...c, values: v?.values ?? values, shot: moved ?? (shown.some((s) => s.url === c.shot) ? c.shot : v?.imageUrl ?? shown[0]?.url ?? null) };
}

/** The pictures of the chosen colour, and which one is on screen. */
function pictures(p: Piece, c: Choice) {
  const shown = picturesFor(p.shots, c.values[0]);
  return { shown, at: Math.max(0, shown.findIndex((s) => s.url === c.shot)) };
}

/** Where a picture waits while another one is shown: the nearest side, going round. */
export function side(p: Piece, c: Choice, url: string) {
  const { shown, at } = pictures(p, c);
  const n = shown.findIndex((s) => s.url === url);
  const away = (n - at + shown.length) % shown.length;
  return n === at ? undefined : n < 0 || away <= shown.length / 2 ? "after" : "before";
}

/** The next (1) or previous (-1) picture, going round. */
export const turn = (p: Piece, d: number) => (c: Choice): Choice => {
  const { shown, at } = pictures(p, c);
  return { ...c, shot: shown[(at + d + shown.length) % shown.length]?.url ?? c.shot };
};

/** Arrows on each side of the picture. */
export function Arrows({ p, choice, onTurn }: { p: Piece; choice: Choice; onTurn: (d: number) => void }) {
  const { shown, at } = pictures(p, choice);
  if (shown.length < 2) return null;
  return (
    <div role="group" aria-label="Browse the pictures">
      {[-1, 1].map((d) => (
        <button key={d} type="button" className="pc-turn pc-up" data-step={d} style={css({ "--d": 1 })} onClick={() => onTurn(d)} aria-label={d < 0 ? "Previous picture" : "Next picture"}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d={d < 0 ? "M7 1L3 5l4 4" : "M3 1l4 4-4 4"} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      ))}
      <span className="pc-sr" aria-live="polite">Picture {at + 1} of {shown.length}</span>
    </div>
  );
}

const SWIPE_PX = 40;

/** A finger sliding sideways turns the picture; up and down still scrolls the page. */
export function useSwipe(onTurn: (d: number) => void) {
  const from = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const one = e.touches.length === 1 && !(e.target as HTMLElement).closest("select");
      from.current = one ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      if (!from.current) return;
      const dx = e.changedTouches[0].clientX - from.current.x, dy = e.changedTouches[0].clientY - from.current.y;
      from.current = null;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 2 * Math.abs(dy)) onTurn(dx < 0 ? 1 : -1);
    },
  };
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
  const own = picturesFor(p.shots, choice.values[0]);
  const shots = full ? own : own.slice(0, 8);
  return (
    <div className="pc-detail">
      <div className="pc-links pc-up" style={css({ "--d": 0 })}>
        {!full && <Link href={`/product/${p.slug}`}>Full details</Link>}
        <WishlistButton slug={p.slug} className="pc-save" />
      </div>
      <div className="pc-side pc-up" style={css({ "--d": 1 })}>
        {shots.length > 1 && (
          <div className="pc-thumbs" role="group" aria-label="Product pictures">
            {shots.map((s, n) => (
              <button key={s.url} type="button" aria-pressed={s.url === choice.shot} aria-label={`View ${n + 1}`} onClick={() => setChoice((c) => ({ ...c, shot: s.url }))}>
                <Image src={s.src} alt="" fill sizes="90px" data-cut={s.cut} />
              </button>
            ))}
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

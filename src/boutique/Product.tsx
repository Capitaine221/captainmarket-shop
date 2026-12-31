"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { flyToBasket } from "@/storefront/fly";
import Detail, { Arrows, change, css, firstChoice, same, side, tint, turn, useSwipe } from "./Detail";
import { aim, useLean, watchRows } from "./hooks";
import type { Piece } from "./pieces";
import ShareButton from "./ShareButton";

const PROMISES = [
  ["Authenticity & Condition", "Every item is inspected and authenticated by our team before listing. Condition and any signs of wear are noted in the product description — what you see is exactly what you get."],
  ["Shipping", "Insured, tracked shipping on every order. Most orders ship within 1–2 business days."],
  ["Returns & Exchanges", "7-day return window on eligible items. Item must be unworn with original packaging and tags attached."],
];

/** The product on its colour, as when a column opens on the category page, then its details further down. */
export default function Product({ p, external, back, related }: { p: Piece; external: string | null; back: { href: string; label: string }; related: Piece[] }) {
  const [choice, setChoice] = useState(() => firstChoice(p));
  const [added, setAdded] = useState(false);
  const [past, setPast] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const addItem = useCart((s) => s.addItem);
  const openDrawer = useCart((s) => s.openDrawer);
  const variant = p.variants.find((v) => same(v.values, choice.values));
  const shot = p.shots.find((s) => s.url === choice.shot) ?? p.shots[0];

  useEffect(() => () => clearTimeout(timer.current), []);

  // The bar at the bottom takes over once the main button has scrolled away.
  useEffect(() => {
    const buy = root.current?.querySelector(".pc-buy");
    if (!buy) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < innerHeight / 2));
    io.observe(buy);
    return () => io.disconnect();
  }, []);

  const onTurn = (d: number) => setChoice(turn(p, d));
  const swipe = useSwipe(onTurn);

  const follow = useLean(root);
  function onMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "mouse" && !matchMedia("(prefers-reduced-motion: reduce)").matches) follow(...aim(e, e.currentTarget));
  }

  function add(from: Element | null | undefined) {
    if (!variant?.stock || !from) return;
    addItem({ variantId: variant.id, productId: p.id, productSlug: p.slug, title: p.title, variantTitle: variant.title, priceCents: variant.cents, imageUrl: variant.imageUrl ?? p.shots[0]?.url ?? null }, choice.qty);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1200);
    flyToBasket(from, openDrawer);
  }

  return (
    <div ref={root} className="pp" style={css({ "--c": tint(p, choice) })}>
      <div className="pc-stage pp-hero is-expanded is-details" onPointerMove={onMove} onPointerLeave={() => follow(0, 0)}>
        <section aria-label={p.title} className="pc-col is-active is-open" style={css({ "--i": 0, "--n": 1 })} {...swipe}>
          <div className="pc-flat" /><div className="pc-radial" />
          <p className="pc-word" aria-hidden="true" style={css({ "--len": p.word.length })}>
            {[...p.word].map((ch, n) => <span key={n} style={css({ "--k": n })}>{ch === " " ? "\u00a0" : ch}</span>)}
          </p>
          <div className="pc-pic"><div className="pc-lean">
            {p.shots.map((s, n) => <Image key={s.url} src={s.src} alt={s === shot ? p.title : ""} fill sizes="(max-width: 768px) 76vw, 560px" draggable={false} data-on={s === shot} data-side={side(p, shot?.url ?? null, n)} data-cut={s.cut} priority={n === 0} />)}
          </div></div>
          <div className="pc-info">
            <h1 className="pc-title" data-long={p.name.length > 30 || undefined}>{p.name}</h1>
            <p className="pc-row"><span>{p.brand}</span></p>
            <div className="pc-extra">
              <Link href={back.href} className="pc-back" aria-label={`Back to ${back.label}`}>
                <svg viewBox="0 0 26 12" aria-hidden="true"><path d="M25 6H1M6 1L1 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {back.label}
              </Link>
            </div>
          </div>
          <Arrows p={p} choice={choice} onTurn={onTurn} />
          <Detail p={p} choice={choice} variant={variant} added={added} pick={(i, v) => setChoice((c) => change(p, c, i, v))} setChoice={setChoice} add={() => add(root.current?.querySelector(".pc-buy"))} full external={external} />
        </section>
      </div>

      <section className="pp-about" aria-label="Details">
        <div>
          {p.desc && <p className="pp-desc">{p.desc}</p>}
          <ShareButton />
        </div>
        <div className="pp-rows">
          {PROMISES.map(([title, text], i) => (
            <details key={title} open={i === 0}>
              <summary>{title}<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </section>

      {related.length > 0 && <Related pieces={related} />}

      {!external && variant?.stock && (
        <div className="pp-stick" data-on={past} inert={!past} role="region" aria-label="Add this product to your bag">
          {shot && <span className="pp-stick-pic"><Image src={shot.src} alt="" fill sizes="120px" data-cut={shot.cut} /></span>}
          <p>
            <b>{p.title}</b>
            <span>{[variant.price, ...p.options.map((o, i) => o.values.find((v) => v.value === choice.values[i])?.label), choice.qty > 1 && `× ${choice.qty}`].filter(Boolean).join(" · ")}</span>
          </p>
          <button type="button" onClick={(e) => add(e.currentTarget)}>{added ? "Added ✓" : "Add to bag"}</button>
        </div>
      )}
    </div>
  );
}

/** The category page's columns: the one under the pointer fills with its colour. */
function Related({ pieces }: { pieces: Piece[] }) {
  const [active, setActive] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stage.current && matchMedia("(max-width: 768px)").matches) return watchRows(stage.current, setActive);
  }, []);
  return (
    <section className="pp-more" aria-labelledby="pp-more">
      <h2 id="pp-more">You may also like</h2>
      <div ref={stage} className="pc-stage">
        <div className="pc-group" style={css({ "--g": 0, "--n": pieces.length })}>
          {pieces.map((p, i) => (
            <div key={p.id} className="pc-cell" data-cell={i}>
              <article className={`pc-col${i === active ? " is-active" : ""}`} style={css({ "--i": i, "--c": p.colour })} onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(i); }}>
                <div className="pc-flat" />
                <div className="pc-pic"><div className="pc-lean">
                  {p.shots[0] && <Image src={p.shots[0].src} alt="" fill sizes="(max-width: 768px) 40vw, 360px" draggable={false} data-on="true" data-cut={p.shots[0].cut} />}
                </div></div>
                <div className="pc-info">
                  <h3 className="pc-title" data-long={p.name.length > 30 || undefined}>{p.name}</h3>
                  <p className="pc-row"><span>{p.brand}</span>{p.soldOut ? <span>Sold out</span> : <span className="pc-price">{p.price}{p.was && <s>{p.was}</s>}</span>}</p>
                </div>
                <Link href={`/product/${p.slug}`} className="pc-hit" aria-label={`${p.title}, ${p.soldOut ? "sold out" : p.price}`} onFocus={() => setActive(i)} />
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

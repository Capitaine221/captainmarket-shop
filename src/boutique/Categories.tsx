"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { foreign, type Card } from "./cards";
import { aim, useLean } from "./hooks";

const css = (v: Record<string, string | number>) => v as CSSProperties;
const isPhone = () => matchMedia("(max-width: 768px)").matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const WALK_MS = 1800;

const PER_PAGE = 5;
const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

/** Stands in for the photo of a category that is not on sale yet. */
const SIGNS: Record<string, string> = {
  hats: "M12 40c0-13 9-22 21-22s21 9 21 22M12 40h42c4 0 7 2 8 5-9 2-20 3-29 3-8 0-15-1-21-3zM33 18v-3",
  watches: "M24 20l2-13h14l2 13M24 46l2 13h14l2-13M33 17a16 16 0 1 1 0 32 16 16 0 0 1 0-32zM33 25v8l6 4",
  sneakers: "M8 44V26l8 3c4 5 9 9 18 11 12 1 24 3 24 9v3H8zM24 34l4-5M30 38l4-5",
  sale: "M10 12h20l26 26-20 20-26-26zM21 23h.1",
  accessories: "M14 12c0 16 8 27 19 27s19-11 19-27M33 39v5M33 44l7 7-7 9-7-9z",
};

/** The categories as columns, inside the landing: five at a time, with arrows on the sides. Each one is a plain link to its products. */
export default function Categories({ bar, cards }: { bar: ReactNode; cards: Card[] }) {
  const [active, setActive] = useState(0);
  const [page, setPage] = useState(0);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const slides = useRef<HTMLDivElement>(null);
  const byKey = useRef(false);
  const follow = useLean(stage);
  const groups = Array.from({ length: Math.ceil(cards.length / PER_PAGE) }, (_, g) => cards.slice(g * PER_PAGE, (g + 1) * PER_PAGE));
  const first = page * PER_PAGE;
  const shown = groups[page].length;
  // A column that slid out of view never keeps the colour.
  const lit = Math.floor(active / PER_PAGE) === page ? active : first;

  useEffect(() => {
    // Phones have no hover, so the colour walks down the list by itself.
    const walk = isPhone() && !reduced() ? setInterval(() => setActive((i) => first + ((i - first + 1) % shown)), WALK_MS) : undefined;
    return () => clearInterval(walk);
  }, [first, shown]);

  useEffect(() => {
    // The arrow just used goes away at the end of the list: the keyboard carries on from the other one.
    if (byKey.current) stage.current?.querySelector<HTMLElement>(".pc-arrow:not(:disabled)")?.focus({ preventScroll: true });
    byKey.current = false;
  }, [page]);

  useEffect(() => {
    // The photos of the next groups are only drawn once this page has arrived, so they never slow the scroll towards it.
    let wait: ReturnType<typeof setTimeout> | undefined;
    const seen = new IntersectionObserver(([e]) => {
      clearTimeout(wait);
      if (e.isIntersecting) wait = setTimeout(() => { setReady(true); seen.disconnect(); }, 450);
    }, { threshold: 0.9 });
    seen.observe(stage.current!);
    return () => { clearTimeout(wait); seen.disconnect(); };
  }, []);

  const go = (to: number) => slides.current?.scrollTo({ left: to * slides.current.clientWidth, behavior: reduced() ? "instant" : "smooth" });
  const onScroll = () => {
    const el = slides.current!;
    const at = Math.min(groups.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    if (el.scrollLeft > 0) setReady(true);
    if (at !== page) setPage(at);
  };
  const arrow = (step: -1 | 1) => (
    <button type="button" className="pc-arrow" data-step={step} aria-label={step < 0 ? "Previous categories" : "More categories"} disabled={!groups[page + step]} onClick={(e) => { byKey.current = e.detail === 0; go(page + step); }}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d={step < 0 ? "M12.5 4l-6 6 6 6" : "M7.5 4l6 6-6 6"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );

  return (
    <div className="pc pc-in">
      {bar}
      <div
        ref={stage}
        className="pc-stage pc-cats"
        data-ready={ready || undefined}
        onPointerMove={(e) => {
          const col = stage.current?.querySelector<HTMLElement>(".is-active");
          if (col && e.pointerType === "mouse" && !isPhone() && !reduced()) follow(...aim(e, col));
        }}
        onPointerLeave={(e) => { if (e.pointerType !== "mouse" || isPhone()) return; follow(0, 0); setActive(first); }}
      >
        <h2 className="pc-sr">Shop by category</h2>
        <div ref={slides} className="pc-slides" onScroll={onScroll}>
          {groups.map((group, g) => (
            <div key={g} className="pc-group" style={css({ "--n": PER_PAGE })}>
              {group.map((c, k) => {
                const i = g * PER_PAGE + k;
                return (
                  <div key={c.slug} className="pc-cell" data-cell={i}>
                    <div
                      data-photo={!!c.photo || !c.count || undefined}
                      className={`pc-col${i === lit ? " is-active" : ""}`}
                      style={css({ "--i": k, "--c": c.colour })}
                      onPointerEnter={(e) => { if (e.pointerType === "mouse" && !isPhone()) setActive(i); }}
                    >
                      <div className="pc-flat" />
                      {c.photo ? (
                        <div className="pc-photo" data-cat={c.framed ? c.slug : "custom"}><Image src={c.photo} alt="" unoptimized={foreign(c.photo)} fill sizes="(max-width: 768px) 45vw, max(20vw, 54vh)" loading="eager" fetchPriority="low" draggable={false} /></div>
                      ) : !c.count ? (
                        <div className="pc-photo" data-soon><svg viewBox="0 0 66 66" aria-hidden="true"><path d={SIGNS[c.slug]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
                      ) : (
                        <div className="pc-pic"><div className="pc-lean">
                          {c.shot && <Image src={c.shot.src} alt="" fill sizes="(max-width: 768px) 40vw, 460px" draggable={false} data-on data-cut={c.shot.cut} />}
                        </div></div>
                      )}
                      <div className="pc-info">
                        <div className="pc-idx">{String(i + 1).padStart(2, "0")}</div>
                        <h3 className="pc-title">{c.label}</h3>
                        <p className="pc-line">{c.line}</p>
                        <p className="pc-row">{c.count ? <><span>{pieces(c.count)}</span><span className="pc-price">From {c.from}</span></> : <span className="pc-price">Coming soon</span>}</p>
                        {c.count > 0 && <div className="pc-more" aria-hidden="true"><span>View all <svg viewBox="0 0 10 10"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span></div>}
                      </div>
                      <Link href={`/category/${c.slug}`} className="pc-hit" aria-label={`${c.label}, ${c.count ? pieces(c.count) : "coming soon"}`} onFocus={() => { if (!isPhone()) setActive(i); }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {groups.length > 1 && <>{arrow(-1)}{arrow(1)}</>}
      </div>
    </div>
  );
}

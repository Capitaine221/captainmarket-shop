"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";
import { useCart } from "@/lib/cart";
import { screens, type Piece, type PieceVariant } from "./pieces";

const css = (v: Record<string, string | number>) => v as CSSProperties;
const media = (query: string) => (notify: () => void) => {
  const m = matchMedia(query);
  m.addEventListener("change", notify);
  return () => m.removeEventListener("change", notify);
};
const PHONE = "(max-width: 768px)";
const onPhone = media(PHONE);
const isPhone = () => matchMedia(PHONE).matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const Chevron = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 10 10" aria-hidden="true"><path d={back ? "M7 1L3 5l4 4" : "M3 1l4 4-4 4"} fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
);

/** Named colours the background can follow; black, white and beige keep the product's own. */
const TINTS: Record<string, string> = { green: "#5E7131", blue: "#2C74B8", purple: "#7D4590", pink: "#C9465F", navy: "#3F4F8F", red: "#B8323A" };
const tint = (p: Piece, c: Choice) => TINTS[c.values[p.options.findIndex((o) => /^colou?r$/i.test(o.name))]?.toLowerCase() ?? ""] ?? p.colour;

type Choice = { values: (string | null)[]; shot: string | null; qty: number };

/** Opens on a variant in stock, preferably the one already pictured in the column. */
function firstChoice(p: Piece): Choice {
  const stock = p.variants.filter((v) => v.stock);
  const v = stock.find((x) => x.imageUrl === p.shots[0]?.url) ?? stock[0] ?? p.variants[0];
  return { values: v?.values ?? [], shot: v?.imageUrl ?? p.shots[0]?.url ?? null, qty: 1 };
}

const same = (a: (string | null)[], b: (string | null)[]) => a.every((x, i) => x === b[i]);

type Tab = { href: string; label: string; on: boolean; pick?: () => void };
type Props = {
  title: string; line: string | null; tabs: Tab[]; sort: ReactNode; pieces: Piece[];
  /** Names the current selection; a new one starts again from the first product. */
  list: string;
  /** As a section of a longer page, the wheel and the arrow keys keep scrolling that page. */
  embedded?: boolean;
  /** Where phones find the rest of an embedded list. */
  all?: string;
};

export default function Stage({ title, line, tabs, sort, pieces, list, embedded = false, all }: Props) {
  const groups = useMemo(() => screens(pieces), [pieces]);
  const starts = useMemo(() => groups.map((_, g) => groups.slice(0, g).reduce((n, x) => n + x.length, 0)), [groups]);
  const phone = useSyncExternalStore(onPhone, isPhone, () => false);

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [phase, setPhase] = useState<"" | "grow" | "full" | "closing">("");
  const [choice, setChoice] = useState<Choice>({ values: [], shot: null, qty: 1 });
  const [added, setAdded] = useState(false);
  const [listed, setListed] = useState(list);
  if (listed !== list) { setListed(list); setActive(0); }
  const page = Math.max(0, starts.findLastIndex((s) => s <= active));

  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const labelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const col = (i: number) => stage.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
  const addItem = useCart((s) => s.addItem);

  useEffect(() => () => { timers.current.forEach(clearTimeout); clearTimeout(labelTimer.current); }, []);

  const show = useCallback((i: number) => {
    const el = stage.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (!el) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    // On a phone the row lifts out of the list from exactly where it is.
    const r = el.getBoundingClientRect();
    el.style.setProperty("--fy", `${r.top}px`);
    el.style.setProperty("--fh", `${r.height}px`);
    setActive(i);
    setOpen(i);
    setAdded(false);
    setChoice(firstChoice(pieces[i]));
    history.pushState({ ...history.state, piece: i }, "");
    const quick = reduced();
    later(() => setPhase("grow"), 40);
    later(() => { setPhase("full"); el.querySelector<HTMLElement>(".pc-back")?.focus({ preventScroll: true }); }, quick ? 60 : 1100);
  }, [pieces]);

  const hide = useCallback(() => {
    if (open === null || phase === "closing") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const el = stage.current?.querySelector<HTMLElement>(`[data-i="${open}"]`);
    el?.scrollTo({ top: 0 });
    setPhase("closing");
    setChoice((c) => ({ ...c, shot: pieces[open].shots[0]?.url ?? null }));
    later(() => {
      setOpen(null);
      setPhase("");
      requestAnimationFrame(() => el?.querySelector<HTMLElement>(".pc-hit")?.focus({ preventScroll: true }));
    }, reduced() ? 160 : 820);
  }, [open, phase, pieces]);

  // The browser's back button closes a product; so do Back and Escape, through the same door.
  const leave = () => (history.state?.piece !== undefined ? history.back() : hide());
  useEffect(() => {
    addEventListener("popstate", hide);
    return () => removeEventListener("popstate", hide);
  }, [hide]);

  // A phone list scrolls behind the open product otherwise.
  useEffect(() => {
    if (open === null) return;
    document.documentElement.classList.add("pc-lock");
    return () => document.documentElement.classList.remove("pc-lock");
  }, [open]);

  const go = useCallback((g: number) => { if (g >= 0 && g < groups.length) setActive(starts[g]); }, [groups, starts]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (useCart.getState().drawerOpen || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (open !== null) {
        if (e.key === "Escape") { e.preventDefault(); leave(); }
        return;
      }
      if (t.closest("select, input, textarea")) return;
      if (embedded && !stage.current?.contains(t)) return;
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (step && !(embedded && /Up|Down/.test(e.key))) {
        const next = Math.min(pieces.length - 1, Math.max(0, active + step));
        e.preventDefault();
        setActive(next);
        requestAnimationFrame(() => col(next)?.querySelector<HTMLElement>(".pc-hit")?.focus({ preventScroll: !phone }));
      } else if (e.key === "Enter" && t === document.body && pieces.length) {
        e.preventDefault();
        show(active);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // Desktop: the wheel turns to the next four. Phone: the row in the middle of the screen takes the colour.
  const turned = useRef(0);
  useEffect(() => {
    const el = stage.current;
    if (!el || open !== null) return;
    if (phone) {
      const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.cell))), { rootMargin: "-42% 0px -57% 0px" });
      el.querySelectorAll("[data-cell]").forEach((c) => io.observe(c));
      return () => io.disconnect();
    }
    if (embedded) return;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.ctrlKey || Math.abs(d) < 12 || e.timeStamp - turned.current < 1000) return;
      turned.current = e.timeStamp;
      go(page + Math.sign(d));
    };
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => el.removeEventListener("wheel", onWheel);
  }, [phone, open, page, go, embedded, pieces]);

  // The product leans towards the pointer, and eases back once it stops.
  const lean = useRef({ tx: 0, ty: 0, x: 0, y: 0, frame: 0 });
  function follow(tx: number, ty: number) {
    const l = lean.current;
    l.tx = tx; l.ty = ty;
    if (l.frame) return;
    const tick = () => {
      l.x += (l.tx - l.x) * 0.08;
      l.y += (l.ty - l.y) * 0.08;
      stage.current?.style.setProperty("--px", l.x.toFixed(3));
      stage.current?.style.setProperty("--py", l.y.toFixed(3));
      l.frame = Math.abs(l.tx - l.x) + Math.abs(l.ty - l.y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    l.frame = requestAnimationFrame(tick);
  }
  useEffect(() => { const l = lean.current; return () => cancelAnimationFrame(l.frame); }, []);
  function onMove(e: PointerEvent) {
    if (e.pointerType !== "mouse" || phone || reduced()) return;
    const r = col(active)?.getBoundingClientRect();
    if (!r) return;
    const at = (v: number, from: number, size: number) => Math.max(-1, Math.min(1, (v - from - size / 2) / (size / 2)));
    follow(at(e.clientX, r.left, r.width), at(e.clientY, r.top, r.height));
  }

  const piece = open === null ? null : pieces[open];
  const variant = piece?.variants.find((v) => same(v.values, choice.values));

  function pick(index: number, value: string) {
    if (!piece) return;
    const values = choice.values.map((v, i) => (i === index ? value : v));
    // A size missing in the new colour moves to one that exists.
    const v = piece.variants.find((x) => same(x.values, values)) ?? piece.variants.find((x) => x.values[index] === value);
    setChoice((c) => ({ ...c, values: v?.values ?? values, shot: v?.imageUrl ?? c.shot }));
  }

  function add() {
    if (!piece || !variant?.stock || open === null) return;
    addItem({ variantId: variant.id, productId: piece.id, productSlug: piece.slug, title: piece.title, variantTitle: variant.title, priceCents: variant.cents, imageUrl: variant.imageUrl ?? piece.shots[0]?.url ?? null }, choice.qty);
    setAdded(true);
    clearTimeout(labelTimer.current);
    labelTimer.current = setTimeout(() => setAdded(false), 1200);
    toss(col(open));
  }

  return (
    <div
      ref={stage}
      className={`pc-stage${phase === "grow" || phase === "full" ? " is-expanded" : ""}${phase === "full" ? " is-details" : ""}${phase === "closing" ? " is-closing" : ""}`}
      onPointerMove={onMove}
      onPointerLeave={(e) => { if (e.pointerType !== "mouse" || phone) return; follow(0, 0); if (open === null) setActive(starts[page] ?? 0); }}
    >
      {embedded ? <h2 className="pc-sr">{title}</h2> : <h1 className="pc-sr">{title}</h1>}
      <div className="pc-tools" inert={open !== null}>
        <nav aria-label="Categories" className="pc-tabs">
          {tabs.map((t) => <Link key={t.href} href={t.href} aria-current={t.on ? (t.pick ? "true" : "page") : undefined} onClick={t.pick && ((e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); t.pick!(); })}>{t.label}</Link>)}
        </nav>
        <div className="pc-sort">{sort}</div>
        {groups.length > 1 && (
          <div className="pc-pager" role="group" aria-label="Pages">
            <button type="button" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous products"><Chevron back /></button>
            <span aria-live="polite">{page + 1} / {groups.length}</span>
            <button type="button" onClick={() => go(page + 1)} disabled={page === groups.length - 1} aria-label="Next products"><Chevron /></button>
          </div>
        )}
      </div>

      {!pieces.length && <p className="pc-empty">Nothing here right now. New pieces are added regularly.</p>}

      <div className="pc-track" style={css({ "--page": page })}>
        {groups.map((group, g) => (
          <div key={g} className="pc-group" data-alone={pieces.length === 1 || undefined} style={css({ "--g": g, "--n": group.length })} inert={!phone && g !== page}>
            {group.map((p, k) => {
              const i = starts[g] + k;
              const isOpen = open === i;
              return (
                <div key={p.id} className="pc-cell" data-cell={i}>
                  <section
                    data-i={i}
                    aria-label={p.title}
                    className={`pc-col${i === active ? " is-active" : ""}${isOpen ? " is-open" : ""}`}
                    style={css({ "--i": k, "--c": isOpen && phase !== "closing" ? tint(p, choice) : p.colour })}
                    onPointerEnter={(e) => { if (e.pointerType === "mouse" && open === null && !phone) setActive(i); }}
                  >
                    <div className="pc-flat" /><div className="pc-radial" />
                    <p className="pc-word" aria-hidden="true" style={css({ "--len": p.word.length })}>
                      {[...p.word].map((ch, n) => <span key={n} style={css({ "--k": n })}>{ch === " " ? "\u00a0" : ch}</span>)}
                    </p>
                    <div className="pc-pic"><div className="pc-lean">
                      {p.shots.map((s, n) => {
                        // Other views only load once the product is open.
                        if (n > 0 && !isOpen) return null;
                        const on = isOpen ? s.url === choice.shot : n === 0;
                        return <Image key={s.url} src={s.src} alt={n === 0 ? p.title : ""} fill sizes="(max-width: 768px) 70vw, 460px" draggable={false} data-on={on} data-cut={s.cut} loading={!embedded && g <= page + 1 ? "eager" : "lazy"} />;
                      })}
                    </div></div>
                    <div className="pc-info">
                      <div className="pc-idx">{String(i + 1).padStart(2, "0")}</div>
                      <h2 className="pc-title" data-long={p.name.length > 30 || undefined}>{p.name}</h2>
                      <p className="pc-row">
                        <span>{p.brand}</span>
                        {p.soldOut ? <span>Sold out</span> : <span className="pc-price">{p.price}{p.was && <s>{p.was}</s>}</span>}
                      </p>
                      <div className="pc-more" aria-hidden="true"><span>View more <Chevron /></span></div>
                      <div className="pc-extra">
                        {p.desc && <p className="pc-desc" tabIndex={isOpen ? 0 : undefined}>{p.desc}</p>}
                        <button type="button" className="pc-back" onClick={leave}>
                          <svg viewBox="0 0 26 12" aria-hidden="true"><path d="M25 6H1M6 1L1 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          Back
                        </button>
                      </div>
                    </div>
                    {isOpen && <Detail p={p} choice={choice} variant={variant} added={added} pick={pick} setChoice={setChoice} add={add} />}
                    <button type="button" className="pc-hit" aria-expanded={isOpen} aria-label={`View more: ${p.title}, ${p.soldOut ? "sold out" : p.price}`} onFocus={() => { if (open === null && !phone) setActive(i); }} onClick={() => open === null && show(i)} />
                  </section>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {all && groups.length > 2 && <Link href={all} className="pc-rest">See all {pieces.length} products</Link>}
      {line && <p className="pc-sr">{line}</p>}
    </div>
  );
}

function Detail({ p, choice, variant, added, pick, setChoice, add }: {
  p: Piece; choice: Choice; variant?: PieceVariant; added: boolean;
  pick: (index: number, value: string) => void; setChoice: (f: (c: Choice) => Choice) => void; add: () => void;
}) {
  const stocked = (index: number, value: string) => p.variants.some((v) => v.stock && v.values.every((x, i) => (i === index ? x === value : p.options[i].size || x === choice.values[i])));
  const step = (d: number) => setChoice((c) => ({ ...c, qty: Math.min(99, Math.max(1, c.qty + d)) }));
  return (
    <div className="pc-detail">
      <div className="pc-links pc-up" style={css({ "--d": 0 })}>
        <Link href={`/product/${p.slug}`}>Full details</Link>
        <WishlistButton slug={p.slug} className="pc-save" />
      </div>
      <div className="pc-side pc-up" style={css({ "--d": 1 })}>
        {p.shots.length > 1 && (
          <div className="pc-thumbs" role="group" aria-label="Product pictures">
            {p.shots.slice(0, 8).map((s, n) => (
              <button key={s.url} type="button" aria-pressed={s.url === choice.shot} aria-label={`View ${n + 1}`} onClick={() => setChoice((c) => ({ ...c, shot: s.url }))}>
                <Image src={s.src} alt="" fill sizes="90px" data-cut={s.cut} />
              </button>
            ))}
          </div>
        )}
        <div className="pc-qty" role="group" aria-label="Quantity">
          <button type="button" onClick={() => step(-1)} disabled={choice.qty === 1} aria-label="Decrease quantity">−</button>
          <span aria-live="polite"><b key={choice.qty}>{choice.qty}</b></span>
          <button type="button" onClick={() => step(1)} aria-label="Increase quantity">+</button>
        </div>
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
        <button type="button" onClick={add} disabled={!variant?.stock} aria-live="polite">{!variant?.stock ? "Sold out" : added ? "Added ✓" : "Add to bag"}</button>
      </div>
    </div>
  );
}

/** Throws a small copy of the product into the bag, on an arc. */
function toss(from: HTMLElement | null | undefined) {
  const bag = from?.closest(".pc")?.querySelector<HTMLElement>("[data-basket]");
  const pic = from?.querySelector<HTMLImageElement>('.pc-pic img[data-on="true"]');
  if (!bag || !pic || reduced()) return;
  const a = pic.getBoundingClientRect(), b = bag.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const qx = (x0 + x1) / 2, qy = Math.min(y0, y1) - 220;
  const size = 150;
  const copy = document.createElement("img");
  copy.src = pic.currentSrc || pic.src;
  copy.alt = "";
  copy.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;object-fit:contain;z-index:45;pointer-events:none;filter:drop-shadow(0 12px 10px rgb(0 0 0 / .3))`;
  document.body.append(copy);
  const frames = Array.from({ length: 31 }, (_, n) => {
    const t = n / 30, u = t * t * 0.4 + t * 0.6;
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * qx + t * t * x1;
    const y = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * qy + u * u * y1;
    return { transform: `translate(${x - size / 2}px, ${y - size / 2}px) scale(${1 - 0.8 * t})`, opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15 };
  });
  copy.animate(frames, { duration: 900, fill: "forwards" }).finished.catch(() => {}).then(() => {
    copy.remove();
    bag.animate({ transform: ["scale(1)", "scale(1.3)", "scale(1)"] }, { duration: 300, easing: "ease-out" });
  });
}

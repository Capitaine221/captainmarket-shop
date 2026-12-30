"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Card } from "./cards";
import { aim, useLean } from "./hooks";

const css = (v: Record<string, string | number>) => v as CSSProperties;
const isPhone = () => matchMedia("(max-width: 768px)").matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How long the colour takes to fill the frame before the category page opens. */
const FLOOD_MS = 950;
const WALK_MS = 1800;

/** The categories as columns, inside the landing. Choosing one floods the frame, then opens its products. */
export default function Categories({ bar, cards }: { bar: ReactNode; cards: Card[] }) {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const follow = useLean(stage);

  useEffect(() => {
    // Phones have no hover, so the colour walks down the list by itself.
    const walk = isPhone() && !reduced() ? setInterval(() => setActive((i) => (i + 1) % cards.length), WALK_MS) : undefined;
    return () => { clearInterval(walk); clearTimeout(timer.current); };
  }, [cards.length]);

  function choose(e: MouseEvent, i: number) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || isPhone() || reduced()) return;
    e.preventDefault();
    if (open !== null) return;
    setActive(i);
    setOpen(i);
    timer.current = setTimeout(() => router.push(`/category/${cards[i].slug}`), FLOOD_MS);
  }

  return (
    <div className="pc pc-in">
      {bar}
      <div
        ref={stage}
        className={`pc-stage pc-cats${open !== null ? " is-expanded" : ""}`}
        onPointerMove={(e) => {
          const col = stage.current?.querySelector<HTMLElement>(".is-active");
          if (col && e.pointerType === "mouse" && !isPhone() && !reduced()) follow(...aim(e, col));
        }}
        onPointerLeave={(e) => { if (e.pointerType !== "mouse" || isPhone()) return; follow(0, 0); if (open === null) setActive(0); }}
      >
        <h2 className="pc-sr">Shop by category</h2>
        <div className="pc-group" style={css({ "--g": 0, "--n": cards.length })}>
          {cards.map((c, i) => (
            <div key={c.slug} className="pc-cell" data-cell={i}>
              <div
                className={`pc-col${i === active ? " is-active" : ""}${i === open ? " is-open" : ""}`}
                style={css({ "--i": i, "--c": c.colour })}
                onPointerEnter={(e) => { if (e.pointerType === "mouse" && open === null && !isPhone()) setActive(i); }}
              >
                <div className="pc-flat" /><div className="pc-radial" />
                <p className="pc-word" aria-hidden="true" style={css({ "--len": c.label.length })}>
                  {[...c.label].map((ch, n) => <span key={n} style={css({ "--k": n })}>{ch}</span>)}
                </p>
                <div className="pc-pic"><div className="pc-lean">
                  {c.shot && <Image src={c.shot.src} alt="" fill sizes="(max-width: 768px) 40vw, 460px" draggable={false} data-on data-cut={c.shot.cut} />}
                </div></div>
                <div className="pc-info">
                  <div className="pc-idx">{String(i + 1).padStart(2, "0")}</div>
                  <h3 className="pc-title">{c.label}</h3>
                  <p className="pc-line">{c.line}</p>
                  <p className="pc-row"><span>{c.count} {c.count === 1 ? "piece" : "pieces"}</span><span className="pc-price">From {c.from}</span></p>
                  <div className="pc-more" aria-hidden="true"><span>View all <svg viewBox="0 0 10 10"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span></div>
                </div>
                <Link href={`/category/${c.slug}`} className="pc-hit" aria-label={`${c.label}, ${c.count} ${c.count === 1 ? "piece" : "pieces"}`} onFocus={() => { if (open === null && !isPhone()) setActive(i); }} onClick={(e) => choose(e, i)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import QuickAddButton from "@/components/QuickAddButton";
import WishlistButton from "@/components/WishlistButton";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";
import type { Item } from "./catalog";

const PATHS: Record<string, ReactNode> = {
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.6-4.6" /></>,
  heart: <path d="M12 20.5S3.5 15.6 3.5 9.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8.5 1.8c0 6.2-8.5 11.1-8.5 11.1z" />,
  menu: <path d="M3 8h18M3 16h18" />,
  basket: <><path d="M2.5 9.5h19l-2 10.5h-15z" /><path d="M7 9.5L10.5 3.5M17 9.5l-3.5-6M9 13v3.5M12 13v3.5M15 13v3.5" /></>,
  close: <path d="M5 5l14 14M19 5L5 19" />,
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/** Bag and wishlist live in localStorage, so counts only show once mounted. */
function useMounted() {
  const [m, set] = useState(false);
  useEffect(() => set(true), []);
  return m;
}

export function BagButton() {
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const open = useCart((s) => s.openDrawer);
  const n = useMounted() ? count : 0;
  return (
    <button type="button" data-basket onClick={open} aria-label={`Open bag, ${n} item${n === 1 ? "" : "s"}`}>
      <Icon name="basket" />{n > 0 && <span>{n}</span>}
    </button>
  );
}

export function SavedLink() {
  const count = useWishlist((s) => s.productSlugs.length);
  const n = useMounted() ? count : 0;
  return (
    <Link href="/pages/wishlist" aria-label={`Wishlist, ${n} saved`} className="v-wide">
      <Icon name="heart" />{n > 0 && <span>{n}</span>}
    </Link>
  );
}

/** Native dialog: focus trapping and Escape come for free. */
export function MenuDialog({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="v-menu-open" onClick={() => ref.current?.showModal()} aria-label="Menu" aria-haspopup="dialog"><Icon name="menu" size={26} /></button>
      <dialog ref={ref} className="v-menu" aria-label="Menu" onClick={(e) => { if ((e.target as HTMLElement).closest("a, [data-close]")) ref.current?.close(); }}>
        <button type="button" data-close className="v-menu-x" aria-label="Close menu"><Icon name="close" size={26} /></button>
        {children}
      </dialog>
    </>
  );
}

const SLIDE_MS = 3000;

/** Steps through a product's variants while its card is on screen; rests on hover, focus or reduced motion. */
function useSlides(count: number, column: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [count]);

  useEffect(() => {
    if (!live) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const el = ref.current;
      const next = el?.querySelector<HTMLImageElement>('img[data-next="true"]');
      const ready = next?.complete && next.naturalWidth > 0;
      if (ready && !document.hidden && !el?.matches(":hover, :focus-within")) setStep((s) => s + 1);
      timer = setTimeout(tick, SLIDE_MS);
    };
    timer = setTimeout(tick, SLIDE_MS + column * 500);
    return () => clearTimeout(timer);
  }, [live, column]);

  return { ref, step, live };
}

export function Tile({ item, column = 0 }: { item: Item; column?: number }) {
  const sizes = "(min-width: 900px) 24vw, 48vw";
  const { shots } = item;
  const slides = shots.length > 1;
  const { ref, step, live } = useSlides(shots.length, column);
  const at = step % shots.length;
  return (
    <article className="group tile">
      <div className="g-pic" ref={ref}>
        <Link href={`/product/${item.slug}`} tabIndex={-1} aria-hidden="true">
          {slides && shots.map((s, i) => {
            // Pictures load one step ahead, so cards nobody looks at cost a single image.
            if (i > step + (live ? 1 : 0)) return null;
            return <Image key={s.src} src={s.src} alt="" fill sizes={sizes} data-cut={s.cut} data-on={i === at} data-next={i === (at + 1) % shots.length} />;
          })}
          {!slides && item.img && <Image src={item.img.src} alt="" fill sizes={sizes} data-cut={item.img.cut} />}
          {!slides && item.img2 && <Image src={item.img2.src} alt="" fill sizes={sizes} data-cut={item.img2.cut} className="g-two" />}
        </Link>
        {(item.soldOut || item.was) && <span className="g-tag">{item.soldOut ? "Sold out" : "Sale"}</span>}
        <WishlistButton slug={item.slug} className="g-save" />
        {item.quick && <QuickAddButton productId={item.id} productSlug={item.slug} title={item.title} imageUrl={item.quick.imageUrl} variant={item.quick.variant} />}
      </div>
      <h3 className="g-cap">
        <Link href={`/product/${item.slug}`}>{item.title}</Link>
        <span>{item.was && <s>{item.was}</s>} {item.price}</span>
      </h3>
    </article>
  );
}

export function Grid({ items }: { items: Item[] }) {
  return <div className="grid4">{items.map((i, n) => <Tile key={i.id} item={i} column={n % 4} />)}</div>;
}

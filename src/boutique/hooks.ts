"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

/** The pictures lean towards the pointer, and ease back once it stops. Takes a target between -1 and 1 on each axis. */
export function useLean(stage: RefObject<HTMLElement | null>) {
  const lean = useRef({ tx: 0, ty: 0, x: 0, y: 0, frame: 0 });
  useEffect(() => { const l = lean.current; return () => cancelAnimationFrame(l.frame); }, []);
  return useCallback((tx: number, ty: number) => {
    const l = lean.current;
    l.tx = tx; l.ty = ty;
    if (l.frame) return;
    const tick = () => {
      l.x += (l.tx - l.x) * 0.08;
      l.y += (l.ty - l.y) * 0.08;
      // Set on the pictures alone (the two properties do not inherit), so the rest of the page is not restyled.
      stage.current?.querySelectorAll<HTMLElement>(".pc-lean").forEach((el) => {
        el.style.setProperty("--px", l.x.toFixed(3));
        el.style.setProperty("--py", l.y.toFixed(3));
      });
      l.frame = Math.abs(l.tx - l.x) + Math.abs(l.ty - l.y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    l.frame = requestAnimationFrame(tick);
  }, [stage]);
}

/** Where the pointer is over a column, from -1 to 1 on each axis. */
export function aim(e: { clientX: number; clientY: number }, el: HTMLElement): [number, number] {
  const r = el.getBoundingClientRect();
  const at = (v: number, from: number, size: number) => Math.max(-1, Math.min(1, (v - from - size / 2) / (size / 2)));
  return [at(e.clientX, r.left, r.width), at(e.clientY, r.top, r.height)];
}

/** Phones: calls back with the row that crosses the middle of the screen. */
export function watchRows(stage: HTMLElement, onRow: (i: number) => void) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && onRow(Number((e.target as HTMLElement).dataset.cell))), { rootMargin: "-42% 0px -57% 0px" });
  stage.querySelectorAll("[data-cell]").forEach((c) => io.observe(c));
  return () => io.disconnect();
}

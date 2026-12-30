"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Two full pages that scroll normally, one fading out as it leaves while the other fades in as it arrives. */
export default function Duo({ first, second }: { first: ReactNode; second: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const [page, next] = [...el.children] as HTMLElement[];
    let shown = -1;
    const follow = () => {
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / page.offsetHeight));
      if (p === shown) return;
      shown = p;
      // Written on the two pages themselves: a variable on the parent would restyle every element inside, on every frame.
      page.style.opacity = String(Math.min(1, Math.max(0, 1.25 - p * 1.35)));
      // Never quite zero: the browser then draws its photos ahead of time instead of in the middle of the scroll.
      next.style.opacity = String(Math.min(1, Math.max(0.002, p * 1.7 - 0.1)));
      // The second page plays its entrance once per visit; leaving it completely rearms it.
      if (p > 0.12) el.dataset.second = "true";
      else if (p < 0.02) delete el.dataset.second;
    };
    follow();
    addEventListener("scroll", follow, { passive: true });
    addEventListener("resize", follow);
    return () => {
      removeEventListener("scroll", follow);
      removeEventListener("resize", follow);
    };
  }, []);
  return (
    <div ref={ref} className="ld-duo">
      <div className="ld-first">{first}</div>
      <div className="ld-second">{second}</div>
    </div>
  );
}

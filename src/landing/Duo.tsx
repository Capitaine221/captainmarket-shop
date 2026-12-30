"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Share of the window to scroll before the second page takes over. */
const AT = 0.13;

/** Two full pages in the same place: scrolling down fades the second one in, scrolling back up fades it out. */
export default function Duo({ first, second }: { first: ReactNode; second: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(-ref.current!.getBoundingClientRect().top > innerHeight * AT);
    check();
    addEventListener("scroll", check, { passive: true });
    addEventListener("resize", check);
    return () => {
      removeEventListener("scroll", check);
      removeEventListener("resize", check);
    };
  }, []);
  return (
    <div ref={ref} className="ld-duo" data-second={on || undefined}>
      <div className="ld-hold">
        <div className="ld-first" inert={on}>{first}</div>
        <div className="ld-second" inert={!on}>{second}</div>
      </div>
    </div>
  );
}

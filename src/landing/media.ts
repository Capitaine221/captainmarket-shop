import type { CSSProperties } from "react";

/** The shop's own hero photo, framed once for desktop and once for phones. */
export const HERO = { src: "/landing/hero-wide.webp", width: 3520, height: 1440 };
export const HERO_PHONE = { srcSet: "/landing/hero-tall.webp", width: 1200, height: 2133 };

/** The thumbnail and the three faces of the hero, cut from the category photos. */
const SMALL = { url: "/landing/small.webp", w: 1020, h: 560 };

type Sheet = typeof SMALL;
type Shot = { sheet: Sheet; cell: [x: number, y: number, w: number, h: number]; focus: [number, number] };

export const SHOTS = {
  group: { sheet: SMALL, cell: [0, 0, 840, 560], focus: [0.5, 0.5] },
  face1: { sheet: SMALL, cell: [840, 0, 180, 180], focus: [0.5, 0.5] },
  face2: { sheet: SMALL, cell: [840, 180, 180, 180], focus: [0.5, 0.5] },
  face3: { sheet: SMALL, cell: [840, 360, 180, 180], focus: [0.5, 0.5] },
} satisfies Record<string, Shot>;

type Box = [w: number, h: number];

function place({ sheet, cell: [cx, cy, cw, ch], focus: [fx, fy] }: Shot, [ew, eh]: Box) {
  const s = Math.max(ew / cw, eh / ch);
  const u = (n: number) => `calc(${n.toFixed(3)} * var(--u))`;
  return {
    size: `${u(sheet.w * s)} ${u(sheet.h * s)}`,
    at: `${u(-cx * s - (cw * s - ew) * fx)} ${u(-cy * s - (ch * s - eh) * fy)}`,
  };
}

/** Shows one cell of a sheet, covering a box measured in design units on desktop and on phones. */
export function crop(name: keyof typeof SHOTS, desktop: Box, phone: Box) {
  const shot = SHOTS[name] as Shot;
  const d = place(shot, desktop);
  const p = place(shot, phone);
  return {
    backgroundImage: `url("${shot.sheet.url}")`,
    "--size-d": d.size,
    "--at-d": d.at,
    "--size-p": p.size,
    "--at-p": p.at,
  } as CSSProperties;
}

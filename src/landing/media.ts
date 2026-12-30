import type { CSSProperties } from "react";

const HOST = "https://media.uidiscovery.com/captures/motionsites-assets/";

/** The shop's own hero photo, framed once for desktop and once for phones. */
export const HERO = { src: "/landing/hero-wide.webp", width: 3520, height: 1440 };
export const HERO_PHONE = { srcSet: "/landing/hero-tall.webp", width: 1200, height: 2133 };

const COLLAGE = { url: `${HOST}c9f73963ce78c379e13c462897c31a9e51fd0ce8.webp`, w: 2048, h: 2048 };
const MARQUEE = { url: `${HOST}9928961dcaf33bf76b0b8cb0a5950f7cad5e7d50-07a09b7a.webp`, w: 1744, h: 2336 };

type Sheet = typeof COLLAGE;
type Shot = { sheet: Sheet; cell: [x: number, y: number, w: number, h: number]; focus: [number, number] };

export const SHOTS = {
  center: { sheet: COLLAGE, cell: [29, 28, 982, 982], focus: [0.5, 0.2] },
  left: { sheet: COLLAGE, cell: [1036, 28, 982, 982], focus: [0.5, 0.3] },
  right: { sheet: COLLAGE, cell: [29, 1036, 982, 982], focus: [0.5, 0.45] },
  group: { sheet: COLLAGE, cell: [1036, 1036, 982, 983], focus: [0.5, 0.62] },
  face1: { sheet: COLLAGE, cell: [1452, 1186, 130, 130], focus: [0.5, 0.5] },
  face2: { sheet: COLLAGE, cell: [1200, 1146, 135, 135], focus: [0.5, 0.5] },
  face3: { sheet: COLLAGE, cell: [1690, 1150, 135, 135], focus: [0.5, 0.5] },
  look1: { sheet: MARQUEE, cell: [0, 0, 866, 1159], focus: [0.5, 1] },
  look2: { sheet: MARQUEE, cell: [878, 0, 866, 1159], focus: [0.5, 1] },
  look3: { sheet: MARQUEE, cell: [0, 1172, 866, 1164], focus: [0.5, 1] },
  look4: { sheet: MARQUEE, cell: [878, 1172, 866, 1164], focus: [0.5, 1] },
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

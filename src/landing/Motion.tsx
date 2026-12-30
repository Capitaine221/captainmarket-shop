"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { bezier, easing } from "./bezier";

type Curve = [number, number, number, number];
const FADE: Curve = [0.25, 0.6, 0.3, 1];
const REVEAL: Curve = [0.3, 0, 0.2, 1];
const LOOK_EVERY = 1270;

/** Plays the whole landing: load sequence, wheel gliding, collage and marquee. Leaves nothing behind when the page is left. */
function play(root: HTMLElement) {
  const all = <T extends HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const one = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 820px)");
  let gone = false;
  const undo: (() => void)[] = [];
  const unit = () => (phone.matches ? innerWidth / 390 : Math.min(innerWidth / 1440, innerHeight / 956));

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms);
    undo.push(() => clearTimeout(t));
  };
  const animate = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const a = el.animate(frames, { fill: "both", ...options });
    undo.push(() => a.cancel());
  };
  const fade = (name: string, delay: number, duration: number, curve = FADE) =>
    all(`[data-in="${name}"]`).forEach((el) => animate(el, [{ opacity: 0 }, { opacity: 1 }], { delay, duration, easing: easing(curve) }));

  /** Horizontal bands that each grow down from their own top edge until the picture is whole. */
  const strips = (el: HTMLElement, pitch: number, phase: number, ms: number, curve: Curve, done?: () => void) => {
    const ease = bezier(curve);
    const from = (phase % pitch) - pitch;
    const paint = (f: number) => {
      const a = Math.max(0.6, f * pitch);
      const mask = `repeating-linear-gradient(180deg, #000 ${from}px ${from + a}px, transparent ${from + a}px ${from + pitch}px)`;
      el.style.maskImage = mask;
    };
    const clear = () => el.style.removeProperty("mask-image");
    const t0 = performance.now();
    paint(0);
    el.style.opacity = "1";
    const frame = (now: number) => {
      if (gone) return;
      const t = Math.min(1, Math.max(0, now - t0) / ms);
      if (t < 1) {
        paint(ease(t));
        requestAnimationFrame(frame);
      } else {
        clear();
        done?.();
      }
    };
    requestAnimationFrame(frame);
    undo.push(() => {
      clear();
      el.style.removeProperty("opacity");
    });
  };

  /** Letters appear one by one, top to bottom. Returns when the last one is done. */
  const wipe = (line: number, delay: number, step: number) => {
    const letters = all(`[data-line="${line}"] > .ld-lt`);
    letters.forEach((el, i) =>
      animate(el, [{ clipPath: "inset(0 0 100% 0)", opacity: 0.35 }, { clipPath: "inset(0)", opacity: 1 }], { delay: delay + i * step, duration: 110, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" }),
    );
    return delay + (letters.length - 1) * step + 110;
  };

  /* The outlined word always spans the same width, whatever the font does. */
  const fit = () => {
    const word = one(".ld-outline > span");
    word.style.letterSpacing = "0px";
    const target = (phone.matches ? 370 : 1384) * unit();
    word.style.letterSpacing = `${(target - word.getBoundingClientRect().width) / 6}px`;
  };
  const rows = [one(".ld-row1"), one(".ld-row2")];
  let loops = [0, 0];
  const measure = () => {
    fit();
    loops = rows.map((r) => r.offsetWidth / 6);
  };
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const slide = (d: number) => {
    const o = -6 * unit();
    if (!loops[0]) return;
    rows[0].style.transform = `translate3d(${mod(d, loops[0]) - loops[0] + o}px,0,0)`;
    rows[1].style.transform = `translate3d(${o - mod(d, loops[1])}px,0,0)`;
  };
  const onResize = () => {
    measure();
    if (still) slide(0);
  };
  addEventListener("resize", onResize);
  undo.push(() => removeEventListener("resize", onResize));

  const fonts = document.fonts.ready.then(() => {
    if (!gone) onResize();
  });
  root.dataset.live = still ? "still" : "on";
  undo.push(() => delete root.dataset.live);
  const stop = () => {
    gone = true;
    undo.forEach((f) => f());
  };
  if (still) return stop;

  /* Load sequence */
  const athlete = one<HTMLImageElement>('[data-in="athlete"]');
  const intro = () => {
    if (gone) return;
    const u = unit();
    const [pitch, phase, drop] = phone.matches ? [50, 90, 150] : [83, 98, 236];
    fade("nav", 0, 550);
    animate(athlete, [{ transform: `translateY(${-drop * u}px)` }, { transform: "none" }], { delay: 1020, duration: 620, easing: "cubic-bezier(.3,0,.15,1)" });
    strips(athlete, pitch * u, phase * u, 650, REVEAL);
    fade("rays", 1100, 600);
    fade("video", 1130, 550);
    fade("copy", 1240, 350);
    fade("ctas", 1370, 500);
    wipe(1, 1540, 18);
    let t = wipe(2, 1570, 40) + 150;
    const word = all('[data-line="2"] > .ld-st');
    const tail = word.slice(3);
    const show = (el: HTMLElement, on: boolean) => () => {
      el.style.visibility = on ? "" : "hidden";
    };
    undo.push(() => tail.forEach((el) => show(el, true)()));
    [...tail].reverse().forEach((el, i) => later(show(el, false), t + i * 45));
    t += (tail.length - 1) * 45 + 450;
    tail.forEach((el, i) => later(show(el, true), t + i * 50));
  };
  const patience = new Promise((r) => later(() => r(0), 4000));
  Promise.race([Promise.all([athlete.decode().catch(() => {}), fonts]), patience]).then(intro);

  /* Wheel gliding: touch, keys and the scrollbar stay native. */
  let target = scrollY;
  let gliding = false;
  let last = 0;
  const glide = (now: number) => {
    if (gone || !gliding) return;
    const left = target - scrollY;
    const at = position + (target - position) * (1 - 0.9 ** (Math.min(now - last, 64) / 16.67));
    last = now;
    position = Math.abs(target - at) < 0.5 ? target : at;
    scrollTo({ top: position, behavior: "instant" });
    if (position === target || (left === 0 && Math.abs(target - position) < 1)) gliding = false;
    else requestAnimationFrame(glide);
  };
  let position = scrollY;
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.defaultPrevented || useCart.getState().drawerOpen || document.querySelector("dialog[open]")) return;
    if ((e.target as Element | null)?.closest?.(".pop-corner")) return;
    e.preventDefault();
    const by = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    if (!gliding) target = position = scrollY;
    target = Math.min(Math.max(target + by, 0), document.documentElement.scrollHeight - innerHeight);
    if (!gliding && target !== position) {
      gliding = true;
      last = performance.now();
      requestAnimationFrame(glide);
    }
  };
  const letGo = () => {
    gliding = false;
  };
  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("keydown", letGo);
  addEventListener("pointerdown", letGo);
  undo.push(() => {
    removeEventListener("wheel", onWheel);
    removeEventListener("keydown", letGo);
    removeEventListener("pointerdown", letGo);
  });

  /* Collage and marquee */
  const collage = one(".ld-collage");
  const marquee = one(".ld-marquee");
  const looks = all(".ld-look");
  let collageDone = false;
  let marqueeDone = false;
  let drifting = 0;
  const settled = (r: DOMRect, top: number, bottom: number) =>
    (r.top < innerHeight * top && r.bottom > innerHeight * bottom) || (r.top >= 0 && r.bottom <= innerHeight);

  const cycle = (current: number) => {
    const next = (current + 1) % looks.length;
    later(() => {
      looks[current].style.zIndex = "1";
      looks[next].style.zIndex = "2";
      strips(looks[next], 34 * unit(), 0, 200, [0.3, 0, 0.3, 1], () => {
        looks[current].style.opacity = "0";
      });
      cycle(next);
    }, LOOK_EVERY);
  };
  undo.push(() => looks.forEach((l) => l.removeAttribute("data-shown")));

  const tick = (now: number) => {
    if (gone) return;
    if (!collageDone && settled(collage.getBoundingClientRect(), 0.18, 0.3)) {
      collageDone = true;
      strips(one('[data-in="center"]'), 40 * unit(), 0, 470, REVEAL);
      fade("side", 0, 500, [0.45, 0, 0.35, 1]);
    }
    const r = marquee.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) slide(-r.top * 0.45 + (drifting ? (now - drifting) * 0.05 * unit() : 0));
    if (!marqueeDone && settled(r, 0.15, 0.4)) {
      marqueeDone = true;
      fade("tag", 0, 150);
      const end = Math.max(wipe(3, 150, 18), wipe(4, 180, 40));
      later(() => {
        drifting = performance.now();
        cycle(0);
      }, end + 400);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return stop;
}

export default function Motion() {
  useEffect(() => play(document.getElementById("ld")!), []);
  return null;
}

"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { bezier, easing } from "./bezier";

type Curve = [number, number, number, number];
const FADE: Curve = [0.25, 0.6, 0.3, 1];
const REVEAL: Curve = [0.3, 0, 0.2, 1];

/** Plays the whole landing: load sequence, wheel gliding and marquee. Leaves nothing behind when the page is left. */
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

  const rows = [one(".ld-row1"), one(".ld-row2")];
  let loops = [0, 0];
  const measure = () => {
    loops = rows.map((r) => r.offsetWidth / 6);
  };
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const slide = (d: number) => {
    const o = -6 * unit();
    if (!loops[0]) return;
    rows[0].style.transform = `translate3d(${mod(d, loops[0]) - loops[0] + o}px,0,0)`;
    rows[1].style.transform = `translate3d(${o - mod(d, loops[1])}px,0,0)`;
  };
  /** Best sellers run against the text behind them: the first row to the left, the second to the right. */
  const lanes = all(".ld-lane").map((el, i) => ({ el, list: el.firstElementChild as HTMLElement, way: i ? 1 : -1, at: 0, loop: 0 }));
  type LaneState = (typeof lanes)[number];
  const place = (l: LaneState) => {
    if (l.loop) l.list.style.transform = `translate3d(${mod(l.at, l.loop) - l.loop}px,0,0)`;
  };
  undo.push(() => lanes.forEach((l) => l.list.style.removeProperty("transform")));
  const onResize = () => {
    measure();
    if (!still) lanes.forEach((l) => {
      const before = l.loop;
      l.loop = l.list.offsetWidth / 2;
      if (before) l.at *= l.loop / before;
      place(l);
    });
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
    const [pitch, phase] = phone.matches ? [50, 90] : [83, 98];
    fade("nav", 0, 550);
    animate(athlete, [{ transform: "scale(1.5)" }, { transform: "none" }], { delay: 450, duration: 2400, easing: "cubic-bezier(.45,0,.15,1)" });
    strips(athlete, pitch * u, phase * u, 650, REVEAL);

    fade("video", 1130, 550);
    fade("copy", 1240, 350);
    fade("ctas", 1370, 500);
    wipe(1, 1540, 22);
    let t = wipe(2, 1690, 55) + 150;
    const word = all('[data-line="2"] > .ld-st');
    const tail = word.slice(1);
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
    if (e.ctrlKey || e.defaultPrevented || useCart.getState().drawerOpen) return;
    // The page stays put behind an open menu or search bar.
    const dialog = document.querySelector("dialog[open]");
    if (dialog) {
      if (dialog === e.target || !dialog.contains(e.target as Node)) e.preventDefault();
      return;
    }
    if ((e.target as Element | null)?.closest?.(".pop-corner, .pc-desc")) return;
    // Sideways gestures belong to the categories, which slide by four.
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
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

  /* Marquee */
  const marquee = one(".ld-marquee");
  const mouse = matchMedia("(hover: hover)");
  lanes.forEach((l) => {
    let held: number | null = null;
    let x = 0;
    const listen = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      l.el.addEventListener(type, fn);
      undo.push(() => l.el.removeEventListener(type, fn));
    };
    // A finger can push the row along; the page keeps the vertical swipes.
    listen("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      held = e.pointerId;
      x = e.clientX;
      l.el.dataset.held = "true";
    });
    listen("pointermove", (e) => {
      if (e.pointerId !== held) return;
      l.at += e.clientX - x;
      x = e.clientX;
      place(l);
    });
    const release = () => {
      held = null;
      delete l.el.dataset.held;
    };
    listen("pointerup", release);
    listen("pointercancel", release);
    listen("pointerleave", release);
    // Tabbing to a card brings it to the middle, wherever the row has got to.
    listen("focusin", (e) => {
      const card = e.target as HTMLElement;
      if (!card.matches(":focus-visible")) return;
      const box = card.getBoundingClientRect();
      const now = new DOMMatrix(getComputedStyle(l.list).transform).e;
      // Nothing sits left of the first card, so it stops near the edge instead of the middle.
      l.at = Math.min(now + innerWidth / 2 - (box.left + box.width / 2), 40 * unit());
      l.list.style.transform = `translate3d(${l.at}px,0,0)`;
    });
  });
  const paused = (l: LaneState) => l.el.dataset.held || (mouse.matches && l.el.querySelector("a:hover")) || l.el.querySelector("a:focus-visible");
  let marqueeDone = false;
  let drifting = 0;
  const settled = (r: DOMRect, top: number, bottom: number) =>
    (r.top < innerHeight * top && r.bottom > innerHeight * bottom) || (r.top >= 0 && r.bottom <= innerHeight);

  let before = 0;
  let top = 0;

  const tick = (now: number) => {
    if (gone) return;
    const r = marquee.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      slide(-r.top * 0.45 + (drifting ? (now - drifting) * 0.05 * unit() : 0));
      const time = Math.min(now - before, 64);
      for (const l of lanes) {
        if (paused(l)) continue;
        l.at += l.way * (time * 0.045 * unit() + (top - r.top) * 0.25);
        place(l);
      }
    }
    before = now;
    top = r.top;
    if (!marqueeDone && settled(r, 0.15, 0.4)) {
      marqueeDone = true;
      fade("tag", 0, 150);
      const end = Math.max(wipe(3, 150, 18), wipe(4, 180, 40));
      later(() => {
        drifting = performance.now();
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

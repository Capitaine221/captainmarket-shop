const FLIGHT_MS = 1200;
/** Share of the flight spent lifting the picture off the page before it leaves. */
const LIFT = 0.2;
/** Share of the flight at which the picture reaches the basket and starts to fade. */
const LAND = 0.9;

/** The picture the shopper is looking at: the card's visible slide, the bottom bar's thumbnail, or the product page's main photo. */
function visiblePicture(from: Element) {
  const frame = from.closest(".g-pic, .pdp-stick") ?? from.closest(".pdp-main")?.querySelector(".pdp-stage");
  return [...(frame?.querySelectorAll("img") ?? [])].find((img) => img.naturalWidth > 0 && Number(getComputedStyle(img).opacity) > 0.5);
}

/** Sends a copy of the product picture into the header's basket, then calls `done` (at once when there is nothing to animate). */
export function flyToBasket(from: Element, done: () => void) {
  const basket = document.querySelector<HTMLElement>("[data-basket]");
  const picture = visiblePicture(from);
  if (!basket || !picture || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();

  const start = picture.getBoundingClientRect();
  const end = basket.getBoundingClientRect();
  const shown = Math.min(start.width, start.height);
  // Small thumbnails grow as they lift, so the flight stays easy to follow.
  const size = Math.min(Math.max(shown, 180), 380);
  const x = start.left + start.width / 2;
  const y = start.top + start.height / 2;
  // Near the left edge, drift inwards while lifting so nothing is cut off.
  const drift = Math.max(0, size * 0.54 + 8 - x);
  const dx = end.left + end.width / 2 - x;
  // On the home page the header scrolls away: aim for the top edge, where the bag panel opens.
  const dy = Math.max(end.top + end.height / 2, 24) - y;

  // Two layers, so different easings on each axis draw a curve.
  const across = document.createElement("div");
  across.setAttribute("aria-hidden", "true");
  across.style.cssText = `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;z-index:45;pointer-events:none`;
  const up = document.createElement("img");
  up.src = picture.currentSrc || picture.src;
  up.alt = "";
  up.style.cssText = "width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 14px 18px rgb(13 23 19 / .45))";
  across.append(up);
  document.body.append(across);

  const timing = { duration: FLIGHT_MS, fill: "forwards" } as const;
  across.animate(
    [{ transform: "none" }, { transform: `translateX(${drift}px)`, offset: LIFT, easing: "cubic-bezier(.45, 0, .7, .85)" }, { transform: `translateX(${dx}px)`, offset: LAND }, { transform: `translateX(${dx}px)` }],
    timing,
  );
  const flight = up.animate(
    [
      { transform: `scale(${Math.min(shown / size, 1)})`, easing: "ease-out" },
      { transform: `translateY(${shown < size ? -size / 2 : -14}px) scale(1.08)`, offset: LIFT, easing: "cubic-bezier(.45, .05, .55, 1)" },
      { transform: `translateY(${dy}px) scale(${56 / size})`, opacity: 1, offset: LAND },
      { transform: `translateY(${dy}px) scale(${20 / size})`, opacity: 0 },
    ],
    timing,
  );
  flight.finished.catch(() => {}).then(() => {
    across.remove();
    basket.querySelector("svg")?.animate({ transform: ["scale(1)", "scale(1.6)", "scale(.9)", "scale(1)"] }, { duration: 450, easing: "ease-out" });
    // Leave the basket's bounce in view before the bag panel covers it.
    setTimeout(done, 250);
  });
}

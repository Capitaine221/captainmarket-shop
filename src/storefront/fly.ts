const FLIGHT_MS = 700;

/** The picture the shopper is looking at: the card's visible slide, or the product page's main photo. */
function visiblePicture(from: Element) {
  const frame = from.closest(".g-pic") ?? from.closest(".pdp-main")?.querySelector(".pdp-stage");
  return [...(frame?.querySelectorAll("img") ?? [])].find((img) => img.naturalWidth > 0 && Number(getComputedStyle(img).opacity) > 0.5);
}

/** Sends a copy of the product picture into the header's basket, then calls `done` (at once when there is nothing to animate). */
export function flyToBasket(from: Element, done: () => void) {
  const basket = document.querySelector<HTMLElement>("[data-basket]");
  const picture = visiblePicture(from);
  if (!basket || !picture || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();

  const start = picture.getBoundingClientRect();
  const end = basket.getBoundingClientRect();
  const size = Math.min(start.width, start.height, 320);
  const x = start.left + start.width / 2;
  const y = start.top + start.height / 2;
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
  up.style.cssText = "width:100%;height:100%;object-fit:contain";
  across.append(up);
  document.body.append(across);

  const timing = { duration: FLIGHT_MS, fill: "forwards" } as const;
  across.animate({ transform: ["none", `translateX(${dx}px)`] }, { ...timing, easing: "cubic-bezier(.4, 0, .7, .8)" });
  const flight = up.animate(
    [
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.8 },
      { transform: `translateY(${dy}px) scale(${24 / size})`, opacity: 0.2 },
    ],
    { ...timing, easing: "cubic-bezier(.45, .1, .5, 1)" },
  );
  flight.finished.catch(() => {}).then(() => {
    across.remove();
    basket.querySelector("svg")?.animate({ transform: ["scale(1)", "scale(1.25)", "scale(1)"] }, { duration: 300, easing: "ease-out" });
    done();
  });
}

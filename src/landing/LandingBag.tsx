"use client";

import { useSyncExternalStore } from "react";
import { useCart } from "@/lib/cart";
import { Icon } from "@/storefront/ui";

const never = () => () => {};

export default function LandingBag() {
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const open = useCart((s) => s.openDrawer);
  // The bag lives in localStorage, so the server always renders it empty.
  const n = useSyncExternalStore(never, () => count, () => 0);
  return (
    <button type="button" className="ld-bag" data-basket onClick={open} aria-label={`Open bag, ${n} item${n === 1 ? "" : "s"}`}>
      <Icon name="basket" />
      {n > 0 && <span>{n}</span>}
    </button>
  );
}

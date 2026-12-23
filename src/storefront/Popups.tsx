"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import PopupCard, { type PopupItem } from "./PopupCard";

const DELAY_MS = 3000;
const CLOSED = "cm-popups-closed";
const SHOWN = "cm-popup-shown";

function closedKeys(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLOSED) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** One pop-up per visit, never during checkout, and a closed one does not come back until it is edited. */
export default function Popups({ items }: { items: PopupItem[] }) {
  const path = usePathname();
  const [item, setItem] = useState<PopupItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (item || path === "/cart") return;
    let timer: ReturnType<typeof setTimeout>;
    const tryShow = () => {
      try {
        if (sessionStorage.getItem(SHOWN)) return;
      } catch {}
      const closed = closedKeys();
      const next = items.find((p) => !closed.includes(p.key));
      if (!next) return;
      // Wait while the menu or the bag is open.
      if (useCart.getState().drawerOpen || document.querySelector("dialog[open]")) {
        timer = setTimeout(tryShow, 1500);
        return;
      }
      try {
        sessionStorage.setItem(SHOWN, "1");
      } catch {}
      setItem(next);
    };
    timer = setTimeout(tryShow, DELAY_MS);
    return () => clearTimeout(timer);
  }, [item, items, path]);

  useEffect(() => {
    if (item?.kind === "PROMO") dialog.current?.showModal();
  }, [item]);

  if (!item) return null;

  const close = () => {
    try {
      localStorage.setItem(CLOSED, JSON.stringify([...closedKeys(), item.key].slice(-50)));
    } catch {}
    setItem(null);
  };

  if (item.kind === "UPDATE") {
    return (
      <aside className="pop-corner" aria-labelledby="pop-title">
        <PopupCard item={item} onClose={close} titleId="pop-title" />
      </aside>
    );
  }
  return (
    <dialog ref={dialog} className="pop" aria-labelledby="pop-title" onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <PopupCard item={item} onClose={close} titleId="pop-title" />
    </dialog>
  );
}

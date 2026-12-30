"use client";

import { useMemo, useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/storefront/ui";

export type Found = { slug: string; title: string; price: string; kind: string; src: string | null };
type Links = { title: string; href: string }[];

/** Native dialogs keep the focus inside and close on Escape; a click on a link, a close button or the page behind closes them too. */
function closeOn(e: MouseEvent<HTMLDialogElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  const outside = e.target === e.currentTarget && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
  if (outside || (e.target as HTMLElement).closest("a, [data-close]")) e.currentTarget.close();
}

export function SideMenu({ main, brands, help }: { main: Links; brands: Links; help: Links }) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = (l: Links) => l.map((x) => <Link key={x.href} href={x.href}>{x.title}</Link>);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label="Menu" aria-haspopup="dialog"><Icon name="menu" /></button>
      <dialog ref={ref} className="pc-menu" aria-label="Menu" onClick={closeOn}>
        <button type="button" data-close className="pc-x" aria-label="Close menu"><Icon name="close" size={18} /></button>
        <nav aria-label="Categories" className="pc-menu-main">{list(main)}</nav>
        <nav aria-label="Collections"><h2>Collections</h2>{list(brands)}</nav>
        <nav aria-label="Help"><h2>Help</h2>{list(help)}</nav>
      </dialog>
    </>
  );
}

/** Brand names are written with digits (CHR0M3, B4P3), so "chrome" and "bape" have to find them. */
const plain = (s: string) => s.toLowerCase().replace(/[01345]/g, (d) => ({ 0: "o", 1: "i", 3: "e", 4: "a", 5: "s" })[d]!).replace(/[^a-z0-9]+/g, " ").trim();
const MOST = 6;

export function SearchBar({ items }: { items: Found[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const index = useMemo(() => items.map((i) => ({ i, text: plain(`${i.title} ${i.kind}`) })), [items]);
  const words = plain(query).split(" ").filter(Boolean);
  const found = words.length ? index.filter(({ text }) => words.every((w) => text.includes(w))).map(({ i }) => i) : [];
  return (
    <>
      <button type="button" onClick={() => { ref.current?.showModal(); field.current?.select(); }} aria-label="Search" aria-haspopup="dialog"><Icon name="search" /></button>
      <dialog ref={ref} className="pc-search" aria-label="Search" onClick={closeOn}>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <Icon name="search" />
          <input ref={field} autoFocus type="text" enterKeyHint="search" autoComplete="off" spellCheck={false} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" aria-label="Search products" />
          <button type="button" data-close className="pc-x" aria-label="Close search"><Icon name="close" size={18} /></button>
        </form>
        <p className={words.length ? "pc-count" : "pc-sr"} role="status">
          {!words.length ? "" : found.length ? `${found.length} ${found.length === 1 ? "product" : "products"}${found.length > MOST ? `, showing ${MOST}` : ""}` : "No products found. Try a brand, a colour or a type of clothing."}
        </p>
        {found.length > 0 && (
          <ul>
            {found.slice(0, MOST).map((f) => (
              <li key={f.slug}>
                <Link href={`/category/all?piece=${f.slug}`}>
                  <span>{f.src && <Image src={f.src} alt="" fill sizes="180px" />}</span>
                  {f.title}
                  <b>{f.price}</b>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </>
  );
}

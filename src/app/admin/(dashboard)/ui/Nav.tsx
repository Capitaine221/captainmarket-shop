"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav({ links, unread }: { links: { href: string; title: string }[]; unread: number }) {
  const here = usePathname();
  const ref = useRef<HTMLElement>(null);
  // On phones the menu is a strip that scrolls sideways: bring the open page into view.
  useEffect(() => {
    const strip = ref.current?.parentElement;
    const link = ref.current?.querySelector<HTMLElement>("[aria-current]");
    if (strip && link && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2 });
  }, [here]);
  const on = (href: string) => (href === "/admin" ? here === href : here === href || here.startsWith(`${href}/`));
  return (
    <nav ref={ref} className="adm-nav" aria-label="Admin">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={on(l.href) ? "page" : undefined}>
          {l.title}
          {l.href === "/admin/messages" && unread > 0 && (
            <span className="adm-badge">
              {unread}
              <span className="sr-only"> non lus</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

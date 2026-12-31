import Link from "next/link";
import { helpMenu, type NavLink } from "@/lib/nav";
import type { Cat, Item } from "@/storefront/catalog";
import logo from "@/storefront/logo.png";
import { BagButton, SavedLink } from "@/storefront/ui";
import type { Card } from "./cards";
import { SearchBar, SideMenu } from "./Overlays";

/** The white side bar (a top bar on phones): logo, menu, search, saved, account and bag. */
export default function Bar({ cats, items, cards, brands }: { cats: Cat[]; items: Item[]; cards: Card[]; brands: NavLink[] }) {
  return (
    <div className="pc-bar">
      <Link href="/" className="pc-logo" aria-label="CaptainMarket, home" style={{ maskImage: `url(${logo.src})` }} />
      <div className="pc-acts">
        <SideMenu cards={cards} brands={brands} help={helpMenu} />
        <SearchBar items={items.map((i) => ({ slug: i.slug, title: i.title, price: i.price, kind: cats.find((c) => c.key === i.cat)?.label ?? "", src: i.img?.src ?? null }))} />
        <SavedLink />
        <Link href="/account" aria-label="Account" className="pc-acct">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="6" r="3.2" /><path d="M2.8 16c.7-3.2 3.2-5 6.2-5s5.5 1.8 6.2 5" /></svg>
        </Link>
        <BagButton />
      </div>
    </div>
  );
}

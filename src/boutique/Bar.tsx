import Link from "next/link";
import { brandCollections, helpMenu } from "@/lib/nav";
import type { Cat } from "@/storefront/catalog";
import logo from "@/storefront/logo.png";
import { BagButton, Icon, MenuDialog, SavedLink } from "@/storefront/ui";

const links = (l: { title: string; href: string }[]) => l.map((x) => <Link key={x.href} href={x.href}>{x.title}</Link>);

/** The white side bar (a top bar on phones): logo, menu, search, saved, account and bag. */
export default function Bar({ cats }: { cats: Cat[] }) {
  return (
    <div className="pc-bar">
      <Link href="/" className="pc-logo" aria-label="CaptainMarket, home" style={{ maskImage: `url(${logo.src})` }} />
      <div className="pc-acts">
        <MenuDialog>
          <nav aria-label="Menu" className="v-menu-main">
            {links([{ title: "Everything", href: "/category/all" }, ...cats.map((c) => ({ title: c.label, href: `/category/${c.slug}` }))])}
          </nav>
          <div className="v-menu-side">{links([...brandCollections, ...helpMenu])}</div>
        </MenuDialog>
        <Link href="/search" aria-label="Search"><Icon name="search" /></Link>
        <SavedLink />
        <Link href="/account" aria-label="Account" className="pc-acct">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="6" r="3.2" /><path d="M2.8 16c.7-3.2 3.2-5 6.2-5s5.5 1.8 6.2 5" /></svg>
        </Link>
        <BagButton />
      </div>
    </div>
  );
}

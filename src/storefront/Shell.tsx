import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { helpMenu, type NavLink } from "@/lib/nav";
import type { Cat } from "./catalog";
import logo from "./logo.png";
import { BagButton, Icon, MenuDialog, SavedLink } from "./ui";

export default function Shell({ cats, brands, children }: { cats: Cat[]; brands: NavLink[]; children: ReactNode }) {
  const shop = [{ title: "Everything", href: "/category/all" }, ...cats.map((c) => ({ title: c.label, href: `/category/${c.slug}` }))];
  const links = (l: { title: string; href: string }[]) => l.map((x) => <Link key={x.href} href={x.href}>{x.title}</Link>);
  return (
    <>
      <a href="#main" className="v-skip">Skip to content</a>
      <header className="v-bar">
        <Link href="/" className="v-logo"><Image src={logo} alt="CaptainMarket, home" sizes="120px" loading="eager" /></Link>
        <nav aria-label="Categories" className="v-nav">{links(shop)}</nav>
        <div>
          <Link href="/search" aria-label="Search"><Icon name="search" /></Link>
          <SavedLink />
          <BagButton />
          <MenuDialog>
            <nav aria-label="Menu" className="v-menu-main">{links(shop)}</nav>
            <div className="v-menu-side">{links([...brands, ...helpMenu])}</div>
          </MenuDialog>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="v-foot">
        <Image src={logo} alt="CaptainMarket" sizes="380px" className="v-mark" />
        <p>Insured, tracked shipping worldwide.<br />7-day returns on eligible items.</p>
        <nav aria-label="Shop">{links(shop)}</nav>
        <nav aria-label="Help">{links(helpMenu)}</nav>
        <small>© {new Date().getFullYear()} CaptainMarket</small>
      </footer>
    </>
  );
}

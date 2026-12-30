import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import Link from "next/link";
import CartDrawer from "@/components/CartDrawer";
import { brandCollections, helpMenu } from "@/lib/nav";
import { sans, serif } from "@/storefront/fonts";
import logo from "@/storefront/logo.png";
import Popups from "@/storefront/Popups";
import { getPopups, getStore } from "@/storefront/store";
import { BagButton, Icon, MenuDialog, SavedLink } from "@/storefront/ui";
import "@/storefront/velours.css";
import "@/landing/landing.css";
import "@/boutique/boutique.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-archivo" });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter" });

export const metadata: Metadata = {
  title: "CaptainMarket",
  description: "Clothing and fragrance, chosen with care. Insured shipping worldwide.",
};

export const revalidate = 300;

/** The shop page has its own frame and side bar; the bag and the pop-ups are the same as everywhere. */
export default async function BoutiqueLayout({ children }: { children: React.ReactNode }) {
  const [{ cats }, popups] = await Promise.all([getStore(), getPopups()]);
  const links = (l: { title: string; href: string }[]) => l.map((x) => <Link key={x.href} href={x.href}>{x.title}</Link>);
  return (
    <div lang="en" className={`${archivo.variable} ${inter.variable}`}>
      <div className="pc">
        <a href="#main" className="pc-skip">Skip to content</a>
        <header className="pc-bar">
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
        </header>
        <main id="main">{children}</main>
      </div>
      <div className={`velours ld-shop ${serif.variable} ${sans.variable}`}>
        <CartDrawer />
        <Popups items={popups} />
      </div>
    </div>
  );
}

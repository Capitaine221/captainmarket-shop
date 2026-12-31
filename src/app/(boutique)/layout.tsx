import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import Bar from "@/boutique/Bar";
import { toCards } from "@/boutique/cards";
import { toPiece } from "@/boutique/pieces";
import CartDrawer from "@/components/CartDrawer";
import { sans, serif } from "@/storefront/fonts";
import Popups from "@/storefront/Popups";
import { getPopups, getStore } from "@/storefront/store";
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
  const [{ products, cats, items, menu, images, names, brands }, popups] = await Promise.all([getStore(), getPopups()]);
  return (
    <div lang="en" className={`${archivo.variable} ${inter.variable}`}>
      <div className="pc">
        <a href="#main" className="pc-skip">Skip to content</a>
        <header><Bar cats={cats} items={items} brands={brands} cards={toCards(menu, products.map((p) => toPiece(p, names)), images)} /></header>
        <main id="main">{children}</main>
      </div>
      <div className={`velours ld-shop ${serif.variable} ${sans.variable}`}>
        <CartDrawer />
        <Popups items={popups} />
      </div>
    </div>
  );
}

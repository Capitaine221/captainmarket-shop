import type { Metadata } from "next";
import CartDrawer from "@/components/CartDrawer";
import { sans, serif } from "@/storefront/fonts";
import Popups from "@/storefront/Popups";
import Shell from "@/storefront/Shell";
import { getPopups, getStore } from "@/storefront/store";
import "@/storefront/velours.css";

export const metadata: Metadata = {
  title: "CaptainMarket",
  description: "Clothing and fragrance, chosen with care. Insured shipping worldwide.",
};

// Menus follow the catalog, so static pages refresh on their own every few minutes.
export const revalidate = 300;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [{ cats, brands }, popups] = await Promise.all([getStore(), getPopups()]);
  return (
    <div lang="en" className={`velours ${serif.variable} ${sans.variable}`}>
      <Shell cats={cats} brands={brands}>{children}</Shell>
      <CartDrawer />
      <Popups items={popups} />
    </div>
  );
}

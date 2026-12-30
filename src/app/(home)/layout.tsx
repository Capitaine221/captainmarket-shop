import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import CartDrawer from "@/components/CartDrawer";
import { sans, serif } from "@/storefront/fonts";
import Popups from "@/storefront/Popups";
import { getPopups } from "@/storefront/store";
import "@/storefront/velours.css";
import "@/landing/landing.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-archivo" });

export const metadata: Metadata = {
  title: "CaptainMarket",
  description: "Clothing and fragrance, chosen with care. Insured shipping worldwide.",
};

export const revalidate = 300;

/** The landing page has its own frame; the bag and the pop-ups are the shop's. */
export default async function HomeLayout({ children }: { children: React.ReactNode }) {
  const popups = await getPopups();
  return (
    <div lang="en" className={archivo.variable}>
      {children}
      <div className={`velours ld-shop ${serif.variable} ${sans.variable}`}>
        <CartDrawer />
        <Popups items={popups} />
      </div>
    </div>
  );
}

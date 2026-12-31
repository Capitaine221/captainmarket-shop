import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./admin.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-archivo" });

export const metadata: Metadata = { title: "Admin | CaptainMarket" };

/** Same typeface and look as the shop, for the sign-in page and every page behind it. */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className={`adm ${archivo.variable}`}>{children}</div>;
}

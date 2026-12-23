import { sans, serif } from "@/storefront/fonts";

/** Loads the shop's typefaces so the preview matches what visitors see. */
export default function PopupsLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${serif.variable} ${sans.variable}`}>{children}</div>;
}

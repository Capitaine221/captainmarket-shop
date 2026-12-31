"use client";

import { usePathname, useSearchParams } from "next/navigation";

const TEXT: Record<string, string> = { categorie: "Catégorie enregistrée", produit: "Produit enregistré", popup: "Pop-up enregistré" };

/** Animated confirmation. A save action asks for it by redirecting to a page with ?ok=…, which is then removed from the address. */
export default function Saved() {
  const path = usePathname();
  const text = TEXT[useSearchParams().get("ok") ?? ""];
  return (
    <div role="status">
      {text && (
        <div className="adm-saved" onAnimationEnd={(e) => { if (e.target === e.currentTarget) window.history.replaceState(null, "", path); }}>
          <i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.8 9.8 18 19.5 7" /></svg></i>
          {text}
        </div>
      )}
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import PopupCard, { type PopupKind } from "@/storefront/PopupCard";
import { savePopup, type PopupFormState } from "../../popup-actions";

type Popup = { id: string; kind: string; title: string; message: string; linkUrl: string | null; linkLabel: string | null; active: boolean };

const KINDS: { value: PopupKind; label: string; help: string }[] = [
  { value: "PROMO", label: "Annonce promo", help: "Grande fenêtre au centre de l'écran : promotion, abonnement Instagram, nouveauté." },
  { value: "UPDATE", label: "Mise à jour du site", help: "Petite carte discrète en bas de l'écran : délais de livraison, nouvelle page, information." },
];
const field = "w-full rounded-md border border-neutral-300 px-3 py-2";

export default function PopupForm({ popup }: { popup?: Popup }) {
  const [state, action, pending] = useActionState<PopupFormState, FormData>(savePopup.bind(null, popup?.id ?? null), {});
  const [kind, setKind] = useState<PopupKind>(popup?.kind === "UPDATE" ? "UPDATE" : "PROMO");
  const [title, setTitle] = useState(popup?.title ?? "");
  const [message, setMessage] = useState(popup?.message ?? "");
  const [linkUrl, setLinkUrl] = useState(popup?.linkUrl ?? "");
  const [linkLabel, setLinkLabel] = useState(popup?.linkLabel ?? "");
  const [active, setActive] = useState(popup?.active ?? true);

  return (
    <div className="grid gap-8 xl:grid-cols-2 items-start">
      <form action={action} className="space-y-6 bg-white p-6 rounded-lg border border-neutral-200">
        <fieldset>
          <legend className="block text-sm font-medium mb-2">Type de pop-up</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {KINDS.map((k) => (
              <label key={k.value} className={`flex gap-2 rounded-md border p-3 cursor-pointer ${kind === k.value ? "border-black bg-neutral-50" : "border-neutral-300"}`}>
                <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="mt-1" />
                <span>
                  <span className="block text-sm font-medium">{k.label}</span>
                  <span className="block text-xs text-neutral-500 mt-1">{k.help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="pop-t" className="block text-sm font-medium mb-1">Titre</label>
          <input id="pop-t" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required placeholder="Follow us on Instagram" className={field} />
        </div>
        <div>
          <label htmlFor="pop-m" className="block text-sm font-medium mb-1">Texte</label>
          <textarea id="pop-m" name="message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} required rows={4} placeholder="New pieces and private offers, before everyone else." className={field} />
          <p className="text-xs text-neutral-500 mt-1">{message.length}/500. La boutique est en anglais, écris de préférence en anglais.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pop-l" className="block text-sm font-medium mb-1">Lien (facultatif)</label>
            <input id="pop-l" name="linkUrl" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://instagram.com/toncompte" className={field} />
            <p className="text-xs text-neutral-500 mt-1">Un site externe, ou une page de ta boutique comme /category/hoodies.</p>
          </div>
          <div>
            <label htmlFor="pop-b" className="block text-sm font-medium mb-1">Texte du bouton</label>
            <input id="pop-b" name="linkLabel" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} maxLength={40} disabled={!linkUrl.trim()} placeholder="See more" className={`${field} disabled:bg-neutral-100 disabled:text-neutral-400`} />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="active" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Afficher ce pop-up sur la boutique
        </label>

        {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        <button type="submit" disabled={pending} className="bg-black text-white px-5 py-2.5 rounded-md text-sm disabled:opacity-60">
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>

      <section aria-label="Aperçu">
        <h2 className="text-sm font-medium mb-2">Aperçu</h2>
        <div className="bg-neutral-300 rounded-lg p-6 grid min-h-96" onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a")) e.preventDefault(); }}>
          <div className={kind === "PROMO" ? "m-auto w-full max-w-[520px]" : "self-end justify-self-end w-full max-w-[400px]"}>
            <PopupCard item={{ kind, title: title || "Titre du pop-up", message: message || "Ton texte apparaîtra ici.", linkUrl: linkUrl.trim() || null, linkLabel: linkLabel.trim() || null }} />
          </div>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { createExtensionKey } from "../../extension-actions";

export default function NewKeyForm() {
  const [state, action, pending] = useActionState(createExtensionKey, {});
  const [copied, setCopied] = useState("");

  return (
    <div className="bg-white rounded-lg border border-neutral-200 p-5">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-48">
          <label htmlFor="name" className="block text-sm font-medium mb-1">Nom de l&apos;extension</label>
          <input id="name" name="name" defaultValue="Captain" maxLength={60} required className="w-full rounded-md border border-neutral-300 px-3 py-2" />
        </div>
        <button disabled={pending} className="bg-black text-white px-5 py-2.5 rounded-md text-sm disabled:opacity-50">{pending ? "Création…" : "Créer une clé"}</button>
      </form>
      {state.key && (
        <div role="status" className="mt-5 rounded-md border border-green-600 bg-green-50 p-4">
          <p className="text-sm font-medium">Copie cette clé maintenant : elle ne sera plus affichée.</p>
          <code className="block mt-2 break-all text-sm">{state.key}</code>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(state.key!).then(() => setCopied(state.key!))}
            className="mt-3 text-sm text-blue-600 hover:underline"
          >
            {copied === state.key ? "Copiée" : "Copier la clé"}
          </button>
        </div>
      )}
    </div>
  );
}

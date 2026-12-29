"use client";

import { deleteExtensionKey } from "../../extension-actions";

export default function DeleteKeyButton({ id, name }: { id: string; name: string }) {
  return (
    <form action={deleteExtensionKey.bind(null, id)} onSubmit={(e) => { if (!confirm(`Couper l'accès de ${name} ? Les produits déjà ajoutés restent dans la boutique.`)) e.preventDefault(); }}>
      <button className="text-sm text-red-600 hover:underline">Couper l&apos;accès</button>
    </form>
  );
}

"use client";

import { deletePopup } from "../../popup-actions";

export default function DeletePopupButton({ id, title }: { id: string; title: string }) {
  return (
    <form action={deletePopup.bind(null, id)} className="inline" onSubmit={(e) => { if (!confirm(`Supprimer le pop-up « ${title} » ?`)) e.preventDefault(); }}>
      <button className="text-red-600 hover:underline">Supprimer</button>
    </form>
  );
}

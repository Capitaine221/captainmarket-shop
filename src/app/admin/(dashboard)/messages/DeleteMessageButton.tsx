"use client";

import { deleteMessage } from "../../message-actions";

export default function DeleteMessageButton({ id, name }: { id: string; name: string }) {
  return (
    <form action={deleteMessage.bind(null, id)} onSubmit={(e) => { if (!confirm(`Supprimer définitivement le message de ${name} ?`)) e.preventDefault(); }}>
      <button className="text-red-600 hover:underline">Supprimer</button>
    </form>
  );
}

"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";

function Yes({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="adm-btn adm-red">
      {pending && <span className="adm-spin" aria-hidden="true" />}
      {label}
    </button>
  );
}

/** A button that asks before it acts, in the shop's style instead of the browser's own window. */
export default function ConfirmButton({ action, question, detail = "Cette action est définitive.", label = "Supprimer" }: { action: () => Promise<void>; question: string; detail?: string; label?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="adm-link adm-danger" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>{label}</button>
      <dialog ref={ref} className="adm-ask" aria-label={question} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <p>{question}</p>
        <p>{detail}</p>
        <form action={async () => { await action(); ref.current?.close(); }}>
          <button type="button" className="adm-btn adm-plain" onClick={() => ref.current?.close()}>Annuler</button>
          <Yes label={label} />
        </form>
      </dialog>
    </>
  );
}

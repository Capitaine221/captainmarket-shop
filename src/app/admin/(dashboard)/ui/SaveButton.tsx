"use client";

import { useFormStatus } from "react-dom";

/** Submits the form around it. The confirmation itself is shown by <Saved /> once the page has changed. */
export default function SaveButton({ label = "Enregistrer", busy = "Enregistrement…" }: { label?: string; busy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="adm-btn">
      {pending && <span className="adm-spin" aria-hidden="true" />}
      {pending ? busy : label}
    </button>
  );
}

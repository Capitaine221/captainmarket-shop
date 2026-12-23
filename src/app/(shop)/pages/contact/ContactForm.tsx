"use client";

import { useActionState } from "react";
import { sendMessage, type ContactState } from "./actions";

const field = "w-full bg-ink-2 border border-line rounded-btn px-4 py-3 outline-none focus:border-gold";

export default function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, {});

  if (state.sent) {
    return <p role="status" className="text-gold">Thanks for reaching out. We&apos;ll reply by email soon.</p>;
  }
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="c-name" className="block text-cream/80 mb-2">Name</label>
        <input id="c-name" name="name" autoComplete="name" maxLength={100} required defaultValue={state.values?.name} className={field} />
      </div>
      <div>
        <label htmlFor="c-email" className="block text-cream/80 mb-2">Email</label>
        <input id="c-email" name="email" type="email" autoComplete="email" maxLength={200} required defaultValue={state.values?.email} className={field} />
      </div>
      <div>
        <label htmlFor="c-message" className="block text-cream/80 mb-2">Message</label>
        <textarea id="c-message" name="message" maxLength={4000} required rows={5} defaultValue={state.values?.message} className={field} />
      </div>
      <div hidden aria-hidden="true">
        <input name="website" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
      </div>
      {state.error && <p role="alert" className="text-sale">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn-primary px-6 py-3 text-sm font-semibold disabled:opacity-60">
        {pending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

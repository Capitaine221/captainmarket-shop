"use client";

import { useActionState, useState } from "react";
import logo from "@/storefront/logo.png";
import { loginAction } from "../../actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  const [shown, setShown] = useState(false);

  return (
    <div className="adm-login">
      <form action={formAction} className="space-y-4">
        <span className="adm-logo" style={{ maskImage: `url(${logo.src})` }} />
        <h1>Connexion admin</h1>
        <div className="adm-secret">
          <input
            type={shown ? "text" : "password"}
            name="password"
            placeholder="Mot de passe"
            required
            aria-label="Mot de passe"
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="w-full"
          />
          <button
            type="button"
            className="adm-eye"
            onClick={() => setShown(!shown)}
            aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            title={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="3" />
              <path className="adm-eye-bar" d="M4 4l16 16" pathLength="1" data-on={!shown} />
            </svg>
          </button>
        </div>
        {state?.error && <p className="text-sm" role="alert">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="adm-btn"
        >
          {pending ? "Connexion…" : "Se connecter"}
        </button>
      </form>
    </div>
  );
}

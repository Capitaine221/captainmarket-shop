"use client";

import { useActionState } from "react";
import logo from "@/storefront/logo.png";
import { loginAction } from "../../actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <div className="adm-login">
      <form action={formAction} className="space-y-4">
        <span className="adm-logo" style={{ maskImage: `url(${logo.src})` }} />
        <h1>Connexion admin</h1>
        <input
          type="password"
          name="password"
          placeholder="Mot de passe"
          required
          aria-label="Mot de passe"
          autoComplete="current-password"
          className="w-full"
        />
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

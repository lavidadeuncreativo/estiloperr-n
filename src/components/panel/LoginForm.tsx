"use client";
import { useActionState } from "react";
import { signIn } from "@/app/panel/actions";

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="mt-6 grid gap-4">
      {demo ? (
        <p className="aviso">Modo de prueba en tu computadora: entra con la contraseña de PANEL_DEMO_PASSWORD.</p>
      ) : (
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
      )}
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state?.error ? (
        <p className="alerta" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn btn-rosa" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { changePasswordAction } from "@/app/panel/actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <section className="card mt-6 grid gap-4" aria-labelledby="cuenta-title">
      <div>
        <h2 id="cuenta-title" className="text-xl font-bold">
          Tu contraseña
        </h2>
        <p className="muted mt-1">Si alguien más te dio tu contraseña para entrar, cámbiala aquí por una que solo tú sepas.</p>
      </div>
      <form action={action} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="field">
          <label htmlFor="new-password">Contraseña nueva</label>
          <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={10} required />
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Escríbela otra vez</label>
          <input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
        </div>
        <button className="btn btn-tinta" disabled={pending}>
          {pending ? "Cambiando…" : "Cambiar contraseña"}
        </button>
      </form>
      {state?.error ? (
        <p className="alerta" role="alert">
          {state.error}
        </p>
      ) : state?.ok ? (
        <p className="aviso" role="status">
          Contraseña cambiada. La próxima vez entra con la nueva.
        </p>
      ) : null}
    </section>
  );
}

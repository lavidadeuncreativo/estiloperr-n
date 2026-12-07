"use client";
import { useActionState } from "react";
import { signUpAction } from "@/app/panel/actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  return (
    <form action={action} className="mt-6 grid gap-4">
      <div className="field">
        <label htmlFor="email">Correo con el que te invitaron</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      <div className="field">
        <label htmlFor="confirm">Escríbela otra vez</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      {state?.error ? (
        <p className="alerta" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn btn-rosa" disabled={pending}>
        {pending ? "Creando tu cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}

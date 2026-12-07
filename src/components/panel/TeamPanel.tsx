"use client";
import { useRef, useTransition } from "react";
import { inviteAction, removeInviteAction } from "@/app/panel/actions";
import type { Invite } from "@/lib/panel/team";
import { ActionButton } from "./ActionButton";
import { useToast } from "./Toaster";

export function TeamPanel({ team, canManage, me, signupUrl }: { team: Invite[]; canManage: boolean; me: string; signupUrl: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);

  return (
    <div className="grid gap-6">
      {canManage ? (
        <section className="card grid gap-4" aria-labelledby="invitar-title">
          <div>
            <h2 id="invitar-title" className="h-m">
              Invitar a alguien
            </h2>
            <p className="muted mt-1">
              Escribe su correo. Luego mándale este enlace para que cree su cuenta: <strong className="break-all">{signupUrl}</strong>
            </p>
          </div>
          <form
            ref={form}
            className="grid gap-4 md:grid-cols-[1.4fr_1fr_auto] md:items-end"
            action={(fd) =>
              start(async () => {
                const r = await inviteAction({ email: fd.get("email"), name: fd.get("name") });
                toast(r.ok ? "Invitación guardada. Ya puede crear su cuenta." : r.error);
                if (r.ok) form.current?.reset();
              })
            }
          >
            <div className="field">
              <label htmlFor="inv-email">Correo</label>
              <input id="inv-email" name="email" type="email" required autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="inv-name">Nombre (opcional)</label>
              <input id="inv-name" name="name" type="text" maxLength={80} autoComplete="off" />
            </div>
            <button className="btn btn-tinta" disabled={pending}>
              {pending ? "Guardando…" : "Invitar"}
            </button>
          </form>
        </section>
      ) : null}

      <section className="card" aria-labelledby="equipo-title">
        <h2 id="equipo-title" className="h-m">
          Quién puede entrar al panel
        </h2>
        {team.length === 0 ? (
          <p className="muted mt-3">Todavía no hay nadie más. Invita a quien te ayude con pedidos o envíos.</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {team.map((t) => (
              <li key={t.email} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-hueso px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{t.name || t.email.split("@")[0]}</p>
                  <p className="muted break-all text-sm">{t.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`st ${t.acceptedAt ? "st-active" : "st-pendiente"}`}>{t.acceptedAt ? "Ya tiene cuenta" : "Falta crear cuenta"}</span>
                  <span className="st">{t.role === "owner" ? "Dueña" : "Equipo"}</span>
                  {canManage && t.role === "staff" && t.email !== me ? (
                    <ActionButton
                      action={() => removeInviteAction(t.email)}
                      done="Listo. Ya no puede entrar al panel."
                      confirm={`¿Quitar a ${t.email}? Ya no podrá entrar al panel.`}
                    >
                      Quitar
                    </ActionButton>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

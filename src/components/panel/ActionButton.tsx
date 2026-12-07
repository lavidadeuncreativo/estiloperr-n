"use client";
import { useTransition } from "react";
import type { Result } from "@/app/panel/actions";
import { useToast } from "./Toaster";

/** Botón que corre una acción del servidor y avisa cómo salió. */
export function ActionButton({
  action,
  done,
  confirm,
  className = "btn btn-suave btn-sm",
  children,
}: {
  action: () => Promise<Result>;
  done?: string;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const r = await action();
          toast(r.ok ? (done ?? "Listo.") : r.error);
        });
      }}
    >
      {children}
    </button>
  );
}

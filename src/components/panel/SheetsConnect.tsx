"use client";
import { useState, useTransition } from "react";
import { connectSheetsAction, disconnectSheetsAction } from "@/app/panel/actions";
import type { SheetsStatus } from "@/lib/panel/sheets";
import { fdatetime } from "@/lib/panel/labels";
import { useToast } from "./Toaster";

export function SheetsConnect({ status, canManage }: { status: SheetsStatus; canManage: boolean }) {
  const [script, setScript] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();

  const connect = () => {
    if (status.connected && !window.confirm("Se creará un código nuevo y el Sheet que ya tienes conectado dejará de actualizarse hasta que pegues el código nuevo. ¿Seguimos?")) return;
    start(async () => {
      const r = await connectSheetsAction();
      if (r.ok) {
        setScript(r.script);
        setCopied(false);
      } else toast(r.error);
    });
  };

  const copy = async () => {
    if (!script) return;
    await navigator.clipboard.writeText(script);
    setCopied(true);
    toast("Código copiado.");
  };

  if (!canManage)
    return <p className="aviso">Solo la dueña de la tienda puede conectar Google Sheets.</p>;

  return (
    <div className="grid gap-6">
      <section className="card grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h-m">Tu conexión</h2>
          <span className={`st ${status.connected ? "st-active" : "st-pendiente"}`}>{status.connected ? "Conectado" : "Sin conectar"}</span>
        </div>
        {status.connected ? (
          <p className="muted">
            Creada el {fdatetime(status.createdAt!)}.{" "}
            {status.lastUsedAt ? `Tu Sheet se actualizó por última vez el ${fdatetime(status.lastUsedAt)}.` : "Tu Sheet todavía no se ha conectado."}
          </p>
        ) : (
          <p className="muted">Toma unos 3 minutos y solo se hace una vez. Necesitas tu cuenta de Google.</p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-rosa" onClick={connect} disabled={pending}>
            {pending ? "Creando…" : status.connected ? "Crear código nuevo" : "Conectar mi Google Sheet"}
          </button>
          {status.connected ? (
            <button
              type="button"
              className="btn btn-suave"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("Tu Sheet dejará de actualizarse y ya no podrá cambiar nada en la tienda. ¿Desconectar?")) return;
                start(async () => {
                  const r = await disconnectSheetsAction();
                  toast(r.ok ? "Listo. Tu Sheet ya no está conectado." : r.error);
                  setScript(null);
                });
              }}
            >
              Desconectar
            </button>
          ) : null}
        </div>
      </section>

      {script ? (
        <section className="card grid gap-5" aria-labelledby="pasos-title">
          <div>
            <h2 id="pasos-title" className="h-m">
              Pega este código en tu Sheet
            </h2>
            <p className="muted mt-1">El código trae tu llave y solo se muestra ahora. No lo compartas: quien lo tenga puede cambiar tu stock y tus precios.</p>
          </div>

          <ol className="grid list-decimal gap-3 pl-5">
            <li>
              Abre un{" "}
              <a href="https://sheets.new" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">
                Google Sheet nuevo
              </a>{" "}
              con tu cuenta de Google.
            </li>
            <li>
              En el menú de arriba entra a <strong>Extensiones → Apps Script</strong>.
            </li>
            <li>
              Borra lo que aparece, pega el código y da clic en <strong>Guardar</strong> (el ícono del disquete).
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn btn-tinta" onClick={copy}>
                  {copied ? "Copiado ✓" : "Copiar código"}
                </button>
              </div>
            </li>
            <li>
              Arriba, junto a <strong>Ejecutar</strong>, elige <strong>configurar</strong> y da clic en <strong>Ejecutar</strong>.
            </li>
            <li>
              Google te pide permiso. Da <strong>Revisar permisos</strong>, elige tu cuenta y, si sale “Google no verificó esta app”, entra a{" "}
              <strong>Configuración avanzada → Ir a … (no seguro)</strong> y da <strong>Permitir</strong>. Es normal: la app es tuya y solo habla con tu tienda.
            </li>
            <li>
              Regresa a tu Sheet. En unos segundos aparecen las pestañas <strong>Inventario</strong> y <strong>Pedidos</strong>.
            </li>
          </ol>

          <div className="aviso grid gap-1">
            <p>
              <strong>Qué puedes cambiar desde el Sheet:</strong> en Inventario, las columnas amarillas Precio, Stock y Se ve en tienda (Sí / No / Borrador). El cambio
              llega a tu tienda al salir de la celda.
            </p>
            <p>Lo demás es para consultar. Tu Sheet se actualiza solo cada 5 minutos, o al momento desde el menú Estilo Perrón.</p>
          </div>

          <details>
            <summary className="cursor-pointer font-semibold">Ver el código</summary>
            <pre className="mt-3 max-h-72 overflow-auto rounded-2xl bg-tinta p-4 text-xs text-hueso">{script}</pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}

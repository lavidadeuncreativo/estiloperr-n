"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PopupConfig } from "@/lib/types";

const KEY = "ep-popup";

function shouldShow(p: PopupConfig, now: number) {
  if (!p.enabled || !p.title.trim()) return false;
  if (p.startsAt && now < +new Date(p.startsAt)) return false;
  if (p.endsAt && now > +new Date(p.endsAt)) return false;
  try {
    const seen = JSON.parse(localStorage.getItem(KEY) ?? "null") as { v: string; at: number } | null;
    if (p.frequency === "session") return !sessionStorage.getItem(`${KEY}-${p.version}`);
    if (!seen || seen.v !== p.version) return true;
    if (p.frequency === "once") return false;
    return now - seen.at > 86_400_000;
  } catch {
    return true;
  }
}

function remember(p: PopupConfig) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: p.version, at: Date.now() }));
    sessionStorage.setItem(`${KEY}-${p.version}`, "1");
  } catch {}
}

/** Popup que la dueña arma desde su panel. Respeta fechas, espera y frecuencia, y nunca sale en el pago. */
export function StorePopup({ popup, preview = false }: { popup: PopupConfig; preview?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (preview) return;
    if (path.startsWith("/checkout") || path.startsWith("/pedido")) return;
    if (!shouldShow(popup, Date.now())) return;
    const t = window.setTimeout(() => setReady(true), Math.max(0, popup.delaySeconds) * 1000);
    return () => window.clearTimeout(t);
  }, [popup, path, preview]);

  useEffect(() => {
    if (ready && ref.current && !ref.current.open) {
      ref.current.showModal();
      remember(popup);
    }
  }, [ready, popup]);

  const close = () => ref.current?.close();

  const card = (
    <div className={`popup-card relative grid overflow-hidden rounded-[32px] bg-rosa text-white ${preview ? "" : "sm:grid-cols-[0.9fr_1fr]"}`}>
      {popup.imageUrl ? (
        <div className={`relative aspect-[16/10] ${preview ? "" : "sm:aspect-auto"}`}>
          <Image src={popup.imageUrl} alt="" fill sizes="(min-width: 640px) 300px, 90vw" className="object-cover" />
        </div>
      ) : null}
      <div className={`grid content-center gap-4 p-7 ${preview ? "" : "sm:p-9"} ${popup.imageUrl || preview ? "" : "sm:col-span-2"}`}>
        <h2 className="text-4xl font-extrabold sm:text-5xl">{popup.title}</h2>
        {popup.body ? <p className="text-lg text-white/90">{popup.body}</p> : null}
        {popup.ctaLabel ? (
          preview ? (
            <span className="btn mt-2 w-fit bg-white text-rosa-deep">{popup.ctaLabel}</span>
          ) : (
            <Link href={popup.ctaHref || "/tienda"} onClick={close} className="btn mt-2 w-fit bg-white text-rosa-deep hover:bg-hueso">
              {popup.ctaLabel}
            </Link>
          )
        ) : null}
      </div>
      {preview ? null : (
        <button type="button" onClick={close} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-tinta/80 text-xl text-white backdrop-blur hover:bg-tinta" aria-label="Cerrar aviso">
          ×
        </button>
      )}
    </div>
  );

  if (preview) return card;
  if (!ready) return null;
  return (
    <dialog
      ref={ref}
      aria-label={popup.title}
      className="store-popup m-auto w-[min(92vw,720px)] bg-transparent p-0 backdrop:bg-tinta/50"
      onClick={(e) => e.target === ref.current && close()}
    >
      {card}
    </dialog>
  );
}

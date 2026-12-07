"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cartSubtotal, useCart } from "@/store/cart";
import { money } from "@/lib/format";
import { waCartMessage, waLink } from "@/lib/whatsapp";
import { Paw } from "./Paw";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function CartDrawer({ whatsapp, freeShippingFromCents }: { whatsapp: string; freeShippingFromCents: number }) {
  const { lines, open, setOpen, setQty, remove, dogName } = useCart();
  const panel = useRef<HTMLDivElement>(null);
  const subtotal = cartSubtotal(lines);
  const missing = Math.max(0, freeShippingFromCents - subtotal);
  const progress = Math.min(1, subtotal / freeShippingFromCents);
  const waHref = waLink(whatsapp, waCartMessage(lines, dogName));

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      prev?.focus();
    };
  }, [open, setOpen]);

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-tinta/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => setOpen(false)}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Tu carrito"
        tabIndex={-1}
        inert={!open}
        data-lenis-prevent
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-hueso outline-none transition-transform duration-500 ease-[var(--ease-suave)] ${
          open ? "translate-x-0 shadow-2xl" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 pb-4 pt-6">
          <h2 className="text-4xl font-extrabold">Tu carrito</h2>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 font-semibold hover:bg-tinta/8">
            Cerrar
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="grid flex-1 place-content-center gap-5 px-10 text-center">
            <Paw className="mx-auto h-14 w-14 text-salvia" />
            <p className="text-lg">Aquí van a caer los outfits de tu perro. Todavía no hay ninguno.</p>
            <Link href="/tienda" onClick={() => setOpen(false)} className="btn btn-tinta mx-auto">
              Ver la tienda
            </Link>
          </div>
        ) : (
          <>
            <div className="mx-6 rounded-2xl bg-white/70 p-4">
              <p className="text-sm font-semibold" aria-live="polite">
                {missing > 0 ? `Te faltan ${money(missing)} para el envío gratis.` : "Tu envío va gratis."}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-tinta/10">
                <div className="h-full rounded-full bg-rosa transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
              </div>
            </div>
            <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {lines.map((l) => (
                <li key={l.variantId} className="grid grid-cols-[84px_1fr] gap-4">
                  <Link href={`/producto/${l.slug}`} onClick={() => setOpen(false)} className="relative aspect-square overflow-hidden rounded-2xl bg-arena">
                    <Image src={l.image} alt="" fill sizes="84px" className="object-cover" />
                  </Link>
                  <div className="grid content-between">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-semibold leading-tight">{l.name}</p>
                        <p className="text-sm text-tinta-soft">
                          {l.color}, talla {l.size}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">{money(l.unitCents * l.qty)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full shadow-[inset_0_0_0_1.5px_rgb(28_35_64/0.2)]">
                        <button type="button" className="h-9 w-9 rounded-full text-lg hover:bg-tinta/8" onClick={() => setQty(l.variantId, l.qty - 1)} aria-label={`Quitar uno de ${l.name}`}>
                          −
                        </button>
                        <span className="w-6 text-center tabular-nums" aria-label="Cantidad">{l.qty}</span>
                        <button type="button" className="h-9 w-9 rounded-full text-lg hover:bg-tinta/8" onClick={() => setQty(l.variantId, l.qty + 1)} aria-label={`Agregar otro ${l.name}`}>
                          +
                        </button>
                      </div>
                      <button type="button" className="text-sm text-tinta-soft underline underline-offset-4 hover:text-rosa-deep" onClick={() => remove(l.variantId)}>
                        Quitar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-tinta/10 px-6 pb-6 pt-4">
              <div className="mb-4 flex items-baseline justify-between">
                <span>Subtotal</span>
                <span className="text-2xl font-bold tabular-nums">{money(subtotal)}</span>
              </div>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-rosa w-full text-lg">
                Ir a pagar
              </Link>
              <a href={waHref} target="_blank" rel="noopener" className="btn btn-linea mt-2 w-full">
                <WhatsAppIcon className="h-5 w-5" />
                Prefiero pedir por WhatsApp
              </a>
              <p className="mt-3 text-center text-sm text-tinta-soft">Pagas seguro con Mercado Pago: tarjeta, OXXO o meses sin intereses. Por WhatsApp te mandamos tu pedido ya escrito.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

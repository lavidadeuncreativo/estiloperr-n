"use client";
import { useRef, useState, useTransition } from "react";
import { cancelOrderAction, deliveredAction, markPaidAction, shipOrderAction } from "@/app/panel/actions";
import { waLink } from "@/lib/whatsapp";
import type { Order } from "@/lib/types";
import { useGuide } from "./Guide";
import { useToast } from "./Toaster";

const CARRIERS = ["Estafeta", "DHL", "FedEx", "Paquetexpress", "99minutos", "Entrega en persona"];

export function OrderActions({ order: o }: { order: Order }) {
  const toast = useToast();
  const guide = useGuide();
  const dlg = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [tracking, setTracking] = useState("");
  const phone = `52${o.customer.phone.replace(/\D/g, "").slice(-10)}`;
  const first = o.customer.name.split(" ")[0];
  const msg = o.shipment
    ? `¡Hola ${first}! 🐾 Tu pedido #${o.number} de Estilo Perrón ya va en camino con ${o.shipment.carrier}.${o.shipment.tracking ? ` Tu guía es ${o.shipment.tracking}.` : ""}`
    : `¡Hola ${first}! 🐾 Te escribimos de Estilo Perrón sobre tu pedido #${o.number}.`;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      toast(r.ok ? ok : (r.error ?? "No se pudo."));
      if (r.ok) after?.();
    });

  const fulfillment = o.fulfillment ?? "unfulfilled";
  return (
    <div className="flex flex-wrap gap-2">
      <a className="btn btn-suave btn-sm" href={waLink(phone, msg)} target="_blank" rel="noopener">
        Escribirle por WhatsApp
      </a>
      {o.status === "pending" ? (
        <button type="button" className="btn btn-suave btn-sm" disabled={pending} onClick={() => window.confirm("¿Confirmas que ya te pagó? Se descuentan las piezas del inventario.") && run(() => markPaidAction(o.id), "Marcado como pagado.")}>
          Marcar como pagado
        </button>
      ) : null}
      {o.status === "paid" && fulfillment === "unfulfilled" ? (
        <button type="button" className="btn btn-rosa" onClick={() => dlg.current?.showModal()}>
          Registrar envío
        </button>
      ) : null}
      {fulfillment === "shipped" ? (
        <button type="button" className="btn btn-tinta btn-sm" disabled={pending} onClick={() => run(() => deliveredAction(o.id), "Marcado como entregado.")}>
          Marcar entregado
        </button>
      ) : null}
      {o.status === "pending" || (o.status === "paid" && fulfillment === "unfulfilled") ? (
        <button
          type="button"
          className="btn btn-suave btn-sm"
          disabled={pending}
          onClick={() => window.confirm(o.status === "paid" ? "Este pedido ya está pagado. Si lo cancelas, recuerda devolver el dinero desde Mercado Pago. ¿Cancelar?" : "¿Cancelar este pedido?") && run(() => cancelOrderAction(o.id), "Pedido cancelado.")}
        >
          Cancelar pedido
        </button>
      ) : null}

      <dialog ref={dlg} className="pdlg" aria-labelledby="ship-t">
        <form
          className="in"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => shipOrderAction({ orderId: o.id, carrier, tracking }), "Envío registrado.", () => {
              dlg.current?.close();
              guide("envio");
            });
          }}
        >
          <h2 id="ship-t" className="h-m">
            Envío del pedido #{o.number}
          </h2>
          <p className="small muted">
            Para {o.customer.name}, {o.shipping.city} {o.shipping.zip}
          </p>
          <div className="field">
            <label htmlFor="s-car">Paquetería</label>
            <select id="s-car" value={carrier} onChange={(e) => setCarrier(e.target.value)}>
              {CARRIERS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="s-trk">Número de guía</label>
            <input id="s-trk" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Lo encuentras en la etiqueta" maxLength={60} />
          </div>
          <p className="small muted">Después de guardar, avísale por WhatsApp con el botón de arriba: el mensaje ya trae la guía.</p>
          <div className="acts">
            <button type="button" className="btn btn-suave" onClick={() => dlg.current?.close()}>
              Cancelar
            </button>
            <button className="btn btn-rosa" disabled={pending}>
              Guardar envío
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money } from "@/lib/format";
import { fdate, stageOf, STAGE_CLASS, STAGE_LABEL, type OrderStage } from "@/lib/panel/labels";
import type { Order } from "@/lib/types";

const TABS: [OrderStage | "", string][] = [
  ["", "Todos"],
  ["porEnviar", "Por enviar"],
  ["pendiente", "Sin pagar"],
  ["enviado", "En camino"],
  ["entregado", "Entregados"],
  ["cancelado", "Cancelados"],
];

export function OrdersTable({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [f, setF] = useState<OrderStage | "">("");
  const [q, setQ] = useState("");
  const list = orders.filter(
    (o) => (!f || stageOf(o) === f) && (!q || `${o.number} ${o.customer.name} ${o.customer.email} ${o.shipping.city}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <>
      <div className="toolbar">
        <input className="inp" type="search" placeholder="Buscar por cliente o folio" aria-label="Buscar pedidos" value={q} onChange={(e) => setQ(e.target.value)} />
        {TABS.map(([k, l]) => (
          <button key={k} type="button" className="tag" aria-pressed={f === k} onClick={() => setF(k)}>
            {l} <span className="muted num">{k ? orders.filter((o) => stageOf(o) === k).length : orders.length}</span>
          </button>
        ))}
      </div>
      <div className="card scroll" style={{ padding: ".4rem 1rem" }}>
        {list.length ? (
          <table className="tb">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Destino</th>
                <th>Estado</th>
                <th className="r">Total</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => {
                const st = stageOf(o);
                return (
                  <tr key={o.id} className="click" onClick={() => router.push(`/panel/pedidos/${o.id}`)}>
                    <td>
                      <a href={`/panel/pedidos/${o.id}`} className="num font-bold" onClick={(e) => e.preventDefault()}>
                        #{o.number}
                      </a>
                      {o.demo ? <span className="small muted"> ejemplo</span> : null}
                    </td>
                    <td className="num">{fdate(o.createdAt)}</td>
                    <td>{o.customer.name}</td>
                    <td className="small">
                      {o.shipping.city}, {o.shipping.state}
                    </td>
                    <td>
                      <span className={`st ${STAGE_CLASS[st]}`}>{STAGE_LABEL[st]}</span>
                    </td>
                    <td className="r num">{money(o.totalCents)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center">
            <p className="h-m">{orders.length ? "No hay pedidos aquí." : "Todavía no hay pedidos."}</p>
            <p className="muted mt-2">{orders.length ? "Revisa otra pestaña." : "Cuando alguien compre en tu tienda, aparece aquí."}</p>
          </div>
        )}
      </div>
    </>
  );
}

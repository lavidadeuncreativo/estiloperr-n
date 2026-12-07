import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { money } from "@/lib/format";
import { fdatetime, stageOf, STAGE_CLASS, STAGE_LABEL } from "@/lib/panel/labels";
import { listAllProducts, listOrders } from "@/lib/panel/repo";
import { PanelLoading } from "@/components/panel/Loading";
import { OrderActions } from "@/components/panel/OrderActions";

export const metadata = { title: "Pedido" };

export default function PedidoPage({ params }: PageProps<"/panel/pedidos/[id]">) {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Pedido params={params} />
    </Suspense>
  );
}

async function Pedido({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const [orders, products] = await Promise.all([listOrders(), listAllProducts()]);
  const o = orders.find((x) => x.id === id);
  if (!o)
    return (
      <>
        <h1 className="text-5xl font-extrabold">Ese pedido no existe</h1>
        <Link className="btn btn-tinta mt-4" href="/panel/pedidos">
          Volver a pedidos
        </Link>
      </>
    );
  const st = stageOf(o);
  const imgFor = (name: string, color: string) => {
    const p = products.find((x) => x.name === name);
    return (p?.images.find((i) => i.color === color) ?? p?.images[0])?.url;
  };

  return (
    <>
      <div className="ptop">
        <div>
          <Link className="small muted" href="/panel/pedidos">
            ← Pedidos
          </Link>
          <h1 className="mt-1">Pedido #{o.number}</h1>
          <p className="muted mt-1">
            {fdatetime(o.createdAt)} <span className={`st ml-1 ${STAGE_CLASS[st]}`}>{STAGE_LABEL[st]}</span>
            {o.demo ? <span className="small"> (ejemplo)</span> : null}
          </p>
        </div>
        <OrderActions order={o} />
      </div>

      <div className="cols2" style={{ marginTop: 0 }}>
        <section className="card">
          <h2 className="h-m">Prendas</h2>
          <table className="tb mt-3">
            <tbody>
              {o.items.map((i, k) => {
                const img = imgFor(i.productName, i.color);
                return (
                  <tr key={k}>
                    <td style={{ width: 64 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {img ? <img className="thumb" src={img} alt="" /> : null}
                    </td>
                    <td>
                      <b>{i.productName}</b>
                      <br />
                      <span className="small muted">
                        {i.color}, talla {i.size}
                      </span>
                    </td>
                    <td className="r num">
                      {i.qty} × {money(i.unitCents)}
                    </td>
                    <td className="r num">
                      <b>{money(i.qty * i.unitCents)}</b>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td />
                <td>Envío</td>
                <td />
                <td className="r num">{o.shippingCents ? money(o.shippingCents) : "Gratis"}</td>
              </tr>
              <tr>
                <td />
                <td>
                  <b>Total</b>
                </td>
                <td />
                <td className="r num text-xl">
                  <b>{money(o.totalCents)}</b>
                </td>
              </tr>
            </tbody>
          </table>
          <h2 className="h-m mt-8">Pago</h2>
          <p className="mt-2">
            {o.status === "paid"
              ? `Pagado${o.paidAt ? ` el ${fdatetime(o.paidAt)}` : ""}${o.mpPaymentId ? `. Referencia ${o.mpPaymentId}` : ""}.`
              : o.status === "cancelled"
                ? "Pedido cancelado, sin pago."
                : o.status === "failed"
                  ? "Mercado Pago rechazó el pago."
                  : "Esperando el pago en Mercado Pago. Si te pagó por otro medio, márcalo como pagado."}
          </p>
        </section>
        <section className="card">
          <h2 className="h-m">Cliente y envío</h2>
          <address className="mt-3 not-italic leading-relaxed">
            <b>{o.customer.name}</b>
            <br />
            {o.shipping.street}, {o.shipping.colonia}
            <br />
            {o.shipping.zip} {o.shipping.city}, {o.shipping.state}
          </address>
          {o.shipping.notes ? <p className="aviso mt-3">{o.shipping.notes}</p> : null}
          <p className="mt-3">
            {o.customer.email}
            <br />
            <span className="num">{o.customer.phone}</span>
          </p>
          <h2 className="h-m mt-8">Envío</h2>
          {o.shipment ? (
            <p className="mt-2">
              <b>{o.shipment.carrier}</b>
              <br />
              Guía <b className="num">{o.shipment.tracking || "sin número"}</b>
              <br />
              <span className="small muted">
                Enviado {fdatetime(o.shipment.shippedAt)}
                {o.shipment.deliveredAt ? `, entregado ${fdatetime(o.shipment.deliveredAt)}` : ""}
              </span>
            </p>
          ) : (
            <p className="muted mt-2">{o.status === "paid" ? "Listo para enviar." : "Se envía cuando el pedido esté pagado."}</p>
          )}
        </section>
      </div>
    </>
  );
}

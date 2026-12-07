import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { revalidateTag } from "next/cache";
import { ClearCart } from "@/components/ClearCart";
import { Paw } from "@/components/Paw";
import { money } from "@/lib/format";
import { getPayment, hasMercadoPago } from "@/lib/mercadopago";
import { getOrder, markPaid } from "@/lib/orders";
import { simulatePayment } from "./actions";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ demo?: string; payment_id?: string; collection_id?: string }> };

export default function PedidoPage(props: Props) {
  return (
    <div className="px-5 pb-28 pt-28 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[900px]">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[32px] bg-arena/50" />}>
          <Pedido {...props} />
        </Suspense>
      </div>
    </div>
  );
}

async function Pedido({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  let order = await getOrder(id);
  if (!order) notFound();

  // Al regresar de Mercado Pago confirmamos el pago directo con su API (por si el webhook todavía no llega).
  const paymentId = sp.payment_id ?? sp.collection_id;
  if (order.status !== "paid" && paymentId && hasMercadoPago() && /^\d+$/.test(paymentId)) {
    try {
      const payment = await getPayment(paymentId);
      if (payment.external_reference === order.id && payment.status === "approved") {
        if (await markPaid(order.id, String(payment.id), payment.status)) revalidateTag("products", "max");
        order = (await getOrder(id))!;
      }
    } catch (e) {
      console.error("[pedido] no se pudo confirmar el pago", e);
    }
  }

  const paid = order.status === "paid";
  const firstName = order.customer.name.split(" ")[0];

  return (
    <>
      {paid ? <ClearCart /> : null}
      <div className={`rounded-[40px] p-8 md:p-12 ${paid ? "bg-salvia" : "bg-arena"}`}>
        <Paw className={`h-14 w-14 ${paid ? "text-rosa" : "text-tinta/30"}`} />
        <h1 className="mt-6 text-5xl font-extrabold md:text-7xl">
          {paid ? `¡Listo, ${firstName}! Ya es suyo.` : order.status === "failed" ? "El pago no pasó" : "Tu pedido está apartado"}
        </h1>
        <p className="mt-4 max-w-[52ch] text-lg">
          {paid
            ? `Te mandamos la confirmación a ${order.customer.email}. Lo empacamos en 24 a 48 horas hábiles y te avisamos con la guía de envío.`
            : order.status === "failed"
              ? "Mercado Pago rechazó el pago. Puedes intentar con otra tarjeta o pagar en OXXO; tu carrito sigue guardado."
              : "Cuando Mercado Pago confirme tu pago, esta página se actualiza. Si pagaste en OXXO, puede tardar unas horas."}
        </p>

        {!paid && !hasMercadoPago() && sp.demo ? (
          <form action={simulatePayment.bind(null, order.id)} className="mt-8 rounded-3xl bg-hueso/70 p-5">
            <p className="text-sm">
              Modo demo: Mercado Pago todavía no está conectado. Este botón simula un pago aprobado para probar el flujo completo.
            </p>
            <button className="btn btn-tinta mt-4">Simular pago aprobado</button>
          </form>
        ) : null}
        {order.status === "failed" ? (
          <Link href="/checkout" className="btn btn-rosa mt-8">
            Intentar de nuevo
          </Link>
        ) : null}
      </div>

      <section className="mt-10 grid gap-8 md:grid-cols-2" aria-label="Detalle del pedido">
        <div>
          <h2 className="text-3xl font-bold">Lo que pediste</h2>
          <ul className="mt-4 grid gap-2">
            {order.items.map((i) => (
              <li key={i.variantId} className="flex justify-between gap-4">
                <span>
                  {i.qty} × {i.productName}, {i.color}, {i.size}
                </span>
                <span className="tabular-nums">{money(i.unitCents * i.qty)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-tinta/10 pt-2">
              <span>Envío</span>
              <span className="tabular-nums">{order.shippingCents ? money(order.shippingCents) : "Gratis"}</span>
            </li>
            <li className="flex justify-between text-xl font-bold">
              <span>Total</span>
              <span className="tabular-nums">{money(order.totalCents)}</span>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-3xl font-bold">Va para</h2>
          <address className="mt-4 not-italic">
            {order.customer.name}
            <br />
            {order.shipping.street}, {order.shipping.colonia}
            <br />
            {order.shipping.zip} {order.shipping.city}, {order.shipping.state}
          </address>
          <p className="mt-4 text-sm text-tinta-soft">Número de pedido: {order.id.slice(0, 8).toUpperCase()}</p>
        </div>
      </section>
    </>
  );
}

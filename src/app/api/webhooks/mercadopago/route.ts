import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getPayment, hasMercadoPago, verifySignature } from "@/lib/mercadopago";
import { markPaid, setStatus } from "@/lib/orders";

/**
 * Mercado Pago avisa aquí cuando cambia un pago. No confiamos en el cuerpo del aviso:
 * consultamos el pago directo a la API y con eso actualizamos el pedido.
 */
export async function POST(req: Request) {
  if (!hasMercadoPago()) return NextResponse.json({ ok: false }, { status: 404 });

  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; data?: { id?: string } };
  const type = body.type ?? url.searchParams.get("type");
  const dataId = body.data?.id ?? url.searchParams.get("data.id");

  if (type !== "payment" || !dataId) return NextResponse.json({ ok: true });
  if (!verifySignature(req.headers, String(dataId))) return NextResponse.json({ ok: false }, { status: 401 });

  const payment = await getPayment(String(dataId));
  const orderId = payment.external_reference;
  if (!orderId) return NextResponse.json({ ok: true });

  if (payment.status === "approved") {
    const first = await markPaid(orderId, String(payment.id), payment.status);
    if (first) revalidateTag("products", "max");
  } else if (payment.status === "rejected" || payment.status === "cancelled") {
    await setStatus(orderId, payment.status === "rejected" ? "failed" : "cancelled", String(payment.id), payment.status);
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { checkoutSchema, CheckoutError, createOrder, setPreference } from "@/lib/orders";
import { createCheckout, hasMercadoPago } from "@/lib/mercadopago";

export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[issue.path.join(".")] ??= issue.message;
    return NextResponse.json({ error: "Revisa los datos marcados.", fields }, { status: 400 });
  }

  try {
    const order = await createOrder(parsed.data);

    if (!hasMercadoPago()) {
      // Sin llaves de Mercado Pago: modo demo para probar el flujo completo.
      return NextResponse.json({ orderId: order.id, url: `/pedido/${order.id}?demo=1` });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
    const { preferenceId, url } = await createCheckout(order, siteUrl);
    await setPreference(order.id, preferenceId);
    return NextResponse.json({ orderId: order.id, url });
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error("[checkout]", e);
    return NextResponse.json(
      { error: "No pudimos conectar con Mercado Pago. Tu carrito sigue aquí; intenta de nuevo en un momento." },
      { status: 502 },
    );
  }
}

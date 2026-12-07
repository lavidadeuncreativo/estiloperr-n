import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import type { Order } from "./types";

export function hasMercadoPago() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

function client() {
  return new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN!, options: { timeout: 8000 } });
}

/** Crea el checkout de Mercado Pago para un pedido y devuelve la URL a la que mandamos al cliente. */
export async function createCheckout(order: Order, siteUrl: string) {
  const isPublic = siteUrl.startsWith("https://");
  const pref = await new Preference(client()).create({
    body: {
      external_reference: order.id,
      items: [
        ...order.items.map((i) => ({
          id: i.variantId,
          title: `${i.productName} · ${i.color} · ${i.size}`,
          quantity: i.qty,
          unit_price: i.unitCents / 100,
          currency_id: "MXN",
        })),
        ...(order.shippingCents > 0
          ? [{ id: "envio", title: "Envío", quantity: 1, unit_price: order.shippingCents / 100, currency_id: "MXN" }]
          : []),
      ],
      payer: { name: order.customer.name, email: order.customer.email },
      back_urls: {
        success: `${siteUrl}/pedido/${order.id}`,
        pending: `${siteUrl}/pedido/${order.id}`,
        failure: `${siteUrl}/pedido/${order.id}`,
      },
      // Mercado Pago solo regresa solo al cliente y avisa por webhook si la URL es pública (https).
      ...(isPublic ? { auto_return: "approved", notification_url: `${siteUrl}/api/webhooks/mercadopago` } : {}),
      statement_descriptor: "ESTILO PERRON",
    },
    requestOptions: { idempotencyKey: order.id },
  });
  if (!pref.init_point || !pref.id) throw new Error("Mercado Pago no devolvió la liga de pago.");
  return { preferenceId: pref.id, url: pref.init_point };
}

export async function getPayment(id: string) {
  return new Payment(client()).get({ id });
}

/**
 * Verifica que el aviso venga de Mercado Pago (encabezado x-signature).
 * Plantilla oficial: "id:{data.id};request-id:{x-request-id};ts:{ts};"
 */
export function verifySignature(headers: Headers, dataId: string) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const sig = headers.get("x-signature") ?? "";
  const requestId = headers.get("x-request-id") ?? "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

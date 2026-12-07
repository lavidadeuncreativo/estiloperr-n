import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { readDB, updateDB } from "./db/local";
import { shippingFor } from "./format";
import { getSettings } from "./settings";
import { hasSupabase, supabaseAdmin } from "./supabase/admin";
import type { Order, OrderStatus, Size } from "./types";

export const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(3, "Escribe tu nombre completo."),
    email: z.string().trim().email("Revisa tu correo, parece que le falta algo."),
    phone: z
      .string()
      .trim()
      .transform((s) => s.replace(/\D/g, ""))
      .pipe(z.string().length(10, "El teléfono debe tener 10 dígitos.")),
  }),
  shipping: z.object({
    street: z.string().trim().min(3, "Escribe calle y número."),
    colonia: z.string().trim().min(2, "Escribe la colonia."),
    city: z.string().trim().min(2, "Escribe la ciudad o alcaldía."),
    state: z.string().trim().min(2, "Elige el estado."),
    zip: z.string().trim().regex(/^\d{5}$/, "El código postal tiene 5 dígitos."),
    notes: z.string().trim().max(240).optional(),
  }),
  lines: z
    .array(z.object({ variantId: z.string().min(1), qty: z.number().int().min(1).max(10) }))
    .min(1, "Tu carrito está vacío."),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

type FreshVariant = { id: string; productName: string; color: string; size: Size; stock: number; unitCents: number };

/** Lee precio e inventario sin caché: lo que diga el carrito del navegador no cuenta, cuenta la base de datos. */
async function freshVariants(ids: string[]): Promise<Map<string, FreshVariant>> {
  const out = new Map<string, FreshVariant>();
  if (!hasSupabase()) {
    for (const p of (await readDB()).products) {
      if (p.status !== "active") continue;
      for (const v of p.variants) {
        if (ids.includes(v.id))
          out.set(v.id, { id: v.id, productName: p.name, color: v.color, size: v.size, stock: v.stock, unitCents: v.priceCents ?? p.priceCents });
      }
    }
    return out;
  }
  const { data, error } = await supabaseAdmin()
    .from("product_variants")
    .select("id, color, size, stock, price_cents, products!inner(name, price_cents, status)")
    .in("id", ids);
  if (error) throw new Error(error.message);
  for (const v of data as unknown as Array<{
    id: string;
    color: string;
    size: Size;
    stock: number;
    price_cents: number | null;
    products: { name: string; price_cents: number; status: string };
  }>) {
    if (v.products.status !== "active") continue;
    out.set(v.id, {
      id: v.id,
      productName: v.products.name,
      color: v.color,
      size: v.size,
      stock: v.stock,
      unitCents: v.price_cents ?? v.products.price_cents,
    });
  }
  return out;
}

export class CheckoutError extends Error {}

export async function createOrder(input: CheckoutInput): Promise<Order> {
  const variants = await freshVariants(input.lines.map((l) => l.variantId));
  const items = input.lines.map((l) => {
    const v = variants.get(l.variantId);
    if (!v) throw new CheckoutError("Uno de los productos ya no está disponible. Quítalo del carrito para continuar.");
    if (v.stock < l.qty)
      throw new CheckoutError(
        v.stock === 0
          ? `${v.productName} ${v.color} talla ${v.size} se acaba de agotar.`
          : `De ${v.productName} ${v.color} talla ${v.size} solo quedan ${v.stock}.`,
      );
    return { variantId: v.id, productName: v.productName, color: v.color, size: v.size, qty: l.qty, unitCents: v.unitCents };
  });
  const subtotalCents = items.reduce((n, i) => n + i.unitCents * i.qty, 0);
  const shippingCents = shippingFor(subtotalCents, await getSettings());
  const order: Order = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: "pending",
    customer: input.customer,
    shipping: input.shipping,
    items,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };

  if (!hasSupabase()) {
    await writeLocal(order);
    return order;
  }

  const db = supabaseAdmin();
  const { error } = await db.from("orders").insert({
    id: order.id,
    customer_name: order.customer.name,
    customer_email: order.customer.email,
    customer_phone: order.customer.phone,
    shipping: order.shipping,
    subtotal_cents: subtotalCents,
    shipping_cents: shippingCents,
    total_cents: order.totalCents,
  });
  if (error) throw new Error(error.message);
  const { error: itemsErr } = await db.from("order_items").insert(
    items.map((i) => ({
      order_id: order.id,
      variant_id: i.variantId,
      product_name: i.productName,
      color: i.color,
      size: i.size,
      qty: i.qty,
      unit_cents: i.unitCents,
    })),
  );
  if (itemsErr) throw new Error(itemsErr.message);
  return order;
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id) && !(!hasSupabase() && /^demo-\d+$/.test(id))) return null;
  if (!hasSupabase()) return (await readLocal()).find((o) => o.id === id) ?? null;

  const { data, error } = await supabaseAdmin().from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: data.id,
    createdAt: data.created_at,
    status: data.status,
    customer: { name: data.customer_name, email: data.customer_email, phone: data.customer_phone },
    shipping: data.shipping,
    items: data.order_items.map((i: Record<string, unknown>) => ({
      variantId: i.variant_id,
      productName: i.product_name,
      color: i.color,
      size: i.size,
      qty: i.qty,
      unitCents: i.unit_cents,
    })),
    subtotalCents: data.subtotal_cents,
    shippingCents: data.shipping_cents,
    totalCents: data.total_cents,
    mpPreferenceId: data.mp_preference_id ?? undefined,
    mpPaymentId: data.mp_payment_id ?? undefined,
  };
}

export async function setPreference(orderId: string, preferenceId: string) {
  if (!hasSupabase()) return patchLocal(orderId, { mpPreferenceId: preferenceId });
  await supabaseAdmin().from("orders").update({ mp_preference_id: preferenceId }).eq("id", orderId);
}

/** Devuelve true solo la primera vez que el pedido pasa a pagado (el inventario se descuenta una vez). */
export async function markPaid(orderId: string, paymentId: string, mpStatus: string): Promise<boolean> {
  if (!hasSupabase()) {
    return updateDB((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order || order.status === "paid") return false;
      Object.assign(order, { status: "paid", mpPaymentId: paymentId, paidAt: new Date().toISOString() });
      for (const item of order.items)
        for (const p of db.products)
          for (const v of p.variants) if (v.id === item.variantId) v.stock = Math.max(0, v.stock - item.qty);
      return true;
    });
  }
  const { data, error } = await supabaseAdmin().rpc("mark_order_paid", {
    p_order_id: orderId,
    p_payment_id: paymentId,
    p_mp_status: mpStatus,
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function setStatus(orderId: string, status: OrderStatus, paymentId?: string, mpStatus?: string) {
  if (!hasSupabase()) return patchLocal(orderId, { status, mpPaymentId: paymentId });
  await supabaseAdmin()
    .from("orders")
    .update({ status, mp_payment_id: paymentId, mp_status: mpStatus })
    .eq("id", orderId)
    .neq("status", "paid");
}

// Modo local (sin Supabase): todo vive en .data/db.json, solo para probar en tu computadora.
async function readLocal(): Promise<Order[]> {
  return (await readDB()).orders;
}
async function writeLocal(order: Order) {
  await updateDB((db) => {
    order.number = Math.max(1000, ...db.orders.map((o) => o.number ?? 0)) + 1;
    order.fulfillment = "unfulfilled";
    db.orders.push(order);
  });
}
async function patchLocal(id: string, patch: Partial<Order>) {
  await updateDB((db) => {
    db.orders = db.orders.map((o) => (o.id === id ? { ...o, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) } : o));
  });
}

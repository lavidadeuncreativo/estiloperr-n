import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { hasSupabase, supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Conexión con Google Sheets (en los dos sentidos).
 * GET  → inventario y pedidos para llenar el Sheet.
 * POST → cambios hechos en el Sheet: precio, stock y si el producto se ve en la tienda.
 * Solo responde con la llave SHEETS_TOKEN; sin ella, 404.
 */

function authorized(req: Request) {
  const token = process.env.SHEETS_TOKEN ?? "";
  if (token.length < 32) return false;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(token).digest();
  return timingSafeEqual(a, b);
}

const deny = () => NextResponse.json({ error: "No encontrado" }, { status: 404 });

const VIS: Record<string, string> = { active: "Sí", paused: "No", draft: "Borrador" };

export async function GET(req: Request) {
  if (!hasSupabase() || !authorized(req)) return deny();
  const db = supabaseAdmin();

  const [{ data: variants, error: e1 }, { data: orders, error: e2 }] = await Promise.all([
    db
      .from("product_variants")
      .select("id, sku, color, size, stock, price_cents, position, products!inner(id, name, status, price_cents, position)")
      .order("position"),
    db
      .from("orders")
      .select("number, status, fulfillment, customer_name, customer_phone, shipping, total_cents, carrier, tracking, is_demo, created_at, order_items(product_name, color, size, qty)")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  if (e1 || e2) return NextResponse.json({ error: "No se pudo leer la tienda" }, { status: 500 });

  type P = { id: string; name: string; status: string; price_cents: number; position: number };
  const inventory = (variants ?? [])
    .map((v) => ({ ...v, p: v.products as unknown as P }))
    .sort((x, y) => x.p.position - y.p.position || x.position - y.position)
    .map((v) => ({
      variantId: v.id,
      productId: v.p.id,
      product: v.p.name,
      color: v.color,
      size: v.size,
      sku: v.sku,
      price: (v.price_cents ?? v.p.price_cents) / 100,
      stock: v.stock,
      visible: VIS[v.p.status] ?? v.p.status,
    }));

  const orderRows = (orders ?? [])
    .filter((o) => !o.is_demo)
    .map((o) => {
      const ship = (o.shipping ?? {}) as { city?: string; state?: string };
      const status =
        o.status !== "paid" ? { pending: "Por pagar", failed: "Pago rechazado", cancelled: "Cancelado" }[o.status as string] ?? o.status
        : o.fulfillment === "delivered" ? "Entregado"
        : o.fulfillment === "shipped" ? "En camino"
        : "Por enviar";
      return {
        number: o.number,
        date: o.created_at,
        status,
        customer: o.customer_name,
        phone: o.customer_phone,
        place: [ship.city, ship.state].filter(Boolean).join(", "),
        items: (o.order_items ?? []).map((i) => `${i.qty} × ${i.product_name} ${i.color} ${i.size}`).join("; "),
        total: o.total_cents / 100,
        carrier: o.carrier ?? "",
        tracking: o.tracking ?? "",
      };
    });

  return NextResponse.json({ updatedAt: new Date().toISOString(), inventory, orders: orderRows });
}

const change = z.object({
  variantId: z.string().uuid(),
  price: z.number().min(0).max(100000).optional(),
  stock: z.number().int().min(0).max(100000).optional(),
  visible: z.enum(["Sí", "Si", "No", "Borrador"]).optional(),
});
const body = z.object({ changes: z.array(change).min(1).max(500) });

export async function POST(req: Request) {
  if (!hasSupabase() || !authorized(req)) return deny();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos no válidos" }, { status: 400 });

  const db = supabaseAdmin();
  const results: { variantId: string; ok: boolean; error?: string }[] = [];
  for (const c of parsed.data.changes) {
    const { data: v } = await db.from("product_variants").select("id, product_id, products!inner(price_cents)").eq("id", c.variantId).maybeSingle();
    if (!v) {
      results.push({ variantId: c.variantId, ok: false, error: "Esa fila ya no existe en la tienda" });
      continue;
    }
    const base = (v.products as unknown as { price_cents: number }).price_cents;
    const patch: Record<string, number | null> = {};
    if (c.stock !== undefined) patch.stock = c.stock;
    if (c.price !== undefined) {
      const cents = Math.round(c.price * 100);
      patch.price_cents = cents === base ? null : cents;
    }
    if (Object.keys(patch).length) {
      const { error } = await db.from("product_variants").update(patch).eq("id", c.variantId);
      if (error) {
        results.push({ variantId: c.variantId, ok: false, error: "No se pudo guardar" });
        continue;
      }
    }
    if (c.visible) {
      const status = c.visible === "No" ? "paused" : c.visible === "Borrador" ? "draft" : "active";
      const { error } = await db.from("products").update({ status }).eq("id", v.product_id);
      if (error) {
        results.push({ variantId: c.variantId, ok: false, error: "No se pudo cambiar si se ve" });
        continue;
      }
    }
    results.push({ variantId: c.variantId, ok: true });
  }
  revalidateTag("products", { expire: 0 });
  return NextResponse.json({ results });
}

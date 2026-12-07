import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { SEED_PRODUCTS } from "../catalog";
import { PRODUCT_SELECT, fromRow, type Row } from "../data";
import { freshDemoOrders, readDB, updateDB } from "../db/local";
import { mergeSettings } from "../settings-defaults";
import { hasSupabase } from "../supabase/admin";
import { supabaseUser } from "../supabase/server";
import type { Order, Product, ProductStatus, Size, StoreSettings } from "../types";
import type { ProductInput } from "./schema";

/**
 * Lo que el panel lee y escribe. Quien llama ya revisó que la persona sea del equipo;
 * en Supabase, además, cada consulta usa su sesión y la base aplica los permisos (RLS).
 */

export function slugify(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "producto"
  );
}

function uniqueSlug(base: string, taken: Set<string>) {
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

// ---------- productos ----------

export async function listAllProducts(): Promise<Product[]> {
  if (!hasSupabase()) return (await readDB()).products.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const db = await supabaseUser();
  const { data, error } = await db.from("products").select(PRODUCT_SELECT).order("position");
  if (error) throw new Error(error.message);
  return (data as Row[]).map(fromRow);
}

export async function getProductById(id: string): Promise<Product | null> {
  return (await listAllProducts()).find((p) => p.id === id) ?? null;
}

function buildVariants(input: ProductInput, slug: string, old: Product | null) {
  const out: { id?: string; color: string; colorHex: string; size: Size; sku: string; stock: number; position: number }[] = [];
  let i = 0;
  input.colors.forEach((c, ci) => {
    for (const s of input.sizes as Size[]) {
      const prev = old?.variants.find((v) => v.color === c.name && v.size === s);
      out.push({
        id: prev?.id,
        color: c.name,
        colorHex: c.hex,
        size: s,
        sku: prev?.sku ?? `EP-${slug.toUpperCase().slice(0, 18)}-${ci + 1}-${s}-${randomUUID().slice(0, 4).toUpperCase()}`,
        stock: input.stock[`${c.name}|${s}`] ?? 0,
        position: i++,
      });
    }
  });
  return out;
}

export async function saveProduct(input: ProductInput): Promise<{ id: string; slug: string }> {
  const all = await listAllProducts();
  const old = input.id ? (all.find((p) => p.id === input.id) ?? null) : null;
  if (input.id && !old) throw new Error("Ese producto ya no existe.");
  const slug = old?.slug ?? uniqueSlug(slugify(input.name), new Set(all.map((p) => p.slug)));
  const variants = buildVariants(input, slug, old);
  const position = old?.position ?? Math.max(-1, ...all.map((p) => p.position ?? 0)) + 1;
  const images = input.images.map((im, i) => ({
    url: im.url,
    alt: `${input.name}${im.color ? ` color ${im.color.toLowerCase()}` : ""}, foto ${i + 1}`,
    color: im.color ?? undefined,
    storagePath: im.storagePath ?? null,
  }));

  if (!hasSupabase()) {
    const id = old?.id ?? randomUUID();
    await updateDB((db) => {
      const product: Product = {
        id,
        slug,
        name: input.name,
        tagline: input.tagline,
        description: input.description,
        details: input.details,
        category: input.category,
        priceCents: input.priceCents,
        compareAtCents: input.compareAtCents,
        status: input.status,
        isNew: input.isNew,
        position,
        images: images.map(({ url, alt, color }) => ({ url, alt, color })),
        variants: variants.map((v) => ({ id: v.id ?? randomUUID(), color: v.color, colorHex: v.colorHex, size: v.size, sku: v.sku, stock: v.stock, priceCents: null })),
      };
      const at = db.products.findIndex((p) => p.id === id);
      if (at >= 0) db.products[at] = product;
      else db.products.push(product);
    });
    return { id, slug };
  }

  const db = await supabaseUser();
  const row = {
    slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    details: input.details,
    category: input.category,
    price_cents: input.priceCents,
    compare_at_cents: input.compareAtCents,
    status: input.status,
    is_new: input.isNew,
    position,
  };
  let id = old?.id;
  if (id) {
    const { error } = await db.from("products").update(row).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await db.from("products").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    id = data.id as string;
  }

  // Variantes: se conservan los ids existentes para no romper pedidos pasados.
  const keep = variants.filter((v) => v.id).map((v) => v.id!);
  const gone = (old?.variants ?? []).filter((v) => !keep.includes(v.id)).map((v) => v.id);
  if (gone.length) {
    const { error } = await db.from("product_variants").delete().in("id", gone);
    if (error) throw new Error(error.message);
  }
  const toRow = (v: (typeof variants)[number]) => ({ product_id: id, color: v.color, color_hex: v.colorHex, size: v.size, sku: v.sku, stock: v.stock, position: v.position });
  for (const v of variants.filter((x) => x.id)) {
    const { error } = await db.from("product_variants").update(toRow(v)).eq("id", v.id!);
    if (error) throw new Error(error.message);
  }
  const fresh = variants.filter((x) => !x.id).map(toRow);
  if (fresh.length) {
    const { error } = await db.from("product_variants").insert(fresh);
    if (error) throw new Error(error.message);
  }

  const { error: delImg } = await db.from("product_images").delete().eq("product_id", id);
  if (delImg) throw new Error(delImg.message);
  if (images.length) {
    const { error } = await db
      .from("product_images")
      .insert(images.map((im, i) => ({ product_id: id, url: im.url, alt: im.alt, color: im.color ?? null, storage_path: im.storagePath, position: i })));
    if (error) throw new Error(error.message);
  }
  return { id: id!, slug };
}

export async function setProductsStatus(ids: string[], status: ProductStatus) {
  if (!ids.length) return;
  if (!hasSupabase()) {
    await updateDB((db) => {
      for (const p of db.products) if (ids.includes(p.id)) p.status = status;
    });
    return;
  }
  const db = await supabaseUser();
  const { error } = await db.from("products").update({ status }).in("id", ids);
  if (error) throw new Error(error.message);
}

export async function deleteProducts(ids: string[]) {
  if (!ids.length) return;
  if (!hasSupabase()) {
    await updateDB((db) => {
      db.products = db.products.filter((p) => !ids.includes(p.id));
    });
    return;
  }
  const db = await supabaseUser();
  const { data: imgs } = await db.from("product_images").select("storage_path").in("product_id", ids);
  const { error } = await db.from("products").delete().in("id", ids);
  if (error) throw new Error(error.message);
  const paths = (imgs ?? []).map((i) => i.storage_path as string | null).filter((p): p is string => Boolean(p));
  if (paths.length) await db.storage.from("product-images").remove(paths);
}

export async function moveProduct(id: string, dir: -1 | 1) {
  const list = await listAllProducts();
  const i = list.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const a = list[i], b = list[j];
  const pa = a.position ?? i, pb = b.position ?? j;
  const [na, nb] = pa === pb ? [j, i] : [pb, pa];
  if (!hasSupabase()) {
    await updateDB((db) => {
      for (const p of db.products) {
        if (p.id === a.id) p.position = na;
        if (p.id === b.id) p.position = nb;
      }
    });
    return;
  }
  const db = await supabaseUser();
  await db.from("products").update({ position: na }).eq("id", a.id);
  await db.from("products").update({ position: nb }).eq("id", b.id);
}

/** Sube una foto ya comprimida en el navegador. Devuelve su dirección pública. */
export async function uploadImage(file: File): Promise<{ url: string; storagePath: string | null }> {
  const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
  const name = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
  if (!hasSupabase()) {
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(path.join(dir, path.dirname(name)), { recursive: true });
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    return { url: `/uploads/${name}`, storagePath: null };
  }
  const db = await supabaseUser();
  const { error } = await db.storage.from("product-images").upload(name, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return { url: db.storage.from("product-images").getPublicUrl(name).data.publicUrl, storagePath: name };
}

/** Carga el catálogo de ejemplo (solo si la tienda está vacía). */
export async function loadSampleCatalog() {
  if ((await listAllProducts()).length) return;
  for (const [i, p] of SEED_PRODUCTS.entries()) {
    const colors = Array.from(new Map(p.variants.map((v) => [v.color, v.colorHex])).entries()).map(([name, hex]) => ({ name, hex }));
    const sizes = Array.from(new Set(p.variants.map((v) => v.size)));
    const stock = Object.fromEntries(p.variants.map((v) => [`${v.color}|${v.size}`, v.stock]));
    await saveProduct({
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      details: p.details,
      category: p.category,
      priceCents: p.priceCents,
      compareAtCents: p.compareAtCents,
      status: p.status,
      isNew: p.isNew,
      colors,
      sizes,
      stock,
      images: p.images.map((im) => ({ url: im.url, color: im.color ?? null, storagePath: null })),
    });
    void i;
  }
}

// ---------- pedidos ----------

type OrderRow = Record<string, unknown> & { order_items: Record<string, unknown>[] };

function orderFromRow(d: OrderRow): Order {
  return {
    id: d.id as string,
    number: Number(d.number),
    createdAt: d.created_at as string,
    status: d.status as Order["status"],
    fulfillment: d.fulfillment as Order["fulfillment"],
    demo: Boolean(d.is_demo),
    customer: { name: d.customer_name as string, email: d.customer_email as string, phone: d.customer_phone as string },
    shipping: d.shipping as Order["shipping"],
    items: d.order_items.map((i) => ({
      variantId: (i.variant_id as string) ?? "",
      productName: i.product_name as string,
      color: i.color as string,
      size: i.size as Size,
      qty: i.qty as number,
      unitCents: i.unit_cents as number,
    })),
    subtotalCents: d.subtotal_cents as number,
    shippingCents: d.shipping_cents as number,
    totalCents: d.total_cents as number,
    mpPaymentId: (d.mp_payment_id as string) ?? undefined,
    paidAt: (d.paid_at as string) ?? undefined,
    shipment: d.carrier
      ? { carrier: d.carrier as string, tracking: (d.tracking as string) ?? "", shippedAt: d.shipped_at as string, deliveredAt: (d.delivered_at as string) ?? undefined }
      : null,
  };
}

export async function listOrders(): Promise<Order[]> {
  if (!hasSupabase()) return (await readDB()).orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const db = await supabaseUser();
  const { data, error } = await db.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(2000);
  if (error) throw new Error(error.message);
  return (data as OrderRow[]).map(orderFromRow);
}

export type OrderPatch = {
  status?: "paid" | "cancelled";
  fulfillment?: "shipped" | "delivered";
  carrier?: string;
  tracking?: string;
};

export async function updateOrder(id: string, patch: OrderPatch) {
  const now = new Date().toISOString();
  if (!hasSupabase()) {
    await updateDB((db) => {
      const o = db.orders.find((x) => x.id === id);
      if (!o) throw new Error("Ese pedido no existe.");
      if (patch.status === "paid" && o.status !== "paid") {
        o.status = "paid";
        o.paidAt = now;
        for (const it of o.items) for (const p of db.products) for (const v of p.variants) if (v.id === it.variantId) v.stock = Math.max(0, v.stock - it.qty);
      }
      if (patch.status === "cancelled") o.status = "cancelled";
      if (patch.fulfillment === "shipped") {
        o.fulfillment = "shipped";
        o.shipment = { carrier: patch.carrier ?? "", tracking: patch.tracking ?? "", shippedAt: now };
      }
      if (patch.fulfillment === "delivered" && o.shipment) {
        o.fulfillment = "delivered";
        o.shipment.deliveredAt = now;
      }
    });
    return;
  }
  const db = await supabaseUser();
  const row: Record<string, unknown> = {};
  if (patch.status === "cancelled") row.status = "cancelled";
  if (patch.status === "paid") {
    // Pago registrado a mano (por ejemplo, transferencia o pedido de WhatsApp).
    row.status = "paid";
    row.paid_at = now;
    row.mp_status = "manual";
  }
  if (patch.fulfillment === "shipped") Object.assign(row, { fulfillment: "shipped", carrier: patch.carrier, tracking: patch.tracking || null, shipped_at: now });
  if (patch.fulfillment === "delivered") Object.assign(row, { fulfillment: "delivered", delivered_at: now });
  const { error } = await db.from("orders").update(row).eq("id", id);
  if (error) throw new Error(error.message);
  if (patch.status === "paid") {
    // Descuenta inventario de lo que se vendió.
    const { data: items } = await db.from("order_items").select("variant_id, qty").eq("order_id", id);
    for (const it of items ?? []) {
      if (!it.variant_id) continue;
      const { data: v } = await db.from("product_variants").select("stock").eq("id", it.variant_id).maybeSingle();
      if (v) await db.from("product_variants").update({ stock: Math.max(0, (v.stock as number) - (it.qty as number)) }).eq("id", it.variant_id);
    }
  }
}

export async function loadDemoOrders() {
  const demo = freshDemoOrders();
  if (!hasSupabase()) {
    await updateDB((db) => {
      db.orders = [...db.orders.filter((o) => !o.demo), ...demo];
    });
    return;
  }
  const db = await supabaseUser();
  const products = await listAllProducts();
  const variantId = (name: string, color: string, size: string) =>
    products.find((p) => p.name === name)?.variants.find((v) => v.color === color && v.size === size)?.id ?? null;
  for (const o of demo) {
    const { data, error } = await db
      .from("orders")
      .insert({
        is_demo: true,
        status: o.status,
        fulfillment: o.fulfillment,
        customer_name: o.customer.name,
        customer_email: o.customer.email,
        customer_phone: o.customer.phone,
        shipping: o.shipping,
        subtotal_cents: o.subtotalCents,
        shipping_cents: o.shippingCents,
        total_cents: o.totalCents,
        paid_at: o.paidAt ?? null,
        created_at: o.createdAt,
        carrier: o.shipment?.carrier ?? null,
        tracking: o.shipment?.tracking ?? null,
        shipped_at: o.shipment?.shippedAt ?? null,
        delivered_at: o.shipment?.deliveredAt ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const { error: e2 } = await db.from("order_items").insert(
      o.items.map((i) => ({ order_id: data.id, variant_id: variantId(i.productName, i.color, i.size), product_name: i.productName, color: i.color, size: i.size, qty: i.qty, unit_cents: i.unitCents })),
    );
    if (e2) throw new Error(e2.message);
  }
}

export async function clearDemoOrders() {
  if (!hasSupabase()) {
    await updateDB((db) => {
      db.orders = db.orders.filter((o) => !o.demo);
    });
    return;
  }
  const db = await supabaseUser();
  const { error } = await db.from("orders").delete().eq("is_demo", true);
  if (error) throw new Error(error.message);
}

// ---------- ajustes y guía ----------

export async function readSettingsFresh(): Promise<StoreSettings> {
  if (!hasSupabase()) return (await readDB()).settings;
  const db = await supabaseUser();
  const { data } = await db.from("store_settings").select("data").eq("id", 1).maybeSingle();
  return mergeSettings(data?.data as Partial<StoreSettings> | undefined);
}

export async function saveSettings(next: StoreSettings) {
  if (!hasSupabase()) {
    await updateDB((db) => {
      db.settings = next;
    });
    return;
  }
  const db = await supabaseUser();
  const { error } = await db.from("store_settings").update({ data: next }).eq("id", 1);
  if (error) throw new Error(error.message);
}

export async function saveOnboarding(staffId: string, done: Record<string, string>) {
  if (!hasSupabase()) {
    await updateDB((db) => {
      db.onboarding = done;
    });
    return;
  }
  const db = await supabaseUser();
  const { error } = await db.from("profiles").update({ onboarding: done }).eq("id", staffId);
  if (error) throw new Error(error.message);
}

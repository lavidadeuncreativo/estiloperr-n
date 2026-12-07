import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readDB } from "./db/local";
import { hasSupabase, supabasePublic } from "./supabase/admin";
import type { Product, Size } from "./types";

export type Row = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: Product["category"];
  price_cents: number;
  compare_at_cents: number | null;
  status: Product["status"];
  is_new: boolean;
  position: number;
  details: string[];
  product_images: { url: string; alt: string; color: string | null; storage_path?: string | null; position: number }[];
  product_variants: {
    id: string;
    color: string;
    color_hex: string;
    size: Size;
    sku: string;
    stock: number;
    price_cents: number | null;
    position: number;
  }[];
};

export function fromRow(r: Row): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    description: r.description,
    category: r.category,
    priceCents: r.price_cents,
    compareAtCents: r.compare_at_cents,
    status: r.status,
    isNew: r.is_new,
    position: r.position,
    details: r.details,
    images: [...r.product_images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ url: i.url, alt: i.alt, color: i.color ?? undefined, storagePath: i.storage_path ?? null })),
    variants: [...r.product_variants]
      .sort((a, b) => a.position - b.position)
      .map((v) => ({
        id: v.id,
        color: v.color,
        colorHex: v.color_hex,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
        priceCents: v.price_cents,
      })),
  };
}

export const PRODUCT_SELECT = "*, product_images(url, alt, color, storage_path, position), product_variants(id, color, color_hex, size, sku, stock, price_cents, position)";

/** Productos activos, en el orden que la dueña elija en su panel. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");

  if (!hasSupabase())
    return (await readDB()).products
      .filter((p) => p.status === "active")
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const { data, error } = await supabasePublic()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active")
    .order("position");
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  return (data as Row[]).map(fromRow);
}

export async function getProduct(slug: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.slug === slug) ?? null;
}

export function priceOf(product: Product, variantId: string) {
  const v = product.variants.find((x) => x.id === variantId);
  return v?.priceCents ?? product.priceCents;
}

export function totalStock(product: Product) {
  return product.variants.reduce((n, v) => n + v.stock, 0);
}

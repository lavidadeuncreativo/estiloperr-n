/**
 * Carga el catálogo de ejemplo en Supabase.
 * Uso: npm run seed  (necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local)
 */
import { createClient } from "@supabase/supabase-js";
import { SEED_PRODUCTS } from "../src/lib/catalog";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  for (const [position, p] of SEED_PRODUCTS.entries()) {
    const { data: row, error } = await db
      .from("products")
      .upsert(
        {
          slug: p.slug,
          name: p.name,
          tagline: p.tagline,
          description: p.description,
          category: p.category,
          price_cents: p.priceCents,
          compare_at_cents: p.compareAtCents,
          status: p.status,
          is_new: p.isNew,
          details: p.details,
          position,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;

    await db.from("product_images").delete().eq("product_id", row.id);
    const { error: imgErr } = await db.from("product_images").insert(
      p.images.map((im, i) => ({ product_id: row.id, url: im.url, alt: im.alt, color: im.color, position: i })),
    );
    if (imgErr) throw imgErr;

    const { error: varErr } = await db.from("product_variants").upsert(
      p.variants.map((v, i) => ({
        product_id: row.id,
        color: v.color,
        color_hex: v.colorHex,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
        price_cents: v.priceCents,
        position: i,
      })),
      { onConflict: "sku" },
    );
    if (varErr) throw varErr;
    console.log(`✓ ${p.name}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductBuy } from "@/components/ProductBuy";
import { ProductCard } from "@/components/ProductCard";
import { getProduct, getProducts } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { CATEGORY_LABELS } from "@/lib/types";

export async function generateStaticParams() {
  const products = await getProducts();
  // Con Cache Components hace falta al menos un resultado. Si la tienda aún no
  // tiene productos, este marcador manda a la página de "no encontrado".
  if (products.length === 0) return [{ slug: "sin-productos" }];
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return { title: p.name, description: `${p.tagline} ${p.description}`, openGraph: { images: p.images[0] ? [p.images[0].url] : [] } };
}

export default function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 pb-28 pt-32 md:grid-cols-2 md:px-10">
          <div className="aspect-[4/5] animate-pulse rounded-[32px] bg-arena/60" />
          <div className="h-96 animate-pulse rounded-[32px] bg-arena/40" />
        </div>
      }
    >
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const related = (await getProducts()).filter((p) => p.id !== product.id && p.category === product.category).slice(0, 3);
  const more = related.length ? related : (await getProducts()).filter((p) => p.id !== product.id).slice(0, 3);

  return (
    <div className="px-5 pb-28 pt-24 md:px-10 md:pt-28">
      <div className="mx-auto max-w-[1440px]">
        <nav aria-label="Ruta" className="mb-6 text-sm text-tinta-soft">
          <Link href="/tienda" className="hover:text-tinta">Tienda</Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/tienda?c=${product.category}`} className="hover:text-tinta">{CATEGORY_LABELS[product.category]}</Link>
        </nav>
        <ProductBuy product={product} whatsapp={(await getSettings()).whatsapp} />

        <section className="mt-28" aria-labelledby="mas-title">
          <h2 id="mas-title" className="mb-8 text-4xl font-extrabold md:text-6xl">
            Combina con
          </h2>
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

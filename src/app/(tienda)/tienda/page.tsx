import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/ProductCard";
import { getProducts } from "@/lib/data";
import { SIZES } from "@/lib/sizes";
import { CATEGORY_LABELS, type Category, type Size } from "@/lib/types";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Hoodies, chamarras, playeras y abrigos para perros. Filtra por talla y encuentra el outfit de tu perro.",
};

type Search = Promise<{ c?: string; talla?: string }>;

export default function TiendaPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="px-5 pb-28 pt-28 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1440px]">
        <h1 className="text-6xl font-extrabold md:text-8xl">La tienda</h1>
        <Suspense fallback={<GridSkeleton />}>
          <Catalog searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: Search }) {
  const { c, talla } = await searchParams;
  const category = c && c in CATEGORY_LABELS ? (c as Category) : null;
  const size = talla && (SIZES as string[]).includes(talla) ? (talla as Size) : null;
  const all = await getProducts();
  const products = all.filter(
    (p) => (!category || p.category === category) && (!size || p.variants.some((v) => v.size === size && v.stock > 0)),
  );

  const href = (next: { c?: string | null; talla?: string | null }) => {
    const q = new URLSearchParams();
    const nc = next.c === undefined ? category : next.c;
    const nt = next.talla === undefined ? size : next.talla;
    if (nc) q.set("c", nc);
    if (nt) q.set("talla", nt);
    const s = q.toString();
    return s ? `/tienda?${s}` : "/tienda";
  };

  return (
    <>
      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Categorías" className="flex flex-wrap gap-2">
          <Link href={href({ c: null })} aria-current={!category ? "page" : undefined} className="tag-opt inline-flex items-center">
            Todo
          </Link>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((k) => (
            <Link key={k} href={href({ c: k })} aria-current={category === k ? "page" : undefined} className="tag-opt inline-flex items-center">
              {CATEGORY_LABELS[k]}
            </Link>
          ))}
        </nav>
        <nav aria-label="Talla" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-tinta-soft">Talla</span>
          {SIZES.map((s) => (
            <Link
              key={s}
              href={href({ talla: size === s ? null : s })}
              aria-current={size === s ? "true" : undefined}
              className="tag-opt inline-flex items-center justify-center"
            >
              {s}
            </Link>
          ))}
        </nav>
      </div>

      <p className="mt-6 text-tinta-soft" aria-live="polite">
        {products.length === 1 ? "1 prenda" : `${products.length} prendas`}
        {size ? ` con talla ${size} disponible` : ""}
      </p>

      {products.length === 0 ? (
        <div className="mt-10 rounded-[28px] bg-arena p-10 text-center">
          <p className="text-2xl font-bold">No hay prendas con esa combinación ahorita.</p>
          <p className="mt-2">Quita un filtro o escríbenos: a veces tenemos piezas que todavía no subimos.</p>
          <Link href="/tienda" className="btn btn-tinta mt-6">
            Quitar filtros
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function GridSkeleton() {
  return (
    <ul className="mt-24 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="aspect-[4/5] animate-pulse rounded-[28px] bg-arena/60" />
      ))}
    </ul>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { money } from "@/lib/format";

export function ProductCard({ product, sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw", priority = false }: { product: Product; sizes?: string; priority?: boolean }) {
  const colors = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries());
  const [first, second] = product.images;
  const soldOut = product.variants.every((v) => v.stock === 0);

  return (
    <Link href={`/producto/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-arena">
        {first ? (
          <Image src={first.url} alt={first.alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-700 ease-[var(--ease-suave)] group-hover:scale-[1.03]" />
        ) : null}
        {second ? (
          <Image src={second.url} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        ) : null}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {product.isNew ? <span className="rounded-full bg-hueso px-3 py-1 text-sm font-semibold">Nuevo</span> : null}
          {product.compareAtCents ? <span className="rounded-full bg-rosa px-3 py-1 text-sm font-semibold text-white">Rebaja</span> : null}
          {soldOut ? <span className="rounded-full bg-tinta px-3 py-1 text-sm font-semibold text-hueso">Agotado</span> : null}
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div>
          <h3 className="text-2xl font-bold">{product.name}</h3>
          <div className="mt-2 flex gap-1.5" aria-label={`${colors.length} ${colors.length === 1 ? "color" : "colores"}: ${colors.map(([c]) => c).join(", ")}`}>
            {colors.map(([name, hex]) => (
              <span key={name} className="h-3.5 w-3.5 rounded-full ring-1 ring-tinta/15" style={{ background: hex }} />
            ))}
          </div>
        </div>
        <p className="text-right font-semibold tabular-nums">
          {money(product.priceCents)}
          {product.compareAtCents ? <s className="block text-sm font-normal text-tinta-soft">{money(product.compareAtCents)}</s> : null}
        </p>
      </div>
    </Link>
  );
}

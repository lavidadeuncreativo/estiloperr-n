"use client";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Product, Size } from "@/lib/types";
import { SIZES, SIZE_CHART } from "@/lib/sizes";
import { money } from "@/lib/format";
import { useCart } from "@/store/cart";
import { waLink, waProductMessage } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function ProductBuy({ product, whatsapp }: { product: Product; whatsapp: string }) {
  const add = useCart((s) => s.add);
  const dogSize = useCart((s) => s.dogSize);
  const dogName = useCart((s) => s.dogName);

  const colors = useMemo(
    () => Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()),
    [product.variants],
  );
  const sizes = useMemo(() => SIZES.filter((s) => product.variants.some((v) => v.size === s)), [product.variants]);

  const [color, setColor] = useState(colors[0]?.[0] ?? "");
  const [picked, setPicked] = useState<Size | null>(null);
  const [active, setActive] = useState(0);
  const [added, setAdded] = useState(false);

  const images = useMemo(() => {
    const own = product.images.filter((i) => i.color === color);
    return own.length ? own : product.images;
  }, [product.images, color]);

  const variantFor = (s: Size) => product.variants.find((v) => v.color === color && v.size === s);
  const inStock = (s: Size | null): s is Size => Boolean(s && (variantFor(s)?.stock ?? 0) > 0);
  // La talla elegida a mano manda; si no hay, marcamos la que calculó el buscador de tallas (si hay stock).
  const size: Size | null = inStock(picked) ? picked : inStock(dogSize) && sizes.includes(dogSize) ? dogSize : null;
  const variant = size ? variantFor(size) : undefined;
  const price = variant?.priceCents ?? product.priceCents;

  const onAdd = () => {
    if (!variant || variant.stock === 0) return;
    add({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      color: variant.color,
      size: variant.size,
      image: images[0]?.url ?? "",
      unitCents: price,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const stockMsg = !variant
    ? null
    : variant.stock === 0
      ? "Agotado en esta talla."
      : variant.stock <= 3
        ? `Quedan ${variant.stock}. Si lo quieres, no lo pienses mucho.`
        : "Disponible. Sale en 24 a 48 horas hábiles.";

  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div className="grid gap-3 md:grid-cols-[88px_1fr] md:gap-4">
        <div className="relative order-1 aspect-[4/5] overflow-hidden rounded-[32px] bg-arena md:order-2 md:aspect-[5/6]">
          {images[active] ? (
            <Image key={images[active].url} src={images[active].url} alt={images[active].alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="animate-[foto_0.5s_var(--ease-suave)] object-cover" />
          ) : null}
        </div>
        {images.length > 1 ? (
          <div role="tablist" aria-label="Fotos" className="order-2 flex gap-3 overflow-x-auto md:order-1 md:flex-col">
            {images.map((im, i) => (
              <button
                key={im.url}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Ver foto ${i + 1}`}
                onClick={() => setActive(i)}
                className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl bg-arena transition-opacity md:w-full ${i === active ? "ring-2 ring-tinta ring-offset-2 ring-offset-hueso" : "opacity-70 hover:opacity-100"}`}
              >
                <Image src={im.url} alt="" fill sizes="88px" className="object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="lg:sticky lg:top-28 lg:self-start">
        {product.isNew ? <p className="mb-3 inline-block rounded-full bg-salvia px-3 py-1 text-sm font-semibold">Nuevo</p> : null}
        <h1 className="text-6xl font-extrabold md:text-7xl">{product.name}</h1>
        <p className="mt-3 text-xl">{product.tagline}</p>
        <p className="mt-5 flex items-baseline gap-3 text-3xl font-bold tabular-nums">
          {money(price)}
          {product.compareAtCents ? <s className="text-lg font-normal text-tinta-soft">{money(product.compareAtCents)}</s> : null}
        </p>
        <p className="text-sm text-tinta-soft">Paga con tarjeta, OXXO o a meses con Mercado Pago.</p>

        <fieldset className="mt-8">
          <legend className="mb-3 font-semibold">
            Color: <span className="font-normal">{color}</span>
          </legend>
          <div role="radiogroup" aria-label="Color" className="flex flex-wrap gap-2.5">
            {colors.map(([name, hex]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={color === name}
                aria-label={name}
                onClick={() => {
                  setColor(name);
                  setActive(0);
                }}
                className={`h-11 w-11 rounded-full ring-1 ring-tinta/15 transition-transform duration-300 ease-[var(--ease-brinco)] ${color === name ? "scale-110 outline-2 outline-offset-3 outline-tinta [outline-style:solid]" : "hover:scale-105"}`}
                style={{ background: hex }}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-7">
          <legend className="mb-3 flex w-full items-baseline justify-between font-semibold">
            <span>Talla{size ? <span className="font-normal">: {size}</span> : null}</span>
          </legend>
          {dogSize && size === dogSize && picked !== dogSize ? (
            <p className="-mt-1 mb-3 text-sm text-tinta-soft">
              Marcamos la talla {dogSize}, la que calculamos para {dogName || "tu perro"}.
            </p>
          ) : null}
          <div role="radiogroup" aria-label="Talla" className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const v = variantFor(s);
              const out = !v || v.stock === 0;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={size === s}
                  aria-disabled={out}
                  data-agotado={out}
                  onClick={() => !out && setPicked(s)}
                  className="tag-opt"
                  aria-label={out ? `${s}, agotada` : s}
                >
                  {s}
                </button>
              );
            })}
          </div>
          <details className="group mt-4">
            <summary className="cursor-pointer list-none text-sm font-semibold underline underline-offset-4">
              Ver tabla de medidas
            </summary>
            <table className="mt-3 w-full text-left text-sm tabular-nums">
              <thead className="text-tinta-soft">
                <tr>
                  <th className="py-1.5 font-semibold">Talla</th>
                  <th className="py-1.5 font-semibold">Espalda</th>
                  <th className="py-1.5 font-semibold">Pecho</th>
                  <th className="py-1.5 font-semibold">Peso aprox.</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((s) => (
                  <tr key={s} className="border-t border-tinta/10">
                    <td className="py-1.5 font-semibold">{s}</td>
                    <td>{SIZE_CHART[s].back.join("–")} cm</td>
                    <td>{SIZE_CHART[s].chest.join("–")} cm</td>
                    <td>{SIZE_CHART[s].weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </fieldset>

        <div className="mt-8">
          <button type="button" onClick={onAdd} disabled={!variant || variant.stock === 0} className="btn btn-rosa w-full text-lg">
            {added ? "¡Listo! Ya está en tu carrito" : !size ? "Elige una talla" : variant?.stock === 0 ? "Agotado en esta talla" : `Agregar al carrito · ${money(price)}`}
          </button>
          <a
            href={waLink(whatsapp, waProductMessage(product.name, { color, size: size ?? undefined, url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://estiloperr-n.vercel.app"}/producto/${product.slug}` }))}
            target="_blank"
            rel="noopener"
            className="btn btn-linea mt-2 w-full"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Cotizar o pedir por WhatsApp
          </a>
          <p className="mt-3 min-h-6 text-sm" aria-live="polite">
            {stockMsg}
          </p>
        </div>

        <div className="mt-8 border-t border-tinta/10 pt-6">
          <p>{product.description}</p>
          <ul className="mt-4 grid gap-1.5 text-tinta-soft">
            {product.details.map((d) => (
              <li key={d} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-salvia-deep" />
                {d}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <style>{`@keyframes foto { from { opacity: .3; transform: scale(1.02) } to { opacity: 1; transform: none } }`}</style>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Ticker } from "@/components/Ticker";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/ProductCard";
import { SizeFinder } from "@/components/SizeFinder";
import { getProducts } from "@/lib/data";

// Fotos de muestra. Cuando lleguen fotos de clientes reales (con su permiso), van aquí con su nombre.
const PERRHIJOS = [
  { src: "/img/th-oxxo-foto-1.webp", name: "Suéter Leñador y Playera Tiendita", href: "/producto/sueter-lenador", alt: "Dos pomeranias juntos, uno con suéter de cuadros y otro con playera roja" },
  { src: "/img/gap-foto-4.webp", name: "Hoodie Barrio", href: "/producto/hoodie-barrio", alt: "Perra mestiza con hoodie naranja y un pug con hoodie rojo sentados juntos" },
  { src: "/img/playera-mundial-foto-1.webp", name: "Jersey Cancha", href: "/producto/jersey-cancha", alt: "Dos perros con jersey verde, uno sentado y otro echado" },
  { src: "/img/tnf-gap-foto-1.webp", name: "Puffer Sierra", href: "/producto/puffer-sierra", alt: "Perros salchicha con chaleco puffer vino" },
  { src: "/img/gap-foto-11.webp", name: "Hoodie Barrio", href: "/producto/hoodie-barrio", alt: "Perrita blanca con hoodie azul cielo dormida en su cama de lunares" },
];

const PROMESAS = [
  { title: "Envío a todo México", body: "Sale en 24 a 48 horas hábiles y te mandamos la guía para que lo sigas." },
  { title: "Cambio de talla sin costo", body: "Si no le quedó, nos escribes y lo cambiamos. Tienes 30 días y no te hacemos preguntas raras." },
  { title: "Paga como prefieras", body: "Tarjeta, OXXO o meses sin intereses con Mercado Pago. Nunca vemos ni guardamos los datos de tu tarjeta." },
];

export default async function Home() {
  const products = await getProducts();
  const settings = await getSettings();
  const featured = [...products].sort((a, b) => Number(b.isNew) - Number(a.isNew)).slice(0, 6);

  return (
    <>
      <Hero />
      <Ticker items={[settings.announcement || `Envío gratis desde ${money(settings.freeShippingFromCents)}`, "Cambio de talla en 30 días", "Tallas por raza", "Pide por WhatsApp", "Hecho en México"]} />

      <section className="px-5 py-24 md:px-10 md:py-32" aria-labelledby="nuevo-title">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 id="nuevo-title" className="max-w-[16ch] text-5xl font-extrabold md:text-7xl">
              Lo que más se llevan
            </h2>
            <Link href="/tienda" className="btn btn-linea">
              Ver toda la tienda
            </Link>
          </div>
          <ul className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-12 md:overflow-visible md:px-0">
            {featured.map((p, i) => (
              <li key={p.id} className="w-[78vw] shrink-0 snap-start sm:w-[46vw] md:w-auto">
                <ProductCard product={p} priority={i < 3} sizes="(min-width: 768px) 32vw, 78vw" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SizeFinder />

      <section id="perrhijos" className="scroll-mt-20 px-5 py-24 md:px-10 md:py-32" aria-labelledby="perrhijos-title">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-6 md:grid-cols-2 md:items-end">
            <h2 id="perrhijos-title" className="text-6xl font-extrabold md:text-8xl">
              Aquí no hay mascotas. Hay perrhijos.
            </h2>
            <p className="max-w-[44ch] text-lg md:justify-self-end">
              Los que duermen en tu cama, te esperan en la puerta y salen en todas tus historias. Etiqueta a tu perro con su outfit en Instagram y puede salir aquí.
            </p>
          </div>
          <ul className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-6 md:grid-rows-2 md:gap-5">
            {PERRHIJOS.map((d, i) => (
              <li
                key={d.src}
                className={
                  i === 0
                    ? "col-span-2 md:col-span-3 md:row-span-2"
                    : i === 1
                      ? "md:col-span-3"
                      : i === 4
                        ? "col-span-2 md:col-span-1"
                        : "md:col-span-1"
                }
              >
                <Link href={d.href} className="group relative block h-full overflow-hidden rounded-[28px] bg-arena">
                  <div className={`relative ${i === 0 ? "aspect-[4/3] md:aspect-auto md:h-full md:min-h-[560px]" : "aspect-[4/3] md:aspect-auto md:h-full md:min-h-[268px]"}`}>
                    <Image src={d.src} alt={d.alt} fill sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"} className="object-cover object-[50%_35%] transition-transform duration-700 ease-[var(--ease-suave)] group-hover:scale-[1.04]" />
                  </div>
                  <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-full bg-hueso/90 px-3.5 py-1.5 text-sm font-semibold backdrop-blur transition-colors group-hover:bg-rosa group-hover:text-white">
                    {d.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-tinta px-5 py-20 text-hueso md:px-10" aria-label="Cómo compramos contigo">
        <ul className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-3">
          {PROMESAS.map((p) => (
            <li key={p.title}>
              <h3 className="text-3xl font-bold text-cempa">{p.title}</h3>
              <p className="mt-3 max-w-[38ch] text-hueso/85">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

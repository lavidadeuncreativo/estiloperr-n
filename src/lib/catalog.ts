import type { Product, Size, Variant } from "./types";
import { SIZES } from "./sizes";

/**
 * Catálogo de ejemplo. Se usa cuando Supabase todavía no está conectado,
 * y es la misma información que carga supabase/seed.sql.
 * Las fotos son de muestra; la dueña las reemplaza desde su panel.
 */

type ColorDef = { name: string; hex: string; images: string[]; stock: number[] };

function img(name: string) {
  return `/img/${name}.webp`;
}

function build(
  base: Omit<Product, "images" | "variants">,
  colors: ColorDef[],
  sizes: Size[] = SIZES,
): Product {
  const variants: Variant[] = [];
  const images: Product["images"] = [];
  colors.forEach((c, ci) => {
    c.images.forEach((name, i) =>
      images.push({ url: img(name), alt: `${base.name} color ${c.name.toLowerCase()}, foto ${i + 1}`, color: c.name }),
    );
    sizes.forEach((size, si) => {
      variants.push({
        id: `${base.id}-${ci}-${size}`.toLowerCase(),
        color: c.name,
        colorHex: c.hex,
        size,
        sku: `EP-${base.id.toUpperCase()}-${ci + 1}-${size}`,
        stock: c.stock[si] ?? 0,
        priceCents: null,
      });
    });
  });
  return { ...base, images, variants };
}

export const SEED_PRODUCTS: Product[] = [
  build(
    {
      id: "hoodie-barrio",
      slug: "hoodie-barrio",
      name: "Hoodie Barrio",
      tagline: "El de diario. Para el parque, la siesta y la foto.",
      description:
        "Felpa suavecita por dentro, gorro de verdad y abertura para la correa. Lo diseñamos para que se lo pongas en diez segundos sin pelearte con sus patas.",
      category: "hoodies",
      priceCents: 549_00,
      compareAtCents: null,
      status: "active",
      isNew: false,
      details: ["Felpa francesa 80% algodón", "Abertura para correa en la espalda", "Lavar en frío, secar a la sombra"],
    },
    [
      { name: "Rojo", hex: "#C62B34", images: ["gap-foto-8", "gap-foto-10"], stock: [4, 6, 8, 3, 2] },
      { name: "Azul rey", hex: "#2340A8", images: ["gap-foto-13", "gap-foto-14", "img-1265"], stock: [2, 5, 7, 4, 0] },
      { name: "Lila", hex: "#A99AD6", images: ["gap-foto-6", "gap-foto-7", "gap-foto-0"], stock: [3, 4, 2, 0, 0] },
      { name: "Rosa", hex: "#EFA6C4", images: ["gap-foto-15"], stock: [5, 5, 3, 2, 1] },
      { name: "Naranja", hex: "#F0662A", images: ["gap-foto-12", "gap-foto-4"], stock: [1, 3, 4, 2, 2] },
      { name: "Azul cielo", hex: "#9CC3E6", images: ["gap-foto-3", "gap-foto-11"], stock: [6, 4, 3, 1, 0] },
    ],
  ),
  build(
    {
      id: "puffer-sierra",
      slug: "puffer-sierra",
      name: "Puffer Sierra",
      tagline: "Para las mañanas en que ni él quiere salir.",
      description:
        "Chaleco acolchado, ligero y repelente al agua. Cierra con broches en el pecho, así que no tienes que meterle las patas.",
      category: "chamarras",
      priceCents: 899_00,
      compareAtCents: 1049_00,
      status: "active",
      isNew: true,
      details: ["Exterior repelente al agua", "Relleno sintético ligero", "Broches de presión en el pecho"],
    },
    [
      { name: "Vino", hex: "#6E1F33", images: ["tnf-foto-1", "tnf-foto-2", "tnf-foto-3", "tnf-gap-foto-1"], stock: [2, 4, 5, 3, 1] },
      { name: "Negro", hex: "#1D1E22", images: ["tnf-foto-5", "tnf-foto-6", "tnf-foto-7"], stock: [3, 3, 4, 4, 2] },
      { name: "Azul", hex: "#1F55C9", images: ["tnf-foto-8", "tnf-foto-9"], stock: [4, 2, 0, 0, 0] },
    ],
  ),
  build(
    {
      id: "jersey-cancha",
      slug: "jersey-cancha",
      name: "Jersey Cancha",
      tagline: "Para gritar los goles desde el sillón.",
      description:
        "Tela deportiva que respira, cuello en V y corte que no le estorba para correr. Edición de temporada: cuando se acaba, se acaba.",
      category: "playeras",
      priceCents: 449_00,
      compareAtCents: null,
      status: "active",
      isNew: true,
      details: ["Tela deportiva transpirable", "Edición limitada", "Lavar en frío"],
    },
    [
      {
        name: "Verde",
        hex: "#1C6B45",
        images: ["playera-mundial-foto-1", "playera-mundial-foto-2", "playera-mundial-foto-3", "playera-mundial-foto-0", "playera-mundial-foto-4"],
        stock: [3, 6, 6, 4, 2],
      },
    ],
  ),
  build(
    {
      id: "playera-tiendita",
      slug: "playera-tiendita",
      name: "Playera Tiendita",
      tagline: "La de ir por las tortillas.",
      description: "Playera de algodón con cuello contrastante. Ligera para el calor y fácil de lavar después del parque.",
      category: "playeras",
      priceCents: 399_00,
      compareAtCents: null,
      status: "active",
      isNew: false,
      details: ["Algodón peinado", "Cuello y mangas en contraste", "No destiñe"],
    },
    [{ name: "Rojo", hex: "#D3262D", images: ["oxxo-foto-1", "oxxo-foto-2", "oxxo-foto-3"], stock: [5, 5, 4, 2, 0] }],
    ["XS", "S", "M", "L"],
  ),
  build(
    {
      id: "chamarra-denim",
      slug: "chamarra-denim",
      name: "Chamarra Denim",
      tagline: "Look de concierto, aunque solo vaya al veterinario.",
      description: "Mezclilla prelavada con borrega en el cuello. Botones al frente y bolsillos que no sirven para nada pero se ven increíbles.",
      category: "chamarras",
      priceCents: 749_00,
      compareAtCents: null,
      status: "active",
      isNew: false,
      details: ["Mezclilla prelavada", "Cuello de borrega", "Botones metálicos"],
    },
    [{ name: "Índigo", hex: "#3B5A86", images: ["denim-foto-1"], stock: [2, 3, 3, 1, 0] }],
  ),
  build(
    {
      id: "abrigo-camel",
      slug: "abrigo-camel",
      name: "Abrigo Camel",
      tagline: "Para el perro que se toma el café con calma.",
      description: "Abrigo de paño con forro suave y botones grandes. El más elegante de la casa, y el más calientito.",
      category: "abrigos",
      priceCents: 849_00,
      compareAtCents: null,
      status: "active",
      isNew: false,
      details: ["Paño con forro de borrega", "Botones al frente", "Limpieza en seco o lavado a mano"],
    },
    [{ name: "Camel", hex: "#B58A5B", images: ["dog-coat-foto-1", "dog-coat-foto-2"], stock: [3, 4, 2, 1, 0] }],
  ),
  build(
    {
      id: "sueter-lenador",
      slug: "sueter-lenador",
      name: "Suéter Leñador",
      tagline: "Cuadros de cabaña para perros de departamento.",
      description: "Tejido grueso de cuadros con cuello alto. Abriga sin pesar y no se le sube al caminar.",
      category: "abrigos",
      priceCents: 649_00,
      compareAtCents: null,
      status: "active",
      isNew: true,
      details: ["Tejido de punto grueso", "Cuello alto", "Lavar a mano"],
    },
    [
      { name: "Café", hex: "#6B3A22", images: ["th-foto-3", "th-foto-4", "th-oxxo-foto-1"], stock: [4, 3, 2, 1, 0] },
      { name: "Azul", hex: "#2F56B0", images: ["th-foto-1"], stock: [3, 3, 2, 0, 0] },
    ],
    ["XS", "S", "M", "L"],
  ),
  build(
    {
      id: "camisa-chicle",
      slug: "camisa-chicle",
      name: "Camisa Chicle",
      tagline: "Para la fiesta de cumpleaños (la suya, obvio).",
      description: "Camisa de gabardina ligera con botones al frente y cuello de camisa de verdad. Rosa chicle, sin miedo.",
      category: "playeras",
      priceCents: 499_00,
      compareAtCents: null,
      status: "active",
      isNew: false,
      details: ["Gabardina ligera", "Botones al frente", "Lavar en frío"],
    },
    [{ name: "Rosa chicle", hex: "#F2A7C6", images: ["hd-foto-2", "hd-foto-1"], stock: [0, 2, 3, 4, 3] }],
  ),
];

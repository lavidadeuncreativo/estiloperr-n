export type Size = "XS" | "S" | "M" | "L" | "XL";

export type Variant = {
  id: string;
  color: string;
  colorHex: string;
  size: Size;
  sku: string;
  stock: number;
  /** Precio en centavos MXN. Si es null se usa el precio del producto. */
  priceCents: number | null;
};

export type ProductImage = {
  url: string;
  alt: string;
  /** Color al que pertenece la foto, para cambiar la galería al elegir color. */
  color?: string;
  /** Ruta en el almacenamiento de fotos, para borrarla junto con el producto. */
  storagePath?: string | null;
};

export type ProductStatus = "active" | "paused" | "draft";

export type Product = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: Category;
  priceCents: number;
  compareAtCents: number | null;
  status: ProductStatus;
  isNew: boolean;
  /** Orden en la tienda: menor sale primero. */
  position?: number;
  images: ProductImage[];
  variants: Variant[];
  details: string[];
};

export type Category = "hoodies" | "chamarras" | "playeras" | "abrigos";

export const CATEGORY_LABELS: Record<Category, string> = {
  hoodies: "Hoodies",
  chamarras: "Chamarras y chalecos",
  playeras: "Playeras",
  abrigos: "Abrigos",
};

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  color: string;
  size: Size;
  image: string;
  unitCents: number;
  qty: number;
};

export type OrderStatus = "pending" | "paid" | "failed" | "cancelled";
export type Fulfillment = "unfulfilled" | "shipped" | "delivered";

export type Shipment = {
  carrier: string;
  tracking: string;
  shippedAt: string;
  deliveredAt?: string;
};

export type Order = {
  id: string;
  /** Folio corto para hablar del pedido con la clienta (#1001). */
  number?: number;
  createdAt: string;
  status: OrderStatus;
  fulfillment?: Fulfillment;
  shipment?: Shipment | null;
  /** Pedido de ejemplo, para que el panel no se vea vacío al empezar. */
  demo?: boolean;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  shipping: {
    street: string;
    colonia: string;
    city: string;
    state: string;
    zip: string;
    notes?: string;
  };
  items: Array<{
    variantId: string;
    productName: string;
    color: string;
    size: Size;
    qty: number;
    unitCents: number;
  }>;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  mpPreferenceId?: string;
  mpPaymentId?: string;
  paidAt?: string;
};

/** Ventana emergente que la dueña configura desde su panel. */
export type PopupConfig = {
  enabled: boolean;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  /** Fechas ISO; vacías = sin límite. */
  startsAt: string;
  endsAt: string;
  /** Segundos que espera antes de aparecer. */
  delaySeconds: number;
  /** Cada cuánto se le vuelve a mostrar a la misma persona. */
  frequency: "once" | "daily" | "session";
  /** Cambia cuando la dueña edita el popup, para que vuelva a salir con el contenido nuevo. */
  version: string;
};

export type StoreSettings = {
  whatsapp: string;
  freeShippingFromCents: number;
  shippingCents: number;
  announcement: string;
  popup: PopupConfig;
};

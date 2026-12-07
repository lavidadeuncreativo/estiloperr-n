import type { StoreSettings } from "./types";

/** Número de WhatsApp de la tienda en formato internacional sin signos (52 + 10 dígitos). */
export const DEFAULT_WHATSAPP = "524422006408";

export const DEFAULT_SETTINGS: StoreSettings = {
  whatsapp: DEFAULT_WHATSAPP,
  freeShippingFromCents: 999_00,
  shippingCents: 149_00,
  announcement: "Envío gratis desde $999 a todo México",
  popup: {
    enabled: false,
    title: "10% en tu primer outfit",
    body: "Usa el código PERRON10 al pagar. Válido hasta el domingo.",
    ctaLabel: "Ver la tienda",
    ctaHref: "/tienda",
    imageUrl: "/img/gap-foto-4.webp",
    startsAt: "",
    endsAt: "",
    delaySeconds: 4,
    frequency: "daily",
    version: "1",
  },
};

export function mergeSettings(raw: Partial<StoreSettings> | null | undefined): StoreSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...(raw ?? {}),
    popup: { ...DEFAULT_SETTINGS.popup, ...(raw?.popup ?? {}) },
  };
}

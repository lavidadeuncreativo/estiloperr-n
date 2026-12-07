import { z } from "zod";
import { SIZES } from "../sizes";

const size = z.enum(SIZES as unknown as [string, ...string[]]);

export const productInput = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Ponle un nombre.").max(80),
  tagline: z.string().trim().max(120).default(""),
  description: z.string().trim().max(2000).default(""),
  details: z.array(z.string().trim().min(1).max(160)).max(12).default([]),
  category: z.enum(["hoodies", "chamarras", "playeras", "abrigos"]),
  priceCents: z.number().int().positive("Escribe un precio mayor a 0."),
  compareAtCents: z.number().int().positive().nullable(),
  status: z.enum(["active", "paused", "draft"]),
  isNew: z.boolean(),
  colors: z
    .array(z.object({ name: z.string().trim().min(1, "Cada color necesita nombre.").max(40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }))
    .min(1, "Agrega al menos un color.")
    .max(12)
    .refine((cs) => new Set(cs.map((c) => c.name.toLowerCase())).size === cs.length, "Cada color necesita un nombre distinto."),
  sizes: z.array(size).min(1, "Elige al menos una talla."),
  stock: z.record(z.string(), z.number().int().min(0).max(9999)),
  images: z
    .array(z.object({ url: z.string().min(1).max(600), color: z.string().max(40).nullable(), storagePath: z.string().max(300).nullable().optional() }))
    .max(30),
});
export type ProductInput = z.infer<typeof productInput>;

export const popupInput = z.object({
  enabled: z.boolean(),
  title: z.string().trim().max(80),
  body: z.string().trim().max(240),
  ctaLabel: z.string().trim().max(40),
  ctaHref: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Usa una dirección de tu tienda (empieza con /) o una que empiece con https://"),
  imageUrl: z.string().trim().max(600),
  startsAt: z.string().max(40),
  endsAt: z.string().max(40),
  delaySeconds: z.number().int().min(0).max(120),
  frequency: z.enum(["once", "daily", "session"]),
});

export const settingsInput = z.object({
  whatsapp: z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .transform((s) => (s.length === 10 ? `52${s}` : s.length === 13 && s.startsWith("521") ? `52${s.slice(3)}` : s))
    .pipe(z.string().regex(/^52\d{10}$/, "Escribe un número de 10 dígitos.")),
  freeShippingFromCents: z.number().int().min(0).max(10_000_00),
  shippingCents: z.number().int().min(0).max(5_000_00),
  announcement: z.string().trim().max(120),
  popup: popupInput,
});
export type SettingsInput = z.infer<typeof settingsInput>;

export const shipInput = z.object({
  orderId: z.string().min(1),
  carrier: z.string().trim().min(2).max(40),
  tracking: z.string().trim().max(60),
});

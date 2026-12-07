import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { SEED_PRODUCTS } from "../catalog";
import { DEFAULT_SETTINGS, mergeSettings } from "../settings-defaults";
import type { Order, Product, StoreSettings } from "../types";
import demoOrders from "../demo-orders.json";

/**
 * Base de datos de archivo para probar en tu computadora sin Supabase.
 * Nunca se usa en producción: ahí todo vive en Supabase.
 */
export type LocalDB = {
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  onboarding: Record<string, string>;
};

const FILE = path.join(process.cwd(), ".data", "db.json");

/** Mueve las fechas de los pedidos de ejemplo para que el último sea de ayer. */
export function freshDemoOrders(): Order[] {
  const list = demoOrders as Order[];
  const last = Math.max(...list.map((o) => +new Date(o.createdAt)));
  const shift = Date.now() - 86_400_000 - last;
  const move = (iso?: string | null) => (iso ? new Date(+new Date(iso) + shift).toISOString() : iso ?? undefined);
  return list.map((o) => ({
    ...o,
    createdAt: move(o.createdAt)!,
    paidAt: move(o.paidAt) ?? undefined,
    shipment: o.shipment ? { ...o.shipment, shippedAt: move(o.shipment.shippedAt)!, deliveredAt: move(o.shipment.deliveredAt) ?? undefined } : null,
  }));
}

let queue: Promise<unknown> = Promise.resolve();

export async function readDB(): Promise<LocalDB> {
  try {
    const raw = JSON.parse(await fs.readFile(FILE, "utf8")) as Partial<LocalDB>;
    return {
      products: raw.products ?? structuredClone(SEED_PRODUCTS),
      orders: raw.orders ?? [],
      settings: mergeSettings(raw.settings),
      onboarding: raw.onboarding ?? {},
    };
  } catch {
    return {
      products: structuredClone(SEED_PRODUCTS).map((p, i) => ({ ...p, position: i })),
      orders: freshDemoOrders(),
      settings: structuredClone(DEFAULT_SETTINGS),
      onboarding: {},
    };
  }
}

/** Cambia la base en orden (una escritura a la vez) y devuelve lo que regrese `fn`. */
export function updateDB<T>(fn: (db: LocalDB) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDB();
    const out = await fn(db);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(db, null, 2));
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

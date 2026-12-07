import type { Order, Product } from "../types";
import { isPaid } from "./labels";

const DAY = 86_400_000;
const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((n, x) => n + f(x), 0);

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" });
const dayLabel = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });

export function salesBetween(orders: Order[], from: number, to: number) {
  return orders.filter((o) => isPaid(o) && +new Date(o.createdAt) >= from && +new Date(o.createdAt) < to);
}

export function kpis(orders: Order[], now = Date.now()) {
  const cur = salesBetween(orders, now - 30 * DAY, now + DAY);
  const prev = salesBetween(orders, now - 60 * DAY, now - 30 * DAY);
  const tot = sum(cur, (o) => o.totalCents);
  const ptot = sum(prev, (o) => o.totalCents);
  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
  return {
    sales: tot,
    salesDelta: delta(tot, ptot),
    orders: cur.length,
    ordersDelta: delta(cur.length, prev.length),
    ticket: cur.length ? tot / cur.length : 0,
    pieces: sum(cur, (o) => sum(o.items, (i) => i.qty)),
  };
}

export function dailySales(orders: Order[], days = 30, now = Date.now()) {
  const map = new Map<string, number>();
  for (const o of salesBetween(orders, now - days * DAY, now + DAY)) {
    const k = dayKey.format(new Date(o.createdAt));
    map.set(k, (map.get(k) ?? 0) + o.totalCents);
  }
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now - (days - 1 - i) * DAY);
    return { label: dayLabel.format(d), cents: map.get(dayKey.format(d)) ?? 0 };
  });
}

export function topProducts(orders: Order[], limit = 6) {
  const m = new Map<string, number>();
  for (const o of orders.filter(isPaid)) for (const i of o.items) m.set(i.productName, (m.get(i.productName) ?? 0) + i.qty);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, value]) => ({ label, value }));
}

export function salesByState(orders: Order[], limit = 6) {
  const m = new Map<string, number>();
  for (const o of orders.filter(isPaid)) m.set(o.shipping.state, (m.get(o.shipping.state) ?? 0) + o.totalCents);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, value]) => ({ label, value }));
}

export function lowStock(products: Product[], limit = 8) {
  return products
    .filter((p) => p.status === "active")
    .flatMap((p) => p.variants.filter((v) => v.stock <= 1).map((v) => ({ p, v })))
    .slice(0, limit);
}

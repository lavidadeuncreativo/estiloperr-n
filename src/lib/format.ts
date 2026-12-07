const mxn = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export function money(cents: number) {
  return mxn.format(Math.round(cents / 100));
}

export const FREE_SHIPPING_FROM_CENTS = 999_00;
export const SHIPPING_CENTS = 149_00;

export type ShippingRule = { freeShippingFromCents: number; shippingCents: number };

export function shippingFor(subtotalCents: number, rule: ShippingRule = { freeShippingFromCents: FREE_SHIPPING_FROM_CENTS, shippingCents: SHIPPING_CENTS }) {
  return subtotalCents >= rule.freeShippingFromCents || subtotalCents === 0 ? 0 : rule.shippingCents;
}

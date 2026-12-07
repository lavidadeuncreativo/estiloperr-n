"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useHydrated } from "@/lib/useHydrated";
import { cartSubtotal, useCart } from "@/store/cart";
import { money, shippingFor, type ShippingRule } from "@/lib/format";

const ESTADOS = [
  "Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua", "Ciudad de México", "Coahuila",
  "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero", "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit",
  "Nuevo León", "Oaxaca", "Puebla", "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas",
  "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas",
];

type Errors = Record<string, string>;

export function CheckoutForm({ rule }: { rule: ShippingRule }) {
  const lines = useCart((s) => s.lines);
  const mounted = useHydrated();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const subtotal = cartSubtotal(lines);
  const shipping = shippingFor(subtotal, rule);

  if (!mounted) return <div className="mt-12 h-96 animate-pulse rounded-[28px] bg-arena/50" />;

  if (lines.length === 0) {
    return (
      <div className="mt-12 rounded-[28px] bg-arena p-10">
        <p className="text-2xl font-bold">Tu carrito está vacío.</p>
        <p className="mt-2">Agrega algo para tu perro y regresa aquí para pagar.</p>
        <Link href="/tienda" className="btn btn-tinta mt-6">
          Ver la tienda
        </Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    setSending(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customer: { name: get("name"), email: get("email"), phone: get("phone") },
          shipping: { street: get("street"), colonia: get("colonia"), city: get("city"), state: get("state"), zip: get("zip"), notes: get("notes") || undefined },
          lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fields ?? {});
        setFormError(data.error ?? "Algo salió mal. Intenta de nuevo.");
        setSending(false);
        const first = Object.keys(data.fields ?? {})[0];
        if (first) document.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
        return;
      }
      window.location.href = data.url;
    } catch {
      setFormError("No hay conexión. Revisa tu internet e intenta de nuevo.");
      setSending(false);
    }
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> & { path: string }) => {
    const { path, ...rest } = props;
    const err = errors[path];
    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        <input id={name} name={name} data-field={path} aria-invalid={Boolean(err)} aria-describedby={err ? `${name}-err` : undefined} {...rest} />
        {err ? (
          <p id={`${name}-err`} className="error">
            {err}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
      <div className="grid content-start gap-10">
        <fieldset className="grid gap-4">
          <legend className="mb-4 font-display text-3xl font-bold">Tus datos</legend>
          {field("name", "Nombre completo", { path: "customer.name", autoComplete: "name", required: true })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("email", "Correo", { path: "customer.email", type: "email", autoComplete: "email", required: true })}
            {field("phone", "Celular (10 dígitos)", { path: "customer.phone", type: "tel", autoComplete: "tel-national", inputMode: "tel", required: true })}
          </div>
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-4 font-display text-3xl font-bold">¿A dónde lo mandamos?</legend>
          {field("street", "Calle y número", { path: "shipping.street", autoComplete: "address-line1", required: true })}
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            {field("colonia", "Colonia", { path: "shipping.colonia", autoComplete: "address-line2", required: true })}
            {field("zip", "Código postal", { path: "shipping.zip", autoComplete: "postal-code", inputMode: "numeric", maxLength: 5, required: true })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("city", "Ciudad o alcaldía", { path: "shipping.city", autoComplete: "address-level2", required: true })}
            <div className="field">
              <label htmlFor="state">Estado</label>
              <select id="state" name="state" data-field="shipping.state" defaultValue="" aria-invalid={Boolean(errors["shipping.state"])} autoComplete="address-level1" required>
                <option value="" disabled>
                  Elige tu estado
                </option>
                {ESTADOS.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
              {errors["shipping.state"] ? <p className="error">{errors["shipping.state"]}</p> : null}
            </div>
          </div>
          <div className="field">
            <label htmlFor="notes">Referencias para el repartidor (opcional)</label>
            <textarea id="notes" name="notes" rows={2} maxLength={240} placeholder="Portón verde, tocar fuerte porque el perro ladra" />
          </div>
        </fieldset>
      </div>

      <aside className="h-fit rounded-[32px] bg-white/70 p-6 lg:sticky lg:top-28" aria-label="Resumen del pedido">
        <h2 className="text-3xl font-bold">Tu pedido</h2>
        <ul className="mt-5 grid gap-4">
          {lines.map((l) => (
            <li key={l.variantId} className="grid grid-cols-[64px_1fr_auto] items-center gap-3">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-arena">
                <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />
              </div>
              <div>
                <p className="font-semibold leading-tight">{l.name}</p>
                <p className="text-sm text-tinta-soft">
                  {l.color}, {l.size} · {l.qty} {l.qty === 1 ? "pieza" : "piezas"}
                </p>
              </div>
              <p className="tabular-nums">{money(l.unitCents * l.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid gap-2 border-t border-tinta/10 pt-4 tabular-nums">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{money(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Envío</dt>
            <dd>{shipping === 0 ? "Gratis" : money(shipping)}</dd>
          </div>
          <div className="mt-2 flex justify-between text-2xl font-bold">
            <dt>Total</dt>
            <dd>{money(subtotal + shipping)}</dd>
          </div>
        </dl>
        {formError ? (
          <p role="alert" className="mt-4 rounded-2xl bg-rosa-soft p-3 text-sm font-semibold text-rosa-deep">
            {formError}
          </p>
        ) : null}
        <button type="submit" disabled={sending} className="btn btn-rosa mt-5 w-full text-lg">
          {sending ? "Abriendo Mercado Pago…" : `Pagar ${money(subtotal + shipping)}`}
        </button>
        <p className="mt-3 text-center text-sm text-tinta-soft">Te llevamos a Mercado Pago. Ahí eliges tarjeta, OXXO o meses.</p>
      </aside>
    </form>
  );
}

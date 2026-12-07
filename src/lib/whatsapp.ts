import { money } from "./format";

/** Liga de WhatsApp con el mensaje ya escrito. `number` va en formato 52 + 10 dígitos. */
export function waLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

type Line = { name: string; color: string; size: string; qty: number; unitCents: number };

export function waCartMessage(lines: Line[], dogName?: string) {
  const items = lines.map((l) => `• ${l.qty} × ${l.name}, ${l.color}, talla ${l.size} (${money(l.unitCents * l.qty)})`).join("\n");
  const total = money(lines.reduce((n, l) => n + l.unitCents * l.qty, 0));
  return `¡Hola Estilo Perrón! 🐾 Quiero hacer este pedido${dogName ? ` para ${dogName}` : ""}:\n\n${items}\n\nSubtotal: ${total}\n\n¿Me ayudan con el envío y la forma de pago?`;
}

export function waProductMessage(name: string, opts: { color?: string; size?: string; url?: string }) {
  const parts = [opts.color, opts.size ? `talla ${opts.size}` : ""].filter(Boolean).join(", ");
  return `¡Hola Estilo Perrón! 🐾 Me interesa ${name}${parts ? ` (${parts})` : ""}. ¿Me pueden cotizar con envío?${opts.url ? `\n${opts.url}` : ""}`;
}

export function waGeneralMessage() {
  return "¡Hola Estilo Perrón! 🐾 Tengo una duda sobre tallas y pedidos.";
}

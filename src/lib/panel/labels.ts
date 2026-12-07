import type { Order, ProductStatus } from "../types";

export const PRODUCT_STATUS: Record<ProductStatus, string> = { active: "Visible", paused: "Pausado", draft: "Borrador" };

export type OrderStage = "pendiente" | "porEnviar" | "enviado" | "entregado" | "cancelado" | "rechazado";

export function stageOf(o: Order): OrderStage {
  if (o.status === "cancelled") return "cancelado";
  if (o.status === "failed") return "rechazado";
  if (o.status === "pending") return "pendiente";
  if (o.fulfillment === "delivered") return "entregado";
  if (o.fulfillment === "shipped") return "enviado";
  return "porEnviar";
}

export const STAGE_LABEL: Record<OrderStage, string> = {
  pendiente: "Sin pagar",
  porEnviar: "Por enviar",
  enviado: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
  rechazado: "Pago rechazado",
};

/** Clase de color de la etiqueta de estado (usa las de panel.css). */
export const STAGE_CLASS: Record<OrderStage, string> = {
  pendiente: "st-pendiente",
  porEnviar: "st-pagado",
  enviado: "st-enviado",
  entregado: "st-entregado",
  cancelado: "st-cancelado",
  rechazado: "st-cancelado",
};

export const isPaid = (o: Order) => o.status === "paid";

const dateFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
const dateTimeFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Mexico_City" });
export const fdate = (iso: string) => dateFmt.format(new Date(iso));
export const fdatetime = (iso: string) => dateTimeFmt.format(new Date(iso));

"use server";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { hasMercadoPago } from "@/lib/mercadopago";
import { markPaid } from "@/lib/orders";

/** Solo existe en modo demo (sin llaves de Mercado Pago): simula que el pago se aprobó. */
export async function simulatePayment(orderId: string) {
  if (hasMercadoPago()) throw new Error("El modo demo está apagado porque Mercado Pago ya está conectado.");
  await markPaid(orderId, `demo-${Date.now()}`, "approved");
  revalidateTag("products", "max");
  redirect(`/pedido/${orderId}`);
}

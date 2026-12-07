import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { getSettings } from "@/lib/settings";
import { waGeneralMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Términos de compra" };

export default async function TerminosPage() {
  const wa = waLink((await getSettings()).whatsapp, waGeneralMessage());
  return (
    <TextPage title="Términos de compra" updated="diciembre de 2026">
      <h2>Precios y pagos</h2>
      <p>Todos los precios están en pesos mexicanos e incluyen IVA. El pedido se confirma cuando Mercado Pago aprueba el pago. Si pagas en OXXO, apartamos tu pedido 48 horas.</p>
      <h2>Disponibilidad</h2>
      <p>Las existencias se actualizan en tiempo real. Si por algún error vendemos una prenda agotada, te avisamos y te ofrecemos cambio o reembolso completo.</p>
      <h2>Envíos y cambios</h2>
      <p>
        Los tiempos de envío, el costo y la política de cambio de talla están en <Link href="/ayuda#envios">Envíos y cambios</Link>.
      </p>
      <h2>Fotos</h2>
      <p>Cuidamos que los colores de las fotos se parezcan lo más posible a la prenda real, pero pueden variar un poco según tu pantalla.</p>
      <h2>Contacto</h2>
      <p>
        Para cualquier aclaración escríbenos por{" "}
        <a href={wa} target="_blank" rel="noopener">
          WhatsApp
        </a>
        .
      </p>
    </TextPage>
  );
}

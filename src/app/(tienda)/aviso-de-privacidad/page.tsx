import type { Metadata } from "next";
import { TextPage } from "@/components/TextPage";
import { getSettings } from "@/lib/settings";
import { waGeneralMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default async function AvisoPage() {
  const wa = waLink((await getSettings()).whatsapp, waGeneralMessage());
  return (
    <TextPage title="Aviso de privacidad" updated="diciembre de 2026">
      <p>
        Estilo Perrón (“nosotros”) es responsable del uso y protección de tus datos personales, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares. Para cualquier tema de privacidad escríbenos por{" "}
        <a href={wa} target="_blank" rel="noopener">WhatsApp</a>.
      </p>

      <h2>Qué datos pedimos</h2>
      <ul>
        <li>Nombre, correo y teléfono, para avisarte de tu pedido.</li>
        <li>Dirección de entrega, para mandarte tu paquete.</li>
        <li>Si lo usas, el nombre y las medidas de tu perro, para recomendarte la talla.</li>
      </ul>
      <p>No pedimos ni guardamos datos de tarjetas. El pago lo procesa Mercado Pago en su propia plataforma.</p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Procesar, enviar y darle seguimiento a tu compra.</li>
        <li>Atender cambios, dudas y aclaraciones.</li>
        <li>Facturar, si nos lo pides.</li>
      </ul>
      <p>Solo si nos das permiso te mandaremos promociones. Puedes pedir que dejemos de hacerlo cuando quieras.</p>

      <h2>Con quién los compartimos</h2>
      <p>
        Con Mercado Pago, para cobrar, y con la paquetería que entrega tu pedido. Guardamos la información en servicios de nube con acceso restringido. No vendemos tus datos a nadie.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedir acceso, corrección, cancelación u oposición al uso de tus datos (derechos ARCO), o retirar tu consentimiento, escribiéndonos por{" "}
        <a href={wa} target="_blank" rel="noopener">WhatsApp</a> con tu nombre y el detalle de lo que pides. Te contestamos en un máximo de 20 días hábiles.
      </p>

      <h2>Cookies</h2>
      <p>Usamos almacenamiento del navegador para recordar tu carrito y la talla de tu perro. No usamos cookies de publicidad.</p>

      <h2>Cambios a este aviso</h2>
      <p>Si cambia algo, lo publicamos en esta página con su fecha.</p>
    </TextPage>
  );
}

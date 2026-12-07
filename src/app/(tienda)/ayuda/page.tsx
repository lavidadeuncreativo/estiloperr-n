import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { waGeneralMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Ayuda, envíos y cambios",
  description: "Tallas, envíos a todo México, cambios de talla y formas de pago en Estilo Perrón.",
};

export default async function AyudaPage() {
  const s = await getSettings();
  const wa = waLink(s.whatsapp, waGeneralMessage());
  const faqs = [
    {
      q: "¿Cómo sé qué talla es mi perro?",
      a: (
        <>
          Mide el largo de su espalda, del cuello al nacimiento de la cola, y el contorno de su pecho detrás de las patas delanteras. Con eso nuestra{" "}
          <Link href="/#talla">guía de tallas</Link> te dice cuál le queda. Si queda entre dos, elige la más grande.
        </>
      ),
    },
    {
      q: "¿Puedo pedir por WhatsApp?",
      a: (
        <>
          Sí. Desde el carrito toca “Prefiero pedir por WhatsApp” y te abrimos el chat con tu pedido ya escrito. También puedes{" "}
          <a href={wa} target="_blank" rel="noopener">escribirnos directo</a> para cotizar.
        </>
      ),
    },
    { q: "¿Cómo puedo pagar?", a: <>Con tarjeta de crédito o débito, en efectivo en OXXO o a meses sin intereses, todo con Mercado Pago. Nosotros nunca vemos ni guardamos los datos de tu tarjeta.</> },
    { q: "¿Puedo lavar la ropa en lavadora?", a: <>Sí, en ciclo delicado con agua fría y volteada al revés. Sécala a la sombra para que no pierda color.</> },
  ];

  return (
    <TextPage title="¿En qué te ayudamos?" intro="Lo que más nos preguntan. Si no está aquí, escríbenos y te contesta una persona.">
      {faqs.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}

      <h2 id="envios">Envíos</h2>
      <p>
        Enviamos a todo México con paquetería. Tu pedido sale en 24 a 48 horas hábiles después de que se confirma el pago, y te mandamos el número de guía para que lo sigas.
      </p>
      <ul>
        <li>Envío gratis en compras desde {money(s.freeShippingFromCents)}.</li>
        <li>En compras menores el envío cuesta {money(s.shippingCents)}.</li>
        <li>La entrega tarda de 2 a 6 días hábiles según tu ciudad.</li>
      </ul>

      <h2 id="cambios">Cambios de talla</h2>
      <p>
        Si no le quedó, tienes 30 días desde que lo recibes para cambiarlo por otra talla sin costo. La prenda debe estar sin uso, sin lavar y con su etiqueta. Escríbenos por{" "}
        <a href={wa} target="_blank" rel="noopener">WhatsApp</a> con tu número de pedido y te decimos cómo mandarla.
      </p>
      <p>Si la talla que necesitas se agotó, te devolvemos tu dinero por el mismo medio con el que pagaste.</p>
    </TextPage>
  );
}

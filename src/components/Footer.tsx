import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { waGeneralMessage, waLink } from "@/lib/whatsapp";
import { Wordmark } from "./Wordmark";

export async function Footer() {
  const settings = await getSettings();
  return (
    <footer className="overflow-hidden bg-tinta text-hueso">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-10 pt-20 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-10">
        <div className="max-w-sm">
          <p className="font-display text-3xl font-bold leading-tight [font-variation-settings:'wdth'_80]">
            Hecho en México para perros que no pasan desapercibidos.
          </p>
          <p className="mt-4 text-hueso/70">¿Dudas con la talla o con tu pedido? Escríbenos y te contesta una persona, no un bot.</p>
        </div>
        <nav aria-label="Tienda" className="grid content-start gap-2">
          <p className="mb-2 text-sm text-hueso/55">Tienda</p>
          <Link href="/tienda" className="hover:text-rosa-soft">Todo</Link>
          <Link href="/tienda?c=hoodies" className="hover:text-rosa-soft">Hoodies</Link>
          <Link href="/tienda?c=chamarras" className="hover:text-rosa-soft">Chamarras y chalecos</Link>
          <Link href="/tienda?c=playeras" className="hover:text-rosa-soft">Playeras</Link>
          <Link href="/#talla" className="hover:text-rosa-soft">Guía de tallas</Link>
        </nav>
        <div className="grid content-start gap-2">
          <p className="mb-2 text-sm text-hueso/55">Platica con nosotros</p>
          <a href={waLink(settings.whatsapp, waGeneralMessage())} target="_blank" className="hover:text-rosa-soft" rel="noopener">WhatsApp</a>
          <a href="https://instagram.com/estiloperron" className="hover:text-rosa-soft" rel="noopener">Instagram</a>
          <a href="mailto:hola@estiloperron.com" className="hover:text-rosa-soft">hola@estiloperron.com</a>
        </div>
        <nav aria-label="Ayuda" className="grid content-start gap-2">
          <p className="mb-2 text-sm text-hueso/55">Ayuda</p>
          <Link href="/ayuda" className="hover:text-rosa-soft">Preguntas frecuentes</Link>
          <Link href="/ayuda#envios" className="hover:text-rosa-soft">Envíos y cambios</Link>
          <Link href="/aviso-de-privacidad" className="hover:text-rosa-soft">Aviso de privacidad</Link>
          <Link href="/terminos" className="hover:text-rosa-soft">Términos de compra</Link>
        </nav>
      </div>
      <div className="mx-auto max-w-[1440px] px-5 md:px-10" aria-hidden="true">
        <Wordmark className="block translate-y-[16%] text-[24.5vw] text-hueso 2xl:text-[350px]" />
      </div>
    </footer>
  );
}

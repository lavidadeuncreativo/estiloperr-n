import { getSettings } from "@/lib/settings";
import { waGeneralMessage, waLink } from "@/lib/whatsapp";
import { CartDrawer } from "./CartDrawer";
import { StorePopup } from "./StorePopup";
import { WhatsAppIcon } from "./WhatsAppIcon";

/** Lo que flota sobre la tienda: carrito, popup de la dueña y el botón de WhatsApp. */
export async function StoreExtras() {
  const settings = await getSettings();
  return (
    <>
      <CartDrawer whatsapp={settings.whatsapp} freeShippingFromCents={settings.freeShippingFromCents} />
      <StorePopup popup={settings.popup} />
      <a
        href={waLink(settings.whatsapp, waGeneralMessage())}
        target="_blank"
        rel="noopener"
        className="wa-float fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#1f9d55] text-white shadow-[0_10px_30px_-8px_rgb(31_157_85/0.7)] transition-transform duration-300 ease-[var(--ease-brinco)] hover:scale-110 active:scale-95"
        aria-label="Escríbenos por WhatsApp"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    </>
  );
}

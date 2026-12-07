import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { listAllProducts, readSettingsFresh } from "@/lib/panel/repo";
import { PanelLoading } from "@/components/panel/Loading";
import { StoreSettingsForm } from "@/components/panel/StoreSettingsForm";
import { PasswordForm } from "@/components/panel/PasswordForm";

export const metadata = { title: "Mi tienda" };

export default function TiendaPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Tienda />
    </Suspense>
  );
}

async function Tienda() {
  await requireStaff();
  const [settings, products] = await Promise.all([readSettingsFresh(), listAllProducts()]);
  const photos = [...new Set(products.flatMap((p) => p.images.slice(0, 2).map((i) => i.url)))].slice(0, 24);
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Mi tienda</h1>
          <p className="muted mt-1">Lo que tus clientes ven y cómo te contactan. Los cambios salen en la tienda en menos de un minuto.</p>
        </div>
      </div>
      <StoreSettingsForm initial={settings} photos={photos} />
      <PasswordForm />
    </>
  );
}

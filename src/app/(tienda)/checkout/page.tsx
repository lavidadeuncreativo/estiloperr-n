import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Pagar", robots: { index: false } };

export default async function CheckoutPage() {
  const settings = await getSettings();
  return (
    <div className="px-5 pb-28 pt-28 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1200px]">
        <h1 className="text-6xl font-extrabold md:text-8xl">Ya casi es suyo</h1>
        <p className="mt-4 max-w-[52ch] text-lg">
          Dinos a dónde lo mandamos. Al final te llevamos a Mercado Pago para pagar seguro.
        </p>
        <CheckoutForm rule={settings} />
      </div>
    </div>
  );
}

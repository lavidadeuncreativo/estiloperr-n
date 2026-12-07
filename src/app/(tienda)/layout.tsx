import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SmoothScroll } from "@/components/SmoothScroll";
import { StoreExtras } from "@/components/StoreExtras";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-tinta focus:px-4 focus:py-2 focus:text-hueso">
        Ir al contenido
      </a>
      <SmoothScroll />
      <Header />
      <main id="contenido">{children}</main>
      <Suspense>
        <Footer />
      </Suspense>
      <Suspense>
        <StoreExtras />
      </Suspense>
    </>
  );
}

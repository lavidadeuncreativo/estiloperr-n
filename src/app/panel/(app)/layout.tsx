import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/Wordmark";
import { Links, SideNav } from "@/components/panel/SideNav";
import { Icon } from "@/components/panel/icons";
import { Toaster } from "@/components/panel/Toaster";
import { signOut } from "../actions";
import { getStaff } from "@/lib/auth";
import { demoAuthEnabled } from "@/lib/auth";

async function Who() {
  const staff = await getStaff();
  return <p className="who">{staff ? `Hola, ${staff.name}` : "Panel de la tienda"}</p>;
}

export default function PanelApp({ children }: { children: React.ReactNode }) {
  return (
    <Toaster>
      <div className="pnl">
        <nav className="side" aria-label="Panel">
          <Link className="logo" href="/panel" aria-label="Estilo Perrón, resumen del panel">
            <Wordmark />
          </Link>
          <Suspense fallback={<p className="who">Panel de la tienda</p>}>
            <Who />
          </Suspense>
          <Suspense fallback={<Links />}>
            <SideNav />
          </Suspense>
          <div className="bottom">
            <Link href="/" target="_blank" data-tour="ver">
              <Icon name="ver" />
              Ver mi tienda
            </Link>
            <form action={signOut}>
              <button className="salir flex w-full items-center gap-[.7rem] rounded-[14px] px-[.9rem] py-[.7rem] text-left text-hueso/60 hover:bg-hueso/10 hover:text-hueso">
                <Icon name="salir" />
                Salir
              </button>
            </form>
          </div>
        </nav>
        <main className="pmain">
          {demoAuthEnabled() ? <p className="aviso mb-4">Modo de prueba local: los cambios se guardan en .data/db.json de esta computadora.</p> : null}
          {children}
        </main>
      </div>
    </Toaster>
  );
}

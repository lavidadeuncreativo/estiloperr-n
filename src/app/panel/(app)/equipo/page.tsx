import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/admin";
import { listTeam } from "@/lib/panel/team";
import { PanelLoading } from "@/components/panel/Loading";
import { TeamPanel } from "@/components/panel/TeamPanel";

export const metadata = { title: "Equipo" };

export default function EquipoPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Equipo />
    </Suspense>
  );
}

async function Equipo() {
  const staff = await requireStaff();
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Equipo</h1>
          <p className="muted mt-1">Solo los correos de esta lista pueden crear cuenta y entrar a tu panel.</p>
        </div>
      </div>
      {hasSupabase() ? (
        <TeamPanel team={await listTeam()} canManage={staff.role === "owner"} me={staff.email.toLowerCase()} signupUrl={`${site}/panel/registro`} />
      ) : (
        <p className="aviso">El equipo se maneja cuando la tienda está conectada a Supabase. En el modo de prueba solo entras tú.</p>
      )}
    </>
  );
}

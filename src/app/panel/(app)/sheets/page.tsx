import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/admin";
import { sheetsStatus } from "@/lib/panel/sheets";
import { PanelLoading } from "@/components/panel/Loading";
import { SheetsConnect } from "@/components/panel/SheetsConnect";

export const metadata = { title: "Google Sheets" };

export default function SheetsPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Sheets />
    </Suspense>
  );
}

async function Sheets() {
  const staff = await requireStaff();
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Google Sheets</h1>
          <p className="muted mt-1">
            Ten tu inventario y tus pedidos en un Google Sheet. Si cambias precio, stock o si se ve un producto ahí, se cambia en tu tienda.
          </p>
        </div>
      </div>
      {hasSupabase() ? (
        <SheetsConnect status={await sheetsStatus()} canManage={staff.role === "owner"} />
      ) : (
        <p className="aviso">Google Sheets funciona cuando la tienda está conectada a Supabase.</p>
      )}
    </>
  );
}

import { demoAuthEnabled } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/admin";
import { Wordmark } from "@/components/Wordmark";
import { LoginForm } from "@/components/panel/LoginForm";

export default function EntrarPage() {
  const demo = demoAuthEnabled();
  return (
    <main className="login">
      <div className="card">
        <Wordmark className="text-[2.6rem] text-tinta" />
        <h1 className="mt-6 text-4xl font-extrabold">Entra a tu panel</h1>
        <p className="muted mt-2">Aquí manejas productos, pedidos, envíos y tu tienda.</p>
        {hasSupabase() || demo ? (
          <LoginForm demo={demo} />
        ) : (
          <p className="alerta mt-6">El panel todavía no está conectado a la base de datos. Revisa las variables de Supabase.</p>
        )}
      </div>
    </main>
  );
}

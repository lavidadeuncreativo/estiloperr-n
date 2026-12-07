import Link from "next/link";
import { hasSupabase } from "@/lib/supabase/admin";
import { Wordmark } from "@/components/Wordmark";
import { RegisterForm } from "@/components/panel/RegisterForm";

export const metadata = { title: "Crear cuenta" };

export default function RegistroPage() {
  return (
    <main className="login">
      <div className="card">
        <Wordmark className="text-[2.6rem] text-tinta" />
        <h1 className="mt-6 text-4xl font-extrabold">Crea tu cuenta</h1>
        <p className="muted mt-2">Solo para personas que la dueña de la tienda invitó a su equipo.</p>
        {hasSupabase() ? (
          <RegisterForm />
        ) : (
          <p className="alerta mt-6">Crear cuenta funciona cuando la tienda está conectada a Supabase.</p>
        )}
        <p className="mt-6 text-center text-sm">
          ¿Ya tienes cuenta?{" "}
          <Link href="/panel/entrar" className="font-semibold underline underline-offset-4">
            Entra aquí
          </Link>
        </p>
      </div>
    </main>
  );
}

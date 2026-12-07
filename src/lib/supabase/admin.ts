import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** ¿Ya está conectada la base de datos? Si no, la tienda corre con el catálogo de ejemplo. */
export function hasSupabase() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let publicClient: SupabaseClient | null = null;
/** Cliente de solo lectura para el catálogo público (respeta los permisos RLS). */
export function supabasePublic() {
  publicClient ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  return publicClient;
}

let adminClient: SupabaseClient | null = null;
/** Cliente con llave de servicio. Solo en el servidor: crea pedidos y confirma pagos. */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY para guardar pedidos.");
  adminClient ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
  return adminClient;
}

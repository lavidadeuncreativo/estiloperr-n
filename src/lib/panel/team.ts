import "server-only";
import { hasSupabase, supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseUser } from "@/lib/supabase/server";

export type Invite = { email: string; name: string; role: "owner" | "staff"; acceptedAt: string | null; createdAt: string };

/** Personas con permiso de entrar al panel. Lo filtra RLS: solo el staff puede leerlo. */
export async function listTeam(): Promise<Invite[]> {
  if (!hasSupabase()) return [];
  const db = await supabaseUser();
  const { data, error } = await db
    .from("staff_invites")
    .select("email, full_name, role, accepted_at, created_at")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    email: r.email,
    name: r.full_name ?? "",
    role: r.role === "owner" ? "owner" : "staff",
    acceptedAt: r.accepted_at,
    createdAt: r.created_at,
  }));
}

/** RLS deja invitar solo a la dueña, y solo con rol de equipo. */
export async function addInvite(email: string, name: string, invitedBy: string) {
  const db = await supabaseUser();
  const { error } = await db.from("staff_invites").insert({ email, full_name: name || null, role: "staff", invited_by: invitedBy });
  if (error) throw new Error(error.code === "23505" ? "Ese correo ya está en tu equipo." : error.message);
}

export async function removeInvite(email: string) {
  const db = await supabaseUser();
  const { error, count } = await db.from("staff_invites").delete({ count: "exact" }).eq("email", email);
  if (error) throw new Error(error.message);
  if (!count) throw new Error("No se pudo quitar. Las cuentas de dueña no se quitan desde aquí.");
}

/** Para crear cuenta: ¿este correo tiene invitación? Usa la llave de servicio, solo en el servidor. */
export async function findInvite(email: string) {
  const { data, error } = await supabaseAdmin().from("staff_invites").select("email, accepted_at").eq("email", email).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createInvitedUser(email: string, password: string) {
  const { error } = await supabaseAdmin().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (error.code === "email_exists" || error.status === 422) throw new Error("exists");
    if (error.code === "weak_password") throw new Error("weak");
    throw new Error(error.message);
  }
}

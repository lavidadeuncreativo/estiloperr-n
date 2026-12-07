import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasSupabase } from "./supabase/admin";
import { supabaseUser } from "./supabase/server";

export type Staff = { id: string; name: string; email: string; role: "owner" | "staff"; onboarding: Record<string, string> };

/** Modo demo: solo en tu computadora, sin Supabase, con la contraseña de PANEL_DEMO_PASSWORD. */
export function demoAuthEnabled() {
  return !hasSupabase() && process.env.NODE_ENV !== "production" && Boolean(process.env.PANEL_DEMO_PASSWORD);
}
export const DEMO_COOKIE = "ep-panel-demo";

function demoToken() {
  return createHmac("sha256", process.env.PANEL_DEMO_PASSWORD!).update("panel-demo-v1").digest("hex");
}
export function checkDemoPassword(pass: string) {
  const a = Buffer.from(createHmac("sha256", "cmp").update(pass).digest("hex"));
  const b = Buffer.from(createHmac("sha256", "cmp").update(process.env.PANEL_DEMO_PASSWORD ?? "").digest("hex"));
  return timingSafeEqual(a, b);
}
export function demoCookieValue() {
  return demoToken();
}

/** Quién está en el panel, o null. Revisa la sesión en el servidor, nunca confía en el navegador. */
export async function getStaff(): Promise<Staff | null> {
  if (demoAuthEnabled()) {
    const c = (await cookies()).get(DEMO_COOKIE)?.value;
    if (!c || c !== demoToken()) return null;
    const { readDB } = await import("./db/local");
    return { id: "demo", name: "Dueña", email: "demo@local", role: "owner", onboarding: (await readDB()).onboarding };
  }
  if (!hasSupabase()) return null;
  const db = await supabaseUser();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await db.from("profiles").select("full_name, role, onboarding").eq("id", data.user.id).maybeSingle();
  if (!profile) return null;
  return {
    id: data.user.id,
    name: profile.full_name || data.user.email?.split("@")[0] || "",
    email: data.user.email ?? "",
    role: profile.role === "owner" ? "owner" : "staff",
    onboarding: (profile.onboarding as Record<string, string>) ?? {},
  };
}

export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/panel/entrar");
  return staff;
}

"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { checkDemoPassword, DEMO_COOKIE, demoAuthEnabled, demoCookieValue, getStaff } from "@/lib/auth";
import * as repo from "@/lib/panel/repo";
import { productInput, settingsInput, shipInput } from "@/lib/panel/schema";
import { hasSupabase } from "@/lib/supabase/admin";
import { GUIDE, type GuideKey } from "@/lib/panel/guide";
import { supabaseUser } from "@/lib/supabase/server";
import * as team from "@/lib/panel/team";
import { clearSheetsToken, createSheetsToken } from "@/lib/panel/sheets";
import { buildSheetsScript } from "@/lib/panel/sheets-script";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

/** Cada acción revisa la sesión por su cuenta: no basta con que la página esté protegida. */
async function staffOrFail() {
  const staff = await getStaff();
  if (!staff) throw new Error("Tu sesión terminó. Vuelve a entrar.");
  return staff;
}

async function guard(fn: () => Promise<Result | void>): Promise<Result> {
  try {
    await staffOrFail();
    return (await fn()) ?? { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { ok: false, error: msg.startsWith("Tu sesión") ? msg : "No se pudo guardar. Revisa tu conexión e intenta de nuevo." };
  }
}

// ---------- entrar y salir ----------

const loginInput = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });

export async function signIn(_: unknown, form: FormData): Promise<{ error: string } | undefined> {
  const parsed = loginInput.safeParse({ email: form.get("email") ?? "demo@estiloperron.com", password: form.get("password") });
  if (!parsed.success) return { error: "Escribe tu correo y tu contraseña." };

  if (demoAuthEnabled()) {
    if (!checkDemoPassword(parsed.data.password)) return { error: "Esa contraseña no es. Intenta otra vez." };
    (await cookies()).set(DEMO_COOKIE, demoCookieValue(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
    redirect("/panel");
  }
  if (!hasSupabase()) return { error: "El panel todavía no está conectado a la base de datos." };

  const db = await supabaseUser();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "Ese correo o esa contraseña no coinciden." };
  if (!(await getStaff())) {
    await db.auth.signOut();
    return { error: "Esta cuenta no tiene acceso al panel." };
  }
  redirect("/panel");
}

export async function signOut() {
  if (hasSupabase()) await (await supabaseUser()).auth.signOut();
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/panel/entrar");
}

const passwordInput = z
  .object({ password: z.string().min(10, "Usa al menos 10 caracteres.").max(200), confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "Las dos contraseñas no coinciden." });

export async function changePasswordAction(_: unknown, form: FormData): Promise<{ ok?: boolean; error?: string } | undefined> {
  const parsed = passwordInput.safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Revisa la contraseña." };
  if (!(await getStaff())) return { error: "Tu sesión terminó. Vuelve a entrar." };
  if (!hasSupabase()) return { error: "En el modo de prueba la contraseña se cambia en .env.local." };
  const { error } = await (await supabaseUser()).auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.code === "same_password" ? "Esa ya es tu contraseña. Elige otra." : "No se pudo cambiar. Intenta de nuevo." };
  return { ok: true };
}

// ---------- crear cuenta (solo correos invitados) ----------

const signUpInput = z
  .object({
    email: z.string().trim().toLowerCase().email("Escribe un correo válido.").max(200),
    password: z.string().min(10, "Usa al menos 10 caracteres.").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Las dos contraseñas no coinciden." });

export async function signUpAction(_: unknown, form: FormData): Promise<{ error: string } | undefined> {
  const parsed = signUpInput.safeParse({ email: form.get("email"), password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  if (!hasSupabase()) return { error: "El panel todavía no está conectado a la base de datos." };
  const { email, password } = parsed.data;
  try {
    const invite = await team.findInvite(email);
    if (!invite) return { error: "Ese correo no tiene invitación. Pídele a la dueña de la tienda que te agregue en Equipo." };
    if (invite.accepted_at) return { error: "Ese correo ya tiene cuenta. Entra con tu contraseña." };
    await team.createInvitedUser(email, password);
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (m === "exists") return { error: "Ese correo ya tiene cuenta. Entra con tu contraseña." };
    if (m === "weak") return { error: "Esa contraseña es muy fácil. Usa una más larga o con números y símbolos." };
    return { error: "No se pudo crear la cuenta. Intenta de nuevo en un momento." };
  }
  const db = await supabaseUser();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { error: "Tu cuenta quedó lista. Entra con tu correo y contraseña." };
  redirect("/panel");
}

// ---------- equipo ----------

const inviteInput = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido.").max(200),
  name: z.string().trim().max(80).optional().default(""),
});

export async function inviteAction(raw: unknown): Promise<Result> {
  const parsed = inviteInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa el correo." };
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  if (staff.role !== "owner") return { ok: false, error: "Solo la dueña puede invitar personas." };
  try {
    await team.addInvite(parsed.data.email, parsed.data.name, staff.id);
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { ok: false, error: m.startsWith("Ese correo") ? m : "No se pudo invitar. Intenta de nuevo." };
  }
  refresh();
  return { ok: true };
}

export async function removeInviteAction(email: string): Promise<Result> {
  const parsed = z.string().trim().toLowerCase().email().safeParse(email);
  if (!parsed.success) return { ok: false, error: "Correo no válido." };
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  if (staff.role !== "owner") return { ok: false, error: "Solo la dueña puede quitar personas." };
  if (parsed.data === staff.email.toLowerCase()) return { ok: false, error: "No te puedes quitar a ti misma." };
  try {
    await team.removeInvite(parsed.data);
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { ok: false, error: m.startsWith("No se pudo quitar") ? m : "No se pudo quitar. Intenta de nuevo." };
  }
  refresh();
  return { ok: true };
}

// ---------- Google Sheets ----------

/** Crea la llave del Sheet y regresa el código listo para pegar. La llave solo se muestra esta vez. */
export async function connectSheetsAction(): Promise<{ ok: true; script: string } | { ok: false; error: string }> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  if (staff.role !== "owner") return { ok: false, error: "Solo la dueña puede conectar Google Sheets." };
  if (!hasSupabase()) return { ok: false, error: "Google Sheets funciona cuando la tienda está conectada a Supabase." };
  try {
    const token = await createSheetsToken(staff.id);
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.estiloperron.com").replace(/\/$/, "");
    refresh();
    return { ok: true, script: buildSheetsScript(`${site}/api/sheets`, token) };
  } catch {
    return { ok: false, error: "No se pudo crear la conexión. Intenta de nuevo." };
  }
}

export async function disconnectSheetsAction(): Promise<Result> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  if (staff.role !== "owner") return { ok: false, error: "Solo la dueña puede desconectar Google Sheets." };
  try {
    await clearSheetsToken();
  } catch {
    return { ok: false, error: "No se pudo desconectar. Intenta de nuevo." };
  }
  refresh();
  return { ok: true };
}

// ---------- productos ----------

export async function saveProductAction(raw: unknown): Promise<Result> {
  const parsed = productInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  let id = "";
  const res = await guard(async () => {
    id = (await repo.saveProduct(parsed.data)).id;
  });
  if (!res.ok) return res;
  updateTag("products");
  return { ok: true, id };
}

const idsInput = z.array(z.string().min(1).max(64)).min(1).max(500);

export async function setStatusAction(ids: string[], status: "active" | "paused" | "draft"): Promise<Result> {
  const parsed = idsInput.safeParse(ids);
  if (!parsed.success || !["active", "paused", "draft"].includes(status)) return { ok: false, error: "Elige al menos un producto." };
  const res = await guard(() => repo.setProductsStatus(parsed.data, status));
  if (res.ok) {
    updateTag("products");
    refresh();
  }
  return res;
}

export async function deleteProductsAction(ids: string[]): Promise<Result> {
  const parsed = idsInput.safeParse(ids);
  if (!parsed.success) return { ok: false, error: "Elige al menos un producto." };
  const res = await guard(() => repo.deleteProducts(parsed.data));
  if (res.ok) {
    updateTag("products");
    refresh();
  }
  return res;
}

export async function moveProductAction(id: string, dir: -1 | 1): Promise<Result> {
  if (typeof id !== "string" || (dir !== 1 && dir !== -1)) return { ok: false, error: "Movimiento no válido." };
  const res = await guard(() => repo.moveProduct(id, dir));
  if (res.ok) {
    updateTag("products");
    refresh();
  }
  return res;
}

const MAX_PHOTO = 4 * 1024 * 1024;
export async function uploadPhotoAction(form: FormData): Promise<{ ok: true; url: string; storagePath: string | null } | { ok: false; error: string }> {
  try {
    await staffOrFail();
    const file = form.get("file");
    if (!(file instanceof File) || !["image/jpeg", "image/webp", "image/png"].includes(file.type)) return { ok: false, error: "Ese archivo no es una foto." };
    if (file.size > MAX_PHOTO) return { ok: false, error: "La foto pesa mucho. Intenta con otra." };
    return { ok: true, ...(await repo.uploadImage(file)) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { ok: false, error: msg.startsWith("Tu sesión") ? msg : "No se pudo subir la foto. Intenta de nuevo." };
  }
}

export async function loadSampleCatalogAction(): Promise<Result> {
  const res = await guard(() => repo.loadSampleCatalog());
  if (res.ok) {
    updateTag("products");
    refresh();
  }
  return res;
}

// ---------- pedidos ----------

export async function markPaidAction(orderId: string): Promise<Result> {
  const res = await guard(() => repo.updateOrder(String(orderId), { status: "paid" }));
  if (res.ok) {
    updateTag("products");
    refresh();
  }
  return res;
}

export async function cancelOrderAction(orderId: string): Promise<Result> {
  const res = await guard(() => repo.updateOrder(String(orderId), { status: "cancelled" }));
  if (res.ok) refresh();
  return res;
}

export async function shipOrderAction(raw: unknown): Promise<Result> {
  const parsed = shipInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Elige la paquetería." };
  const res = await guard(() => repo.updateOrder(parsed.data.orderId, { fulfillment: "shipped", carrier: parsed.data.carrier, tracking: parsed.data.tracking }));
  if (res.ok) refresh();
  return res;
}

export async function deliveredAction(orderId: string): Promise<Result> {
  const res = await guard(() => repo.updateOrder(String(orderId), { fulfillment: "delivered" }));
  if (res.ok) refresh();
  return res;
}

export async function loadDemoOrdersAction(): Promise<Result> {
  const res = await guard(() => repo.loadDemoOrders());
  if (res.ok) refresh();
  return res;
}

export async function clearDemoOrdersAction(): Promise<Result> {
  const res = await guard(() => repo.clearDemoOrders());
  if (res.ok) refresh();
  return res;
}

// ---------- ajustes ----------

export async function saveSettingsAction(raw: unknown): Promise<Result> {
  const parsed = settingsInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const res = await guard(async () => {
    const prev = await repo.readSettingsFresh();
    const popupChanged = JSON.stringify({ ...prev.popup, version: "" }) !== JSON.stringify({ ...parsed.data.popup, version: "" });
    await repo.saveSettings({
      ...parsed.data,
      popup: { ...parsed.data.popup, version: popupChanged ? String(Date.now()) : prev.popup.version },
    });
  });
  if (res.ok) {
    updateTag("settings");
    refresh();
  }
  return res;
}

const guideKey = z.enum(GUIDE.map((g) => g.key) as [GuideKey, ...GuideKey[]]);
export async function markGuideAction(key: string): Promise<Result> {
  const parsed = guideKey.safeParse(key);
  if (!parsed.success) return { ok: false, error: "Paso desconocido." };
  try {
    const staff = await staffOrFail();
    if (staff.onboarding[parsed.data]) return { ok: true };
    await repo.saveOnboarding(staff.id, { ...staff.onboarding, [parsed.data]: new Date().toISOString() });
    refresh();
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo guardar tu avance." };
  }
}

import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { hasSupabase, supabaseAdmin } from "@/lib/supabase/admin";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type SheetsStatus = { connected: boolean; createdAt: string | null; lastUsedAt: string | null };

export async function sheetsStatus(): Promise<SheetsStatus> {
  if (!hasSupabase()) return { connected: false, createdAt: null, lastUsedAt: null };
  const { data } = await supabaseAdmin().rpc("sheets_status");
  const row = (data as { created_at: string; last_used_at: string | null }[] | null)?.[0];
  return { connected: Boolean(row), createdAt: row?.created_at ?? null, lastUsedAt: row?.last_used_at ?? null };
}

/** Crea una llave nueva. La anterior deja de servir. Solo se guarda su hash. */
export async function createSheetsToken(by: string) {
  const token = randomBytes(32).toString("base64url");
  const { error } = await supabaseAdmin().rpc("sheets_set", { p_hash: sha(token), p_by: by });
  if (error) throw new Error(error.message);
  return token;
}

export async function clearSheetsToken() {
  const { error } = await supabaseAdmin().rpc("sheets_clear");
  if (error) throw new Error(error.message);
}

/** ¿La petición trae una llave válida? Acepta la del panel o SHEETS_TOKEN de Vercel. */
export async function sheetsAuthorized(req: Request) {
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (given.length < 32) return false;
  const g = Buffer.from(sha(given));
  const env = process.env.SHEETS_TOKEN ?? "";
  if (env.length >= 32 && timingSafeEqual(g, Buffer.from(sha(env)))) return true;
  const { data } = await supabaseAdmin().rpc("sheets_token_hash");
  if (typeof data !== "string" || data.length !== 64) return false;
  if (!timingSafeEqual(g, Buffer.from(data))) return false;
  await supabaseAdmin().rpc("sheets_touch");
  return true;
}

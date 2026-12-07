import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readDB } from "./db/local";
import { mergeSettings } from "./settings-defaults";
import { hasSupabase, supabasePublic } from "./supabase/admin";
import type { StoreSettings } from "./types";

/** Ajustes públicos de la tienda (WhatsApp, envío, popup). La dueña los cambia desde su panel. */
export async function getSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("minutes");

  if (!hasSupabase()) return (await readDB()).settings;
  const { data, error } = await supabasePublic().from("store_settings").select("data").eq("id", 1).maybeSingle();
  if (error) throw new Error(`No se pudieron leer los ajustes: ${error.message}`);
  return mergeSettings(data?.data as Partial<StoreSettings> | undefined);
}

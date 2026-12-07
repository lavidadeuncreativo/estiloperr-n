/**
 * Da acceso al panel a una persona.
 * Uso: npm run duena -- correo@ejemplo.com "Nombre"
 * Si la cuenta no existe, la crea con una contraseña temporal que se muestra una sola vez.
 * Necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, name = ""] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !url || !key) {
  console.error('Uso: npm run duena -- correo@ejemplo.com "Nombre"  (con las llaves de Supabase en .env.local)');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  let userId: string | undefined;
  for (let page = 1; !userId; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (data.users.length < 200) break;
  }
  let temp = "";
  if (!userId) {
    temp = randomBytes(9).toString("base64url");
    const { data, error } = await db.auth.admin.createUser({ email, password: temp, email_confirm: true });
    if (error) throw error;
    userId = data.user.id;
  }
  const { error } = await db.from("profiles").upsert({ id: userId, full_name: name || null, role: "owner" });
  if (error) throw error;
  console.log(`✓ ${email} ya puede entrar a /panel`);
  if (temp) console.log(`Contraseña temporal (cámbiala al entrar): ${temp}`);
}
main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});

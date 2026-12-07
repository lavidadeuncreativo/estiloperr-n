import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * El panel vive en /panel y no aparece en ningún menú de la tienda.
 * Aquí se renueva la sesión y se manda a "Entrar" a quien no la tenga.
 * Cada página y cada acción del panel vuelve a revisar la sesión en el servidor.
 */
export async function proxy(req: NextRequest) {
  const res = NextResponse.next({ request: req });
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  const isLogin = req.nextUrl.pathname === "/panel/entrar" || req.nextUrl.pathname === "/panel/registro";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (!isLogin && !req.cookies.get("ep-panel-demo")) return NextResponse.redirect(new URL("/panel/entrar", req.url));
    return res;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) req.cookies.set(name, value);
        for (const { name, value, options } of list) res.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user && !isLogin) {
    const to = new URL("/panel/entrar", req.url);
    const r = NextResponse.redirect(to);
    r.headers.set("X-Robots-Tag", "noindex, nofollow");
    return r;
  }
  return res;
}

export const config = {
  matcher: ["/panel/:path*", "/panel"],
};

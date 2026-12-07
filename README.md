# Estilo Perrón · Tienda y panel

Tienda en línea de ropa para perros con panel privado para la dueña. Next.js 16 (App Router, Cache Components), Tailwind 4, Supabase (base de datos, login y fotos), Mercado Pago, GSAP + Lenis.

## Qué hay

**Tienda** (`/`): inicio, buscador de tallas por raza o medidas, catálogo, ficha de producto, carrito, checkout con Mercado Pago, pedido y cotización por WhatsApp con el mensaje ya escrito, popup configurable, ayuda, aviso de privacidad y términos.

**Panel** (`/panel`, no aparece en ningún menú): login, resumen con ventas y pendientes, productos (colores, tallas, piezas, fotos desde el cel o la compu), mostrar, pausar o borrar productos en bloque, orden en la tienda, pedidos y envíos (paquetería y guía, aviso por WhatsApp), reportes con gráficas y Excel, ajustes de la tienda (WhatsApp, envío, cinta, popup con fechas, espera y frecuencia), cobros y una guía de bienvenida con recorrido.

## Seguridad

- `/panel` pide sesión en el proxy, en cada página y en cada acción del servidor. Una cuenta solo entra si tiene fila en `profiles`.
- Todas las tablas tienen RLS. Los visitantes solo leen productos visibles y los ajustes públicos. Los pedidos los crea el servidor con la llave de servicio, nunca el navegador.
- `is_staff()` vive en el esquema `private`, fuera de la API.
- El panel no se indexa (`X-Robots-Tag` y `robots.txt`) y no se guarda en caché.
- Recomendado en Supabase: Authentication → Sign In / Providers → desactivar "Allow new users to sign up".

## Correr en local

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

Sin llaves de Supabase todo corre en **modo de prueba**: los datos viven en `.data/db.json` y las fotos en `public/uploads`. Para entrar al panel pon una contraseña en `PANEL_DEMO_PASSWORD`. Este modo nunca se activa en producción.

## Supabase

Las migraciones están en `supabase/migrations` y ya se aplicaron al proyecto de producción. Si el proyecto está ligado a GitHub, los cambios nuevos se aplican al hacer merge a `main`. No actives ramas de prueba (Branching): en el plan gratis cobran.

Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (la publishable key), `SUPABASE_SERVICE_ROLE_KEY` (secreta) y `NEXT_PUBLIC_SITE_URL`.

Dar acceso al panel: `npm run duena -- correo@ejemplo.com "Nombre"`. Si la cuenta no existe, la crea y muestra una contraseña temporal.

Catálogo de ejemplo: desde el panel, botón "Cargar catálogo de ejemplo" (solo aparece con la tienda vacía).

## Mercado Pago

1. En Mercado Pago Developers crea una aplicación de pagos online con la cuenta de la dueña.
2. Pon el Access Token en `MP_ACCESS_TOKEN`.
3. En Webhooks apunta a `https://TU-DOMINIO/api/webhooks/mercadopago`, evento Pagos, y copia la clave secreta a `MP_WEBHOOK_SECRET`.

Sin `MP_ACCESS_TOKEN` el checkout corre en modo demo ("Simular pago aprobado"). Los pedidos por WhatsApp funcionan siempre.

## Estructura

- `src/app/(tienda)` páginas de la tienda. `src/app/panel` el panel, sus acciones (`actions.ts`) y el Excel (`excel/route.ts`).
- `src/lib/data.ts` catálogo público, `src/lib/settings.ts` ajustes, `src/lib/panel/repo.ts` lo que lee y escribe el panel, `src/lib/auth.ts` sesión.
- `src/proxy.ts` protege `/panel`.

## Pendiente con la dueña

- Fotos y productos reales (las del catálogo de ejemplo son de muestra).
- Completar en el aviso de privacidad el nombre legal del responsable y su domicilio.
- Confirmar correo de contacto e Instagram.

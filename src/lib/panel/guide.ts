export const GUIDE = [
  { key: "tour", label: "Conoce tu panel en 1 minuto", cta: "Ver recorrido", href: "" },
  { key: "producto", label: "Crea o edita un producto", cta: "Ir a productos", href: "/panel/productos" },
  { key: "foto", label: "Sube una foto desde tu cel o compu", cta: "Abrir un producto", href: "/panel/productos" },
  { key: "visibles", label: "Elige qué productos se ven en tu tienda", cta: "Ir a productos", href: "/panel/productos" },
  { key: "whatsapp", label: "Revisa tu número de WhatsApp", cta: "Mi tienda", href: "/panel/tienda" },
  { key: "popup", label: "Arma un aviso (popup) para tu tienda", cta: "Mi tienda", href: "/panel/tienda#popup" },
  { key: "envio", label: "Registra el envío de un pedido", cta: "Ver pedidos", href: "/panel/pedidos" },
  { key: "excel", label: "Descarga tu reporte en Excel", cta: "Ir a reportes", href: "/panel/reportes" },
] as const;
export type GuideKey = (typeof GUIDE)[number]["key"];

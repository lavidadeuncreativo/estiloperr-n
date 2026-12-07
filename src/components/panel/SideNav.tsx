"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";

export const SECTIONS = [
  { href: "/panel", key: "resumen", label: "Resumen" },
  { href: "/panel/productos", key: "productos", label: "Productos" },
  { href: "/panel/pedidos", key: "pedidos", label: "Pedidos y envíos" },
  { href: "/panel/reportes", key: "reportes", label: "Reportes" },
  { href: "/panel/tienda", key: "tienda", label: "Mi tienda" },
  { href: "/panel/cobros", key: "cobros", label: "Cobros" },
  { href: "/panel/sheets", key: "sheets", label: "Google Sheets" },
  { href: "/panel/equipo", key: "equipo", label: "Equipo" },
] as const;

export function SideNav() {
  return <Links path={usePathname()} />;
}

/** Versión sin ruta para el primer pintado. */
export function Links({ path = "" }: { path?: string }) {
  const current = (href: string) => (href === "/panel" ? path === "/panel" : path.startsWith(href));
  return (
    <>
      {SECTIONS.map((s) => (
        <Link key={s.key} href={s.href} data-tour={s.key} aria-current={current(s.href) ? "page" : undefined}>
          <Icon name={s.key} />
          {s.label}
        </Link>
      ))}
    </>
  );
}

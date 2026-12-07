"use client";
import { useGuide } from "./Guide";

const LINKS = [
  ["pedidos", "Pedidos", "Cada pedido con cliente, destino, prendas, total y guía."],
  ["inventario", "Inventario", "Piezas por color y talla, y cuánto vale lo que tienes."],
  ["productos", "Productos", "Tu catálogo con precios, colores, tallas y estado."],
] as const;

export function ExcelLinks() {
  const guide = useGuide();
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {LINKS.map(([k, t, d]) => (
        <a key={k} href={`/panel/excel?tipo=${k}`} download onClick={() => guide("excel")} className="aviso block transition-colors hover:bg-rosa-soft" style={{ background: "var(--hueso)" }}>
          <b className="text-lg">{t}.xlsx</b>
          <span className="small muted mt-1 block">{d}</span>
        </a>
      ))}
    </div>
  );
}

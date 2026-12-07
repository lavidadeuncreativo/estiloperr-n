"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { deleteProductsAction, loadSampleCatalogAction, moveProductAction, setStatusAction } from "@/app/panel/actions";
import { money } from "@/lib/format";
import { PRODUCT_STATUS } from "@/lib/panel/labels";
import { CATEGORY_LABELS, type Product, type ProductStatus } from "@/lib/types";
import { ActionButton } from "./ActionButton";
import { useGuide } from "./Guide";
import { useToast } from "./Toaster";

const FILTERS: [string, string][] = [
  ["", "Todos"],
  ["active", "Visibles"],
  ["paused", "Pausados"],
  ["draft", "Borradores"],
];

export function ProductTable({ products }: { products: Product[] }) {
  const toast = useToast();
  const guide = useGuide();
  const [q, setQ] = useState("");
  const [f, setF] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();

  const list = useMemo(
    () => products.filter((p) => (!f || p.status === f) && (!q || p.name.toLowerCase().includes(q.toLowerCase()))),
    [products, f, q],
  );
  const selected = [...sel].filter((id) => products.some((p) => p.id === id));
  const allOn = list.length > 0 && list.every((p) => sel.has(p.id));
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      toast(r.ok ? ok : (r.error ?? "No se pudo."));
      if (r.ok) after?.();
    });

  const setStatus = (ids: string[], status: ProductStatus) =>
    run(
      () => setStatusAction(ids, status),
      status === "active"
        ? `${ids.length === 1 ? "Ya se ve" : `Ya se ven ${ids.length}`} en tu tienda.`
        : status === "paused"
          ? `${ids.length === 1 ? "Pausado" : `${ids.length} pausados`}. Ya no salen en la tienda.`
          : "Pasados a borrador.",
      () => {
        guide("visibles");
        setSel(new Set());
      },
    );

  if (!products.length)
    return (
      <div className="card p-8 text-center">
        <p className="h-m">Todavía no hay productos.</p>
        <p className="muted mt-2">Sube el primero: nombre, precio, colores, tallas y fotos.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link className="btn btn-tinta" href="/panel/productos/nuevo">
            Subir producto
          </Link>
          <ActionButton className="btn btn-linea" action={loadSampleCatalogAction} done="Catálogo de ejemplo cargado.">
            Cargar catálogo de ejemplo
          </ActionButton>
        </div>
      </div>
    );

  return (
    <>
      <div className="toolbar">
        <input className="inp" type="search" placeholder="Buscar por nombre" aria-label="Buscar productos" value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map(([k, l]) => (
          <button key={k} type="button" className="tag" aria-pressed={f === k} onClick={() => setF(k)}>
            {l}
          </button>
        ))}
      </div>

      <div className="card scroll" style={{ padding: ".4rem 1rem" }}>
        {list.length ? (
          <table className="tb">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    className="ck-box"
                    aria-label="Elegir todos los de la lista"
                    checked={allOn}
                    onChange={() => setSel(allOn ? new Set() : new Set(list.map((p) => p.id)))}
                  />
                </th>
                <th />
                <th>Producto</th>
                <th>Estado</th>
                <th className="r">Piezas</th>
                <th className="r">Precio</th>
                <th>En la tienda</th>
                <th className="r">Orden</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p, i) => {
                const stock = p.variants.reduce((n, v) => n + v.stock, 0);
                const out = p.variants.filter((v) => v.stock === 0).length;
                const colors = new Set(p.variants.map((v) => v.color)).size;
                return (
                  <tr key={p.id} data-sel={sel.has(p.id)}>
                    <td>
                      <input type="checkbox" className="ck-box" aria-label={`Elegir ${p.name}`} checked={sel.has(p.id)} onChange={() => toggle(p.id)} />
                    </td>
                    <td style={{ width: 64 }}>
                      {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="thumb" src={p.images[0].url} alt="" />
                      ) : (
                        <span className="thumb block" />
                      )}
                    </td>
                    <td>
                      <Link href={`/panel/productos/${p.id}`} className="font-bold hover:underline">
                        {p.name}
                      </Link>
                      <br />
                      <span className="small muted">
                        {CATEGORY_LABELS[p.category]}, {colors} {colors === 1 ? "color" : "colores"}
                      </span>
                    </td>
                    <td>
                      <span className={`st st-${p.status}`}>{PRODUCT_STATUS[p.status]}</span>
                    </td>
                    <td className="r num">
                      {stock}
                      {out ? (
                        <>
                          <br />
                          <span className="small down">
                            {out} {out === 1 ? "talla agotada" : "tallas agotadas"}
                          </span>
                        </>
                      ) : null}
                    </td>
                    <td className="r num">{money(p.priceCents)}</td>
                    <td>
                      <button
                        type="button"
                        className="switch"
                        role="switch"
                        aria-checked={p.status === "active"}
                        aria-label={`${p.name} visible en la tienda`}
                        disabled={pending}
                        onClick={() => setStatus([p.id], p.status === "active" ? "paused" : "active")}
                      />
                    </td>
                    <td className="r whitespace-nowrap">
                      <button type="button" className="btn btn-suave btn-sm !px-3" aria-label={`Subir ${p.name}`} disabled={pending || (i === 0 && !f && !q)} onClick={() => run(() => moveProductAction(p.id, -1), "Orden actualizado.")}>
                        ↑
                      </button>{" "}
                      <button type="button" className="btn btn-suave btn-sm !px-3" aria-label={`Bajar ${p.name}`} disabled={pending || (i === list.length - 1 && !f && !q)} onClick={() => run(() => moveProductAction(p.id, 1), "Orden actualizado.")}>
                        ↓
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center">
            <p className="h-m">Ningún producto coincide.</p>
            <p className="muted mt-2">Prueba con otra palabra o quita el filtro.</p>
          </div>
        )}
      </div>

      {selected.length ? (
        <div className="bulk" role="region" aria-label="Acciones para los productos elegidos">
          <span className="mr-auto font-semibold">
            {selected.length} {selected.length === 1 ? "elegido" : "elegidos"}
          </span>
          <button type="button" className="btn btn-rosa btn-sm" disabled={pending} onClick={() => setStatus(selected, "active")}>
            Mostrar en la tienda
          </button>
          <button type="button" className="btn btn-suave btn-sm" disabled={pending} onClick={() => setStatus(selected, "paused")}>
            Pausar
          </button>
          <button type="button" className="btn btn-suave btn-sm" disabled={pending} onClick={() => setStatus(selected, "draft")}>
            Pasar a borrador
          </button>
          <button
            type="button"
            className="btn btn-suave btn-sm"
            disabled={pending}
            onClick={() => {
              if (!window.confirm(`¿Borrar ${selected.length === 1 ? "este producto" : `estos ${selected.length} productos`} para siempre? Se pierden sus fotos y su inventario. Si solo quieres esconderlos, mejor páusalos.`)) return;
              run(() => deleteProductsAction(selected), "Borrados.", () => setSel(new Set()));
            }}
          >
            Borrar
          </button>
          <button type="button" className="btn btn-sm text-hueso/70" onClick={() => setSel(new Set())}>
            Quitar selección
          </button>
        </div>
      ) : (
        <p className="small muted mt-4">
          Elige varios con las casillas para mostrarlos u ocultarlos de golpe. Pausar esconde la prenda sin perder fotos ni piezas; borrar la elimina para siempre.
        </p>
      )}
    </>
  );
}

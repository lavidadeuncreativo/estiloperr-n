import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { money } from "@/lib/format";
import { fdate } from "@/lib/panel/labels";
import { listAllProducts, listOrders } from "@/lib/panel/repo";
import { dailySales, kpis, lowStock } from "@/lib/panel/stats";
import { DailyBars } from "@/components/panel/Charts";
import { GuideCard } from "@/components/panel/Guide";
import { ActionButton } from "@/components/panel/ActionButton";
import { PanelLoading } from "@/components/panel/Loading";
import { loadDemoOrdersAction, loadSampleCatalogAction } from "../actions";

export default function ResumenPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Resumen />
    </Suspense>
  );
}

function Delta({ v }: { v: number | null }) {
  if (v === null) return <p className="d muted">Sin datos del mes anterior</p>;
  return (
    <p className={`d ${v >= 0 ? "up" : "down"}`}>
      {v >= 0 ? "▲" : "▼"} {Math.abs(v)}% contra los 30 días previos
    </p>
  );
}

async function Resumen() {
  const staff = await requireStaff();
  const [orders, products] = await Promise.all([listOrders(), listAllProducts()]);
  const k = kpis(orders);
  const hour = Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hour12: false, timeZone: "America/Mexico_City" }).format(new Date()));
  const saludo = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const porEnviar = orders.filter((o) => o.status === "paid" && (o.fulfillment ?? "unfulfilled") === "unfulfilled").reverse();
  const low = lowStock(products);

  return (
    <>
      <div className="ptop">
        <div>
          <p className="muted">
            {saludo}
            {staff.name ? `, ${staff.name}` : ""}
          </p>
          <h1>Así va tu tienda</h1>
        </div>
        <Link className="btn btn-rosa" href="/panel/productos/nuevo">
          Nuevo producto
        </Link>
      </div>

      {products.length === 0 ? (
        <section className="card mb-4">
          <h2 className="h-m">Tu tienda está vacía</h2>
          <p className="mt-2">Sube tu primer producto o carga el catálogo de ejemplo para ver cómo se ve todo lleno.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="btn btn-tinta" href="/panel/productos/nuevo">
              Subir producto
            </Link>
            <ActionButton className="btn btn-linea" action={loadSampleCatalogAction} done="Catálogo de ejemplo cargado.">
              Cargar catálogo de ejemplo
            </ActionButton>
          </div>
        </section>
      ) : null}

      <GuideCard done={staff.onboarding} name={staff.name} />

      <div className="kpis">
        <div className="card kpi">
          <p className="small muted">Ventas, últimos 30 días</p>
          <p className="v">{money(k.sales)}</p>
          <Delta v={k.salesDelta} />
        </div>
        <div className="card kpi">
          <p className="small muted">Pedidos pagados</p>
          <p className="v num">{k.orders}</p>
          <Delta v={k.ordersDelta} />
        </div>
        <div className="card kpi">
          <p className="small muted">Ticket promedio</p>
          <p className="v">{money(k.ticket)}</p>
          <p className="d muted">Por pedido</p>
        </div>
        <div className="card kpi">
          <p className="small muted">Piezas vendidas</p>
          <p className="v num">{k.pieces}</p>
          <p className="d muted">En 30 días</p>
        </div>
      </div>

      <div className="cols2">
        <section className="card" aria-labelledby="v30">
          <h2 id="v30" className="h-m">
            Ventas por día
          </h2>
          <p className="small muted mb-4 mt-1">Últimos 30 días, pedidos pagados</p>
          {orders.length ? (
            <DailyBars days={dailySales(orders)} />
          ) : (
            <div className="aviso">
              <p>Todavía no hay ventas. Si quieres ver cómo se ve, carga pedidos de ejemplo; luego los borras con un clic.</p>
              <ActionButton className="btn btn-tinta btn-sm mt-3" action={loadDemoOrdersAction} done="Pedidos de ejemplo cargados.">
                Cargar pedidos de ejemplo
              </ActionButton>
            </div>
          )}
        </section>
        <section className="card" aria-labelledby="pe-t">
          <h2 id="pe-t" className="h-m">
            Por enviar
          </h2>
          <p className="small muted mb-3 mt-1">
            {porEnviar.length
              ? `${porEnviar.length} ${porEnviar.length === 1 ? "pedido pagado espera" : "pedidos pagados esperan"} su envío`
              : "Nada pendiente. Todo va en camino."}
          </p>
          {porEnviar.slice(0, 5).map((o) => (
            <Link key={o.id} href={`/panel/pedidos/${o.id}`} className="flex justify-between gap-4 border-t border-tinta/10 py-3 hover:bg-tinta/[.03]">
              <span>
                <b>#{o.number}</b> {o.customer.name}
                <br />
                <span className="small muted">
                  {fdate(o.createdAt)}, {o.items.length} {o.items.length === 1 ? "prenda" : "prendas"}
                </span>
              </span>
              <span className="num">{money(o.totalCents)}</span>
            </Link>
          ))}
          {low.length ? (
            <>
              <h3 className="mt-6 text-2xl font-extrabold">Se están acabando</h3>
              {low.map(({ p, v }) => (
                <Link key={v.id} href={`/panel/productos/${p.id}`} className="flex justify-between gap-4 border-t border-tinta/10 py-2 hover:bg-tinta/[.03]">
                  <span>
                    {p.name}{" "}
                    <span className="muted">
                      {v.color} {v.size}
                    </span>
                  </span>
                  <span className={`font-semibold ${v.stock ? "" : "down"}`}>{v.stock ? `Queda ${v.stock}` : "Agotado"}</span>
                </Link>
              ))}
            </>
          ) : null}
        </section>
      </div>
    </>
  );
}

import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { money } from "@/lib/format";
import { listAllProducts, listOrders } from "@/lib/panel/repo";
import { dailySales, kpis, salesByState, topProducts } from "@/lib/panel/stats";
import { DailyBars, HBars } from "@/components/panel/Charts";
import { PanelLoading } from "@/components/panel/Loading";
import { ExcelLinks } from "@/components/panel/ExcelLinks";

export const metadata = { title: "Reportes" };

export default function ReportesPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Reportes />
    </Suspense>
  );
}

async function Reportes() {
  await requireStaff();
  const [orders, products] = await Promise.all([listOrders(), listAllProducts()]);
  const k = kpis(orders);
  const stockValue = products.reduce((n, p) => n + p.variants.reduce((m, v) => m + v.stock * (v.priceCents ?? p.priceCents), 0), 0);
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Reportes</h1>
          <p className="muted mt-1">Cómo vende tu tienda y tus archivos de Excel para llevar cuentas.</p>
        </div>
      </div>
      <section className="card mb-4" aria-labelledby="xl">
        <h2 id="xl" className="h-m">
          Descargar en Excel
        </h2>
        <p className="small muted mb-4 mt-1">Se abren en Excel, Numbers o Google Sheets.</p>
        <ExcelLinks />
      </section>
      <div className="kpis">
        <div className="card kpi">
          <p className="small muted">Ventas, 30 días</p>
          <p className="v">{money(k.sales)}</p>
        </div>
        <div className="card kpi">
          <p className="small muted">Pedidos pagados, 30 días</p>
          <p className="v num">{k.orders}</p>
        </div>
        <div className="card kpi">
          <p className="small muted">Ticket promedio</p>
          <p className="v">{money(k.ticket)}</p>
        </div>
        <div className="card kpi">
          <p className="small muted">Valor de tu inventario</p>
          <p className="v">{money(stockValue)}</p>
          <p className="d muted">A precio de venta</p>
        </div>
      </div>
      <section className="card mt-4" aria-labelledby="d60">
        <h2 id="d60" className="h-m">
          Ventas por día
        </h2>
        <p className="small muted mb-4 mt-1">Últimos 60 días</p>
        <DailyBars days={dailySales(orders, 60)} />
      </section>
      <div className="cols2" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <section className="card" aria-labelledby="top">
          <h2 id="top" className="h-m">
            Lo más vendido
          </h2>
          <p className="small muted mb-4 mt-1">Piezas vendidas, todos los pedidos pagados</p>
          {orders.length ? <HBars rows={topProducts(orders)} /> : <p className="muted">Aún no hay ventas.</p>}
        </section>
        <section className="card" aria-labelledby="edo">
          <h2 id="edo" className="h-m">
            Dónde te compran
          </h2>
          <p className="small muted mb-4 mt-1">Ventas por estado</p>
          {orders.length ? <HBars rows={salesByState(orders)} format={money} /> : <p className="muted">Aún no hay ventas.</p>}
        </section>
      </div>
    </>
  );
}

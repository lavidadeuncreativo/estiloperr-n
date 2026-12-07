import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { listOrders } from "@/lib/panel/repo";
import { PanelLoading } from "@/components/panel/Loading";
import { OrdersTable } from "@/components/panel/OrdersTable";
import { ActionButton } from "@/components/panel/ActionButton";
import { clearDemoOrdersAction } from "../../actions";

export const metadata = { title: "Pedidos" };

export default function PedidosPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Pedidos />
    </Suspense>
  );
}

async function Pedidos() {
  await requireStaff();
  const orders = await listOrders();
  const demos = orders.filter((o) => o.demo).length;
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Pedidos y envíos</h1>
          <p className="muted mt-1">Los pagados esperan su envío. Abre uno para registrar la paquetería y la guía.</p>
        </div>
        {demos ? (
          <ActionButton action={clearDemoOrdersAction} done="Pedidos de ejemplo borrados." confirm={`¿Borrar los ${demos} pedidos de ejemplo? Los pedidos reales no se tocan.`}>
            Borrar {demos} pedidos de ejemplo
          </ActionButton>
        ) : null}
      </div>
      <OrdersTable orders={orders} />
    </>
  );
}

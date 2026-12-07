import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { hasMercadoPago } from "@/lib/mercadopago";
import { PanelLoading } from "@/components/panel/Loading";

export const metadata = { title: "Cobros" };

export default function CobrosPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Cobros />
    </Suspense>
  );
}

async function Cobros() {
  await requireStaff();
  const on = hasMercadoPago();
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Cobros</h1>
          <p className="muted mt-1">Tu tienda cobra con Mercado Pago. El dinero llega directo a tu cuenta de Mercado Pago.</p>
        </div>
        <a className="btn btn-tinta" href="https://www.mercadopago.com.mx/activities" target="_blank" rel="noopener">
          Abrir mi Mercado Pago
        </a>
      </div>
      <div className="cols2" style={{ marginTop: 0 }}>
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="h-m">Mercado Pago</h2>
            <span className={`st ${on ? "st-active" : "st-pendiente"}`}>{on ? "Conectado" : "Falta conectar"}</span>
          </div>
          {on ? (
            <p className="mt-3">
              Tus clientes pagan con tarjeta, OXXO o meses sin intereses. Cuando un pago se aprueba, el pedido aparece como pagado en Pedidos y se descuentan las piezas solas.
            </p>
          ) : (
            <>
              <p className="mt-3">Mientras no se conecte, la tienda funciona en modo de prueba y los pedidos por WhatsApp siguen llegando normal.</p>
              <ol className="mt-4 list-decimal space-y-2 pl-5">
                <li>
                  Entra a{" "}
                  <a className="underline" href="https://www.mercadopago.com.mx/developers/panel/app" target="_blank" rel="noopener">
                    Mercado Pago Developers
                  </a>{" "}
                  con tu cuenta y crea una aplicación de “Pagos online”.
                </li>
                <li>Copia tus credenciales de producción: Access Token y la clave secreta de webhooks.</li>
                <li>Pásaselas a quien administra tu sitio para guardarlas en Vercel. Nunca las mandes por chat ni las pegues aquí.</li>
              </ol>
            </>
          )}
        </section>
        <section className="card">
          <h2 className="h-m">Reembolsos y aclaraciones</h2>
          <p className="mt-3">Los reembolsos se hacen desde tu cuenta de Mercado Pago, en el detalle del pago. Después cancela el pedido aquí para que tus reportes cuadren.</p>
          <p className="muted mt-3">Si alguien te paga por transferencia o en efectivo por WhatsApp, abre el pedido y usa “Marcar como pagado”.</p>
        </section>
      </div>
    </>
  );
}

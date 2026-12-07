"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { markGuideAction } from "@/app/panel/actions";
import { GUIDE } from "@/lib/panel/guide";

const STEPS = [
  { sel: "resumen", title: "Tu resumen", body: "Cómo van tus ventas, qué pedidos esperan envío y qué se está acabando. Empieza aquí cada día." },
  { sel: "productos", title: "Productos", body: "Crea prendas con colores, tallas y fotos. Desde la lista eliges cuáles se ven en la tienda, una por una o varias a la vez." },
  { sel: "pedidos", title: "Pedidos y envíos", body: "Los pagados esperan su guía. Abre uno, elige paquetería y escribe el número de guía." },
  { sel: "reportes", title: "Reportes", body: "Gráficas de lo que más vendes y tu Excel de pedidos, inventario y productos." },
  { sel: "tienda", title: "Mi tienda", body: "Tu WhatsApp, el envío gratis y el popup que ven tus clientes al entrar." },
  { sel: "cobros", title: "Cobros", body: "Aquí revisas que Mercado Pago esté conectado para cobrar con tarjeta y OXXO." },
  { sel: "ver", title: "Ver mi tienda", body: "Abre tu tienda como la ven tus clientes. Tu panel siempre se queda en su propio enlace: /panel." },
];

function measure(i: number) {
  const el = document.querySelector<HTMLElement>(`[data-tour="${STEPS[i].sel}"]`);
  el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  return el?.getBoundingClientRect() ?? null;
}

function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(() => measure(0));
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[i];
  const go = (n: number) => {
    setI(n);
    setBox(measure(n));
  };

  useLayoutEffect(() => {
    card.current?.focus();
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const vw = typeof window === "undefined" ? 1200 : window.innerWidth;
  const left = box ? Math.min(Math.max(16, box.right + 16 > vw - 356 ? box.left : box.right + 16), vw - 356) : 16;
  const top = box ? (box.right + 16 > vw - 356 ? box.bottom + 12 : box.top - 8) : 16;

  return (
    <>
      {box ? <div className="spot" style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8 }} /> : null}
      <div ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Recorrido, paso ${i + 1} de ${STEPS.length}`} className="tour outline-none" style={{ top, left }}>
        <p className="small muted">
          {i + 1} de {STEPS.length}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold">{step.title}</h2>
        <p className="mt-2">{step.body}</p>
        <div className="acts">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Salir
          </button>
          <div className="flex gap-2">
            {i > 0 ? (
              <button type="button" className="btn btn-suave btn-sm" onClick={() => go(i - 1)}>
                Atrás
              </button>
            ) : null}
            <button type="button" className="btn btn-rosa btn-sm" onClick={() => (i === STEPS.length - 1 ? onClose() : go(i + 1))}>
              {i === STEPS.length - 1 ? "Terminar" : "Siguiente"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/** Tarjeta "Tu guía para arrancar" + recorrido guiado + bienvenida la primera vez. */
export function GuideCard({ done, name }: { done: Record<string, string>; name: string }) {
  const [tour, setTour] = useState(false);
  const [, start] = useTransition();
  const welcome = useRef<HTMLDialogElement>(null);
  const n = GUIDE.filter((g) => done[g.key]).length;
  const first = Object.keys(done).length === 0;

  useEffect(() => {
    if (first && !sessionStorage.getItem("ep-bienvenida")) {
      sessionStorage.setItem("ep-bienvenida", "1");
      welcome.current?.showModal();
    }
  }, [first]);

  const finishTour = useCallback(() => {
    setTour(false);
    start(() => void markGuideAction("tour"));
  }, []);

  if (n === GUIDE.length) return null;
  return (
    <section className="card mb-4" aria-labelledby="guia-t">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="guia-t" className="h-m">
          Tu guía para arrancar
        </h2>
        <p className="small muted">
          {n} de {GUIDE.length} listos
        </p>
      </div>
      <div className="bar mb-4 mt-3">
        <i style={{ width: `${(n / GUIDE.length) * 100}%`, background: "#2d6a3e" }} />
      </div>
      <ol className="guia">
        {GUIDE.map((g) => (
          <li key={g.key} className={done[g.key] ? "done" : ""}>
            <span className="ck" aria-hidden="true">
              {done[g.key] ? "✓" : ""}
            </span>
            <span className="tx">{g.label}</span>
            {done[g.key] ? (
              <span className="small muted">Listo</span>
            ) : g.href ? (
              <Link className="btn btn-suave btn-sm" href={g.href}>
                {g.cta}
              </Link>
            ) : (
              <button type="button" className="btn btn-suave btn-sm" onClick={() => setTour(true)}>
                {g.cta}
              </button>
            )}
          </li>
        ))}
      </ol>
      {tour ? <Tour onClose={finishTour} /> : null}
      <dialog ref={welcome} className="pdlg" aria-labelledby="bienv-t">
        <div className="in">
          <h2 id="bienv-t" className="h-m">
            ¡Bienvenida{name ? `, ${name}` : ""}!
          </h2>
          <p>Este es tu panel. Desde aquí subes productos, ves tus pedidos, registras envíos y cambias tu tienda sin pedirle ayuda a nadie.</p>
          <p className="muted">Te enseño dónde está cada cosa en 1 minuto.</p>
          <div className="acts">
            <button type="button" className="btn btn-suave" onClick={() => welcome.current?.close()}>
              Después
            </button>
            <button
              type="button"
              className="btn btn-rosa"
              onClick={() => {
                welcome.current?.close();
                setTour(true);
              }}
            >
              Empezar recorrido
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

/** Marca un paso de la guía cuando la dueña hace algo por primera vez. */
export function useGuide() {
  const [, start] = useTransition();
  return useCallback((key: string) => start(() => void markGuideAction(key)), []);
}

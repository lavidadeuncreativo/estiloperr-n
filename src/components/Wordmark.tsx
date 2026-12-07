import { Paw } from "./Paw";

/**
 * Logotipo: "Estilo Perrón" con la huella como acento de la ó.
 * Es texto real (se puede leer y buscar); la huella reemplaza la tilde.
 */
export function Wordmark({ className = "", stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <span className={`display inline-block whitespace-nowrap ${className}`} aria-label="Estilo Perrón" role="img">
      <span aria-hidden="true" data-word="estilo">
        Estilo
      </span>
      {stacked ? <br /> : " "}
      <span aria-hidden="true" data-word="perron">
        Perr
        <span className="relative inline-block">
          o
          <Paw className="wm-paw absolute left-1/2 top-[-0.06em] h-[0.3em] w-[0.3em] -translate-x-[40%] rotate-[14deg] text-rosa" />
        </span>
        n
      </span>
    </span>
  );
}

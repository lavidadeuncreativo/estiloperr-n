import { Paw } from "./Paw";

/** Cinta amarilla con las promesas de la tienda. */
export function Ticker({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-6 px-6 font-display text-2xl font-bold [font-variation-settings:'wdth'_80] md:text-3xl">
          {t}
          <Paw className="h-5 w-5 text-rosa" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker-wrap overflow-hidden bg-cempa py-4 text-tinta">
      <div className="ticker">
        {row(false)}
        {row(true)}
        {row(true)}
        {row(true)}
      </div>
    </div>
  );
}

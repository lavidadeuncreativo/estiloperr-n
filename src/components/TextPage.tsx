/** Página de texto largo (ayuda, aviso, términos): columna legible y títulos con la voz de la marca. */
export function TextPage({ title, intro, updated, children }: { title: string; intro?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="px-5 pb-28 pt-28 md:px-10 md:pt-36">
      <article className="prose-ep mx-auto max-w-[68ch]">
        <h1 className="text-6xl font-extrabold md:text-8xl">{title}</h1>
        {intro ? <p className="mt-5 text-xl">{intro}</p> : null}
        {updated ? <p className="mt-3 text-sm text-tinta-soft">Última actualización: {updated}</p> : null}
        <div className="mt-12">{children}</div>
      </article>
    </div>
  );
}

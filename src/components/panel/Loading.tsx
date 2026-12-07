export function PanelLoading() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      <div className="mb-6 h-12 w-64 animate-pulse rounded-2xl bg-tinta/8" />
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-3xl bg-white" />
        ))}
      </div>
      <div className="mt-4 h-72 animate-pulse rounded-3xl bg-white" />
    </div>
  );
}

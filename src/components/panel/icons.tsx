const P: Record<string, string> = {
  resumen: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z",
  productos: "M20 7 12 3 4 7v10l8 4 8-4V7Zm-8 2.2L6.6 6.6 12 4.2l5.4 2.4L12 9.2Z",
  pedidos: "M3 6h2l2.4 9.6A2 2 0 0 0 9.3 17H18a2 2 0 0 0 1.9-1.5L21.5 9H6.2M9.5 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
  reportes: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  tienda: "M4 9h16l-1-5H5L4 9Zm0 0v11h16V9M9 20v-6h6v6",
  cobros: "M3 7h18v10H3V7Zm0 3h18M7 14h3",
  sheets: "M5 3h10l4 4v14H5V3Zm10 0v4h4M8 11h8M8 15h8M8 19h8M12 11v8",
  equipo: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c1.8.9 3 2.8 3 5.5",
  ver: "M14 4h6v6m0-6-9 9M18 14v6H4V6h6",
  salir: "M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h11",
};
export function Icon({ name }: { name: keyof typeof P | string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name] ?? ""} />
    </svg>
  );
}

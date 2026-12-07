import ExcelJS from "exceljs";
import { getStaff } from "@/lib/auth";
import { listAllProducts, listOrders } from "@/lib/panel/repo";
import { PRODUCT_STATUS, stageOf, STAGE_LABEL } from "@/lib/panel/labels";
import { CATEGORY_LABELS } from "@/lib/types";

const KINDS = ["pedidos", "inventario", "productos"] as const;
type Kind = (typeof KINDS)[number];

/** Descarga de reportes en Excel. Solo para quien tenga sesión en el panel. */
export async function GET(req: Request) {
  if (!(await getStaff())) return new Response("Sin acceso", { status: 401 });
  const kind = new URL(req.url).searchParams.get("tipo") as Kind;
  if (!KINDS.includes(kind)) return new Response("Reporte desconocido", { status: 400 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "Estilo Perrón";
  const ws = wb.addWorksheet(kind === "pedidos" ? "Pedidos" : kind === "inventario" ? "Inventario" : "Productos", { views: [{ state: "frozen", ySplit: 1 }] });
  const money = '"$"#,##0.00';

  if (kind === "pedidos") {
    const orders = await listOrders();
    ws.columns = [
      { header: "Folio", key: "n", width: 9 },
      { header: "Fecha", key: "d", width: 18, style: { numFmt: "dd/mm/yyyy hh:mm" } },
      { header: "Estado", key: "s", width: 14 },
      { header: "Cliente", key: "c", width: 26 },
      { header: "Correo", key: "e", width: 30 },
      { header: "Teléfono", key: "t", width: 14 },
      { header: "Ciudad", key: "ci", width: 20 },
      { header: "Estado (lugar)", key: "es", width: 18 },
      { header: "CP", key: "cp", width: 8 },
      { header: "Prendas", key: "items", width: 50 },
      { header: "Piezas", key: "pz", width: 8 },
      { header: "Subtotal", key: "sub", width: 12, style: { numFmt: money } },
      { header: "Envío", key: "env", width: 10, style: { numFmt: money } },
      { header: "Total", key: "tot", width: 12, style: { numFmt: money } },
      { header: "Paquetería", key: "car", width: 16 },
      { header: "Guía", key: "trk", width: 18 },
      { header: "Ejemplo", key: "demo", width: 9 },
    ];
    for (const o of orders)
      ws.addRow({
        n: o.number,
        d: new Date(o.createdAt),
        s: STAGE_LABEL[stageOf(o)],
        c: o.customer.name,
        e: o.customer.email,
        t: o.customer.phone,
        ci: o.shipping.city,
        es: o.shipping.state,
        cp: o.shipping.zip,
        items: o.items.map((i) => `${i.qty} × ${i.productName} ${i.color} ${i.size}`).join("; "),
        pz: o.items.reduce((n, i) => n + i.qty, 0),
        sub: o.subtotalCents / 100,
        env: o.shippingCents / 100,
        tot: o.totalCents / 100,
        car: o.shipment?.carrier ?? "",
        trk: o.shipment?.tracking ?? "",
        demo: o.demo ? "Sí" : "",
      });
  } else {
    const products = await listAllProducts();
    if (kind === "inventario") {
      ws.columns = [
        { header: "Producto", key: "p", width: 24 },
        { header: "Color", key: "c", width: 14 },
        { header: "Talla", key: "s", width: 7 },
        { header: "SKU", key: "sku", width: 28 },
        { header: "Piezas", key: "n", width: 8 },
        { header: "Precio", key: "pr", width: 11, style: { numFmt: money } },
        { header: "Valor en inventario", key: "v", width: 18, style: { numFmt: money } },
        { header: "En la tienda", key: "st", width: 12 },
      ];
      for (const p of products)
        for (const v of p.variants) {
          const pr = (v.priceCents ?? p.priceCents) / 100;
          ws.addRow({ p: p.name, c: v.color, s: v.size, sku: v.sku, n: v.stock, pr, v: pr * v.stock, st: PRODUCT_STATUS[p.status] });
        }
    } else {
      ws.columns = [
        { header: "Producto", key: "p", width: 24 },
        { header: "Categoría", key: "c", width: 20 },
        { header: "Estado", key: "st", width: 11 },
        { header: "Precio", key: "pr", width: 11, style: { numFmt: money } },
        { header: "Precio antes", key: "cmp", width: 12, style: { numFmt: money } },
        { header: "Colores", key: "co", width: 30 },
        { header: "Tallas", key: "ta", width: 16 },
        { header: "Piezas", key: "n", width: 8 },
        { header: "Fotos", key: "f", width: 7 },
      ];
      for (const p of products)
        ws.addRow({
          p: p.name,
          c: CATEGORY_LABELS[p.category],
          st: PRODUCT_STATUS[p.status],
          pr: p.priceCents / 100,
          cmp: p.compareAtCents ? p.compareAtCents / 100 : null,
          co: [...new Set(p.variants.map((v) => v.color))].join(", "),
          ta: [...new Set(p.variants.map((v) => v.size))].join(" "),
          n: p.variants.reduce((n, v) => n + v.stock, 0),
          f: p.images.length,
        });
    }
  }
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C2340" } };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };

  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="estilo-perron-${kind}-${day}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

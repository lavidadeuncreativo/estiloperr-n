import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { listAllProducts } from "@/lib/panel/repo";
import { PanelLoading } from "@/components/panel/Loading";
import { ProductTable } from "@/components/panel/ProductTable";

export const metadata = { title: "Productos" };

export default function ProductosPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Productos />
    </Suspense>
  );
}

async function Productos() {
  await requireStaff();
  const products = await listAllProducts();
  const count = (s: string) => products.filter((p) => p.status === s).length;
  return (
    <>
      <div className="ptop">
        <div>
          <h1>Productos</h1>
          <p className="muted mt-1">
            {products.length} en total: {count("active")} visibles, {count("paused")} pausados y {count("draft")} en borrador.
          </p>
        </div>
        <Link className="btn btn-rosa" href="/panel/productos/nuevo">
          Nuevo producto
        </Link>
      </div>
      <ProductTable products={products} />
    </>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { getProductById } from "@/lib/panel/repo";
import { PanelLoading } from "@/components/panel/Loading";
import { ProductEditor } from "@/components/panel/ProductEditor";

export const metadata = { title: "Editar producto" };

export default function EditarPage({ params }: PageProps<"/panel/productos/[id]">) {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Editar params={params} />
    </Suspense>
  );
}

async function Editar({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const product = await getProductById(id);
  if (!product)
    return (
      <>
        <h1 className="text-5xl font-extrabold">Ese producto ya no existe</h1>
        <Link className="btn btn-tinta mt-4" href="/panel/productos">
          Volver a productos
        </Link>
      </>
    );
  return <ProductEditor key={product.id} product={product} />;
}

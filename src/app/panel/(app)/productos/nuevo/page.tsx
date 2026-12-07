import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { PanelLoading } from "@/components/panel/Loading";
import { ProductEditor } from "@/components/panel/ProductEditor";

export const metadata = { title: "Nuevo producto" };

export default function NuevoPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <Nuevo />
    </Suspense>
  );
}

async function Nuevo() {
  await requireStaff();
  return <ProductEditor product={null} />;
}

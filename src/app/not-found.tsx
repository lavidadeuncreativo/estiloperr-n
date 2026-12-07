import Link from "next/link";
import { Paw } from "@/components/Paw";

export default function NotFound() {
  return (
    <div className="grid min-h-[80svh] place-content-center px-5 pt-20 text-center">
      <Paw className="mx-auto h-16 w-16 text-salvia" />
      <h1 className="mt-6 text-6xl font-extrabold md:text-8xl">Aquí no hay nada que olfatear</h1>
      <p className="mx-auto mt-4 max-w-[40ch] text-lg">La página que buscas no existe o cambió de lugar.</p>
      <Link href="/tienda" className="btn btn-rosa mx-auto mt-8">
        Ir a la tienda
      </Link>
    </div>
  );
}

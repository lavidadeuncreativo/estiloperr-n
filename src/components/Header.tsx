"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Wordmark } from "./Wordmark";
import { cartCount, useCart } from "@/store/cart";
import { useHydrated } from "@/lib/useHydrated";

const NAV = [
  { href: "/tienda", label: "Tienda" },
  { href: "/#talla", label: "¿Qué talla es?" },
  { href: "/#perrhijos", label: "Perrhijos" },
];

export function Header() {
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const mounted = useHydrated();
  const [scrolled, setScrolled] = useState(false);
  const count = mounted ? cartCount(lines) : 0;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="site-header fixed inset-x-0 top-0 z-40 bg-hueso/92 shadow-[0_1px_0_rgb(28_35_64/0.08)] backdrop-blur-md transition-[background-color,box-shadow,backdrop-filter] duration-300"
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-5 md:h-20 md:px-10">
        <Link href="/" className="site-logo text-[1.65rem] leading-none transition-opacity duration-300 md:text-[2rem]" aria-label="Estilo Perrón, inicio">
          <Wordmark />
        </Link>
        <nav aria-label="Principal" className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 font-semibold transition-colors hover:bg-tinta/8">
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/tienda" className="nav-mobile ml-auto rounded-full px-3 py-2 font-semibold md:hidden">
          Tienda
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className=" inline-flex h-11 items-center gap-2 rounded-full bg-tinta pl-4 pr-1.5 font-semibold text-hueso md:ml-2"
          aria-label={`Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}`}
        >
          Carrito
          <span className={`grid h-8 min-w-8 place-items-center rounded-full px-2 text-sm tabular-nums transition-colors ${count ? "bg-rosa text-white" : "bg-hueso/15"}`}>
            {count}
          </span>
        </button>
      </div>
    </header>
  );
}

"use client";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { Wordmark } from "./Wordmark";

/** El único momento coreografiado del sitio: la placa con la foto sube, el nombre aparece y la huella cae en la ó. */
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.hero = "";
    return () => {
      delete document.documentElement.dataset.hero;
    };
  }, []);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(".hero-placa", { yPercent: 18, rotate: 4, opacity: 0, duration: 1.4 }, 0)
        .from(".hero-placa img", { scale: 1.2, duration: 2 }, 0)
        .from("[data-word]", { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.2)
        .from(".wm-paw", { yPercent: -260, rotate: -40, opacity: 0, duration: 0.9, ease: "back.out(2.6)" }, 1)
        .from(".hero-copy > *", { y: 24, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.6);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-rosa text-white" aria-labelledby="hero-title">
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-8 px-5 pt-24 md:grid-cols-[1.1fr_0.9fr] md:px-10 md:pt-28">
        <div className="hero-copy grid gap-6">
          <h1 id="hero-title" className="max-w-[12ch] text-[3rem] font-extrabold leading-[0.92] md:text-[5.2rem]">
            Tu perro ya tenía actitud. Aquí está el outfit.
          </h1>
          <p className="max-w-[36ch] text-lg text-white/90 md:text-xl">Ropa mexicana para perros, con tallas pensadas por raza y envío a todo México.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/tienda" className="btn bg-white text-rosa-deep hover:bg-hueso">
              Ver la tienda
            </Link>
            <Link href="#talla" className="btn btn-linea text-white hover:!bg-white hover:!text-rosa-deep hover:!shadow-none">
              ¿Qué talla es mi perro?
            </Link>
          </div>
        </div>
        <div className="hero-placa placa relative mx-auto aspect-[3/4] w-[min(78vw,460px)] overflow-hidden bg-salvia shadow-[0_40px_80px_-30px_rgb(28_35_64/0.6)] md:w-full md:max-w-[480px]">
          <Image
            src="/img/tnf-foto-8.webp"
            alt="Chihuahua blanco con chaleco puffer azul, parado sobre fondo verde salvia"
            fill
            priority
            sizes="(min-width: 768px) 480px, 78vw"
            className="object-cover object-[60%_50%]"
          />
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-cempa px-4 py-2 text-sm font-bold text-tinta">
            Puffer Sierra en azul
          </span>
        </div>
      </div>

      <div className="mt-6 overflow-hidden px-3 md:px-6" aria-hidden="true">
        <Wordmark className="block translate-y-[12%] text-[25.6vw] text-tinta [&_.wm-paw]:text-cempa [&_[data-word]]:inline-block" />
      </div>
    </section>
  );
}

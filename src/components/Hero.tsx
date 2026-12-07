"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { Wordmark } from "./Wordmark";

type Slide = { src: string; alt: string; label: string; href: string; pos: string };

const SLIDES: Slide[] = [
  {
    src: "/img/tnf-foto-8.webp",
    alt: "Chihuahua blanco con chaleco puffer azul sobre fondo verde salvia",
    label: "Puffer Sierra en azul",
    href: "/producto/puffer-sierra",
    pos: "object-[62%_50%] md:object-[50%_45%]",
  },
  {
    src: "/img/gap-foto-15.webp",
    alt: "Bull terrier con hoodie rosa, de pie sobre fondo verde",
    label: "Hoodie Barrio en rosa",
    href: "/producto/hoodie-barrio",
    pos: "object-[55%_50%] md:object-[50%_45%]",
  },
  {
    src: "/img/playera-mundial-foto-2.webp",
    alt: "Cocker spaniel acostado con jersey verde de futbol",
    label: "Jersey Cancha",
    href: "/producto/jersey-cancha",
    pos: "object-[50%_50%] md:object-[50%_40%]",
  },
  {
    src: "/img/tnf-foto-3.webp",
    alt: "Salchicha negro con chaleco puffer color vino",
    label: "Puffer Sierra en vino",
    href: "/producto/puffer-sierra",
    pos: "object-[50%_50%] md:object-[50%_45%]",
  },
  {
    src: "/img/oxxo-foto-1.webp",
    alt: "Pomerania con playera roja y amarilla sobre fondo verde",
    label: "Playera Tiendita",
    href: "/producto/playera-tiendita",
    pos: "object-[45%_50%] md:object-[50%_45%]",
  },
];

const DURATION = 6000;
const RM = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const getReduced = () => window.matchMedia(RM).matches;

/** Foto a pantalla completa que va cambiando. El nombre sube y la huella cae en la ó al cargar. */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const running = !paused && !hovering && !reduced;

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
      tl.from(".hero-stage", { scale: 1.12, duration: 2.2 }, 0)
        .from("[data-word]", { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.2)
        .from(".wm-paw", { yPercent: -260, rotate: -40, opacity: 0, duration: 0.9, ease: "back.out(2.6)" }, 1)
        .from(".hero-copy > *", { y: 24, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.6);
    }, root);
    return () => ctx.revert();
  }, []);

  const go = useCallback((i: number) => setIndex((i + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), DURATION);
    return () => window.clearTimeout(t);
  }, [index, running, go]);

  const slide = SLIDES[index];

  return (
    <section
      ref={root}
      className="hero-carrusel relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-tinta text-white"
      aria-labelledby="hero-title"
      aria-roledescription="carrusel"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div className="hero-stage absolute inset-x-0 bottom-0 top-[30%] -z-10 overflow-hidden md:top-0">
        {SLIDES.map((s, i) => (
          <div
            key={s.src}
            className="hero-slide absolute inset-0"
            data-active={i === index}
            aria-hidden={i !== index}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              sizes="100vw"
              className={`object-cover ${s.pos}`}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-tinta via-tinta/5 to-tinta/60 md:bg-gradient-to-r md:from-tinta/75 md:via-tinta/25 md:to-transparent" />
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 content-start gap-8 px-5 pt-28 md:content-center md:px-10 md:pt-24">
        <div className="hero-copy grid gap-6">
          <h1 id="hero-title" className="max-w-[12ch] text-[3rem] font-extrabold leading-[0.92] md:text-[5.2rem]">
            Tu perro ya tenía actitud. Aquí está el outfit.
          </h1>
          <p className="max-w-[34ch] text-lg text-white/90 md:text-xl">
            Ropa mexicana para perros, con tallas pensadas por raza y envío a todo México.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/tienda" className="btn btn-rosa">
              Ver la tienda
            </Link>
            <Link href="#talla" className="btn btn-linea text-white hover:!bg-white hover:!text-tinta hover:!shadow-none">
              ¿Qué talla es mi perro?
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 pb-4 pt-6 md:px-10">
        <Link
          href={slide.href}
          className="rounded-full bg-cempa px-4 py-2 text-sm font-bold text-tinta transition hover:bg-white"
          aria-live="polite"
        >
          Lo que trae puesto: {slide.label}
        </Link>
        <div className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              onClick={() => go(i)}
              className="hero-dot"
              data-active={i === index}
              data-running={running}
              aria-label={`Ver foto ${i + 1}: ${s.label}`}
              aria-current={i === index}
            >
              <span style={{ animationDuration: `${DURATION}ms` }} />
            </button>
          ))}
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="ml-1 grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/30"
              aria-label={paused ? "Reanudar fotos" : "Pausar fotos"}
            >
              {paused ? (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
                  <path d="M4 2.5v11l9-5.5z" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
                  <path d="M4 2h3v12H4zM9 2h3v12H9z" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden px-3 md:px-6" aria-hidden="true">
        <Wordmark className="block translate-y-[12%] text-[25.6vw] text-white [&_.wm-paw]:text-rosa [&_[data-word]]:inline-block" />
      </div>
    </section>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/useHydrated";
import { BREEDS, SIZE_CHART, sizeFromMeasures, type Breed } from "@/lib/sizes";
import type { Size } from "@/lib/types";
import { useCart } from "@/store/cart";

type Mode = "raza" | "medidas";

export function SizeFinder() {
  const setDog = useCart((s) => s.setDog);
  const storedName = useCart((s) => s.dogName);
  const setName = useCart((s) => s.setDogName);
  const name = useHydrated() ? storedName : "";
  const [mode, setMode] = useState<Mode>("raza");
  const [breed, setBreed] = useState<Breed | null>(null);
  const [back, setBack] = useState("");
  const [chest, setChest] = useState("");

  const backN = Number(back);
  const chestN = Number(chest);
  const measured = backN >= 10 && chestN >= 15 ? sizeFromMeasures(backN, chestN) : null;
  const size: Size | null = mode === "raza" ? (breed?.size ?? null) : measured;
  const note = mode === "raza" ? breed?.note : null;
  const who = name.trim() || "tu perro";

  useEffect(() => {
    if (size) setDog(size);
  }, [size, setDog]);

  return (
    <section id="talla" className="scroll-mt-20 bg-cempa px-5 py-24 md:px-10 md:py-32" aria-labelledby="talla-title">
      <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <h2 id="talla-title" className="max-w-[14ch] text-5xl font-extrabold md:text-7xl">
            ¿Qué talla es tu perro?
          </h2>
          <p className="mt-5 max-w-[46ch] text-lg">
            La pregunta que más nos hacen. Dinos su raza o sus medidas y te decimos la talla. La guardamos para que la tienda te la marque en cada prenda.
          </p>

          <div className="mt-8 field max-w-sm">
            <label htmlFor="dog-name">¿Cómo se llama? (opcional)</label>
            <input id="dog-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Canela, Rocky, Sr. Bigotes…" maxLength={24} autoComplete="off" />
          </div>

          <div role="radiogroup" aria-label="Cómo quieres calcular la talla" className="mt-8 inline-flex rounded-full bg-hueso p-1">
            {(["raza", "medidas"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-full px-5 py-2.5 font-semibold transition-colors ${mode === m ? "bg-tinta text-hueso" : "hover:bg-tinta/8"}`}
              >
                {m === "raza" ? "Por raza" : "Con cinta métrica"}
              </button>
            ))}
          </div>

          {mode === "raza" ? (
            <div role="radiogroup" aria-label="Raza" className="mt-6 flex flex-wrap gap-2">
              {BREEDS.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={breed?.id === b.id} onClick={() => setBreed(b)} className="tag-opt bg-hueso/60">
                  {b.name}
                </button>
              ))}
              <button type="button" onClick={() => setMode("medidas")} className="tag-opt bg-hueso/60">
                Criollito o mezcla
              </button>
            </div>
          ) : (
            <div className="mt-6 grid max-w-md grid-cols-2 gap-4">
              <div className="field">
                <label htmlFor="back">Espalda (cm)</label>
                <input id="back" inputMode="decimal" value={back} onChange={(e) => setBack(e.target.value.replace(/[^\d.]/g, ""))} placeholder="32" aria-describedby="back-help" />
                <p id="back-help" className="text-sm text-tinta-soft">Del cuello al inicio de la cola.</p>
              </div>
              <div className="field">
                <label htmlFor="chest">Pecho (cm)</label>
                <input id="chest" inputMode="decimal" value={chest} onChange={(e) => setChest(e.target.value.replace(/[^\d.]/g, ""))} placeholder="48" aria-describedby="chest-help" />
                <p id="chest-help" className="text-sm text-tinta-soft">Lo más ancho, detrás de las patas.</p>
              </div>
            </div>
          )}
        </div>

        <div className="relative grid min-h-[420px] place-items-center rounded-[40px] bg-hueso p-8 text-center" aria-live="polite">
          {size ? (
            <div>
              <p className="text-lg">La talla de {who} es</p>
              <p key={size} className="display my-2 animate-[talla_0.6s_var(--ease-brinco)] text-[11rem] text-rosa md:text-[14rem]">
                {size}
              </p>
              <p className="mx-auto max-w-[32ch] text-tinta-soft">
                Espalda de {SIZE_CHART[size].back[0]} a {SIZE_CHART[size].back[1]} cm, pecho de {SIZE_CHART[size].chest[0]} a {SIZE_CHART[size].chest[1]} cm.
                {note ? ` ${note}` : ""}
              </p>
              <Link href={`/tienda?talla=${size}`} className="btn btn-tinta mt-6">
                Ver lo que hay en talla {size}
              </Link>
              <p className="mt-4 text-sm text-tinta-soft">Si no le queda, el cambio de talla va por nuestra cuenta.</p>
            </div>
          ) : (
            <div className="max-w-[30ch]">
              <p className="display text-[9rem] text-tinta/10">?</p>
              <p className="text-lg">Elige su raza o escribe sus medidas y aquí aparece su talla.</p>
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes talla { from { transform: scale(.6) rotate(-8deg); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
    </section>
  );
}

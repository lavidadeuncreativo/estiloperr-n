"use client";
import { useState, useTransition } from "react";
import { saveSettingsAction, uploadPhotoAction } from "@/app/panel/actions";
import type { StoreSettings } from "@/lib/types";
import { StorePopup } from "../StorePopup";
import { useGuide } from "./Guide";
import { useToast } from "./Toaster";

/** ISO → valor para <input type="datetime-local"> en hora de la computadora. */
const toLocal = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : "");

const pesos = (c: number) => String(c / 100);
const cents = (s: string) => Math.max(0, Math.round((Number(s.replace(/[$,\s]/g, "")) || 0) * 100));

function popupStatus(p: StoreSettings["popup"]) {
  const now = Date.now();
  if (!p.enabled) return { text: "Apagado", cls: "st-draft" };
  if (p.startsAt && now < +new Date(p.startsAt)) return { text: "Programado", cls: "st-pendiente" };
  if (p.endsAt && now > +new Date(p.endsAt)) return { text: "Ya terminó", cls: "st-draft" };
  return { text: "Se está mostrando", cls: "st-active" };
}

export function StoreSettingsForm({ initial, photos }: { initial: StoreSettings; photos: string[] }) {
  const toast = useToast();
  const guide = useGuide();
  const [pending, start] = useTransition();
  const [s, setS] = useState(initial);
  const [wa, setWa] = useState(initial.whatsapp.replace(/^52/, ""));
  const [free, setFree] = useState(pesos(initial.freeShippingFromCents));
  const [ship, setShip] = useState(pesos(initial.shippingCents));
  const [dirty, setDirty] = useState(false);
  const p = s.popup;
  const setP = (patch: Partial<StoreSettings["popup"]>) => {
    setS({ ...s, popup: { ...p, ...patch } });
    setDirty(true);
  };
  const st = popupStatus(p);

  const save = () =>
    start(async () => {
      const r = await saveSettingsAction({
        whatsapp: wa,
        freeShippingFromCents: cents(free),
        shippingCents: cents(ship),
        announcement: s.announcement,
        popup: { enabled: p.enabled, title: p.title, body: p.body, ctaLabel: p.ctaLabel, ctaHref: p.ctaHref, imageUrl: p.imageUrl, startsAt: p.startsAt, endsAt: p.endsAt, delaySeconds: p.delaySeconds, frequency: p.frequency },
      });
      toast(r.ok ? "Listo, tu tienda ya tiene los cambios." : r.error);
      if (r.ok) {
        setDirty(false);
        guide("whatsapp");
        if (p.enabled) guide("popup");
      }
    });

  async function upload(file: File) {
    const fd = new FormData();
    fd.set("file", file);
    const r = await uploadPhotoAction(fd);
    if (r.ok) setP({ imageUrl: r.url });
    else toast(r.error);
  }

  return (
    <div className="ed">
      <div className="grid gap-4">
        <section className="card" aria-labelledby="t-wa">
          <h2 id="t-wa">WhatsApp</h2>
          <div className="field">
            <label htmlFor="wa">Número donde te llegan pedidos y cotizaciones</label>
            <input
              id="wa"
              inputMode="tel"
              value={wa}
              onChange={(e) => {
                setWa(e.target.value);
                setDirty(true);
              }}
              placeholder="442 200 6408"
            />
          </div>
          <p className="small muted mt-2">10 dígitos. Lo usan el botón verde, “Pedir por WhatsApp” del carrito y “Cotizar” de cada producto, con el mensaje ya escrito.</p>
        </section>

        <section className="card" aria-labelledby="t-env">
          <h2 id="t-env">Envío</h2>
          <div className="grid2">
            <div className="field">
              <label htmlFor="free">Envío gratis desde (MXN)</label>
              <input id="free" inputMode="decimal" value={free} onChange={(e) => (setFree(e.target.value), setDirty(true))} />
            </div>
            <div className="field">
              <label htmlFor="ship">Costo de envío si no llega (MXN)</label>
              <input id="ship" inputMode="decimal" value={ship} onChange={(e) => (setShip(e.target.value), setDirty(true))} />
            </div>
          </div>
          <div className="field mt-4">
            <label htmlFor="ann">Frase de la cinta amarilla del inicio</label>
            <input id="ann" value={s.announcement} maxLength={120} onChange={(e) => (setS({ ...s, announcement: e.target.value }), setDirty(true))} />
          </div>
        </section>
      </div>

      <section id="popup" className="card scroll-mt-6" aria-labelledby="t-pop">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-pop" className="!mb-0">
            Popup de la tienda
          </h2>
          <span className={`st ${st.cls}`}>{st.text}</span>
        </div>
        <p className="small muted mb-4 mt-2">Un aviso que sale al entrar: una promoción, un lanzamiento o un aviso de envíos. Nunca sale mientras pagan.</p>

        <div className="mb-4 flex items-center gap-3 font-semibold">
          <button type="button" className="switch" role="switch" aria-checked={p.enabled} onClick={() => setP({ enabled: !p.enabled })} aria-labelledby="pop-on" />
          <span id="pop-on">Mostrar popup en la tienda</span>
        </div>

        <div className="grid gap-4">
          <div className="field">
            <label htmlFor="pt">Título</label>
            <input id="pt" value={p.title} maxLength={80} onChange={(e) => setP({ title: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pb">Texto</label>
            <textarea id="pb" rows={2} value={p.body} maxLength={240} onChange={(e) => setP({ body: e.target.value })} />
          </div>
          <div className="grid2">
            <div className="field">
              <label htmlFor="pc">Texto del botón</label>
              <input id="pc" value={p.ctaLabel} maxLength={40} onChange={(e) => setP({ ctaLabel: e.target.value })} placeholder="Ver la tienda" />
            </div>
            <div className="field">
              <label htmlFor="ph">El botón lleva a</label>
              <input id="ph" value={p.ctaHref} onChange={(e) => setP({ ctaHref: e.target.value })} placeholder="/tienda" />
            </div>
          </div>

          <fieldset>
            <legend className="lbl mb-2">Foto</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="tag" aria-pressed={!p.imageUrl} onClick={() => setP({ imageUrl: "" })}>
                Sin foto
              </button>
              {photos.map((u) => (
                <button key={u} type="button" aria-pressed={p.imageUrl === u} aria-label="Usar esta foto" onClick={() => setP({ imageUrl: u })} className={`h-12 w-12 overflow-hidden rounded-xl ${p.imageUrl === u ? "ring-[3px] ring-rosa" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              <label className="tag inline-flex cursor-pointer items-center">
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
                Subir otra
              </label>
            </div>
          </fieldset>

          <div className="grid2">
            <div className="field">
              <label htmlFor="ps">Empieza</label>
              <input id="ps" type="datetime-local" value={toLocal(p.startsAt)} onChange={(e) => setP({ startsAt: fromLocal(e.target.value) })} />
            </div>
            <div className="field">
              <label htmlFor="pe">Termina</label>
              <input id="pe" type="datetime-local" value={toLocal(p.endsAt)} onChange={(e) => setP({ endsAt: fromLocal(e.target.value) })} />
            </div>
          </div>
          <p className="small muted -mt-2">Déjalas vacías para que se muestre desde ya y hasta que lo apagues.</p>

          <div className="grid2">
            <div className="field">
              <label htmlFor="pd">Aparece después de</label>
              <select id="pd" value={p.delaySeconds} onChange={(e) => setP({ delaySeconds: Number(e.target.value) })}>
                {[0, 2, 4, 8, 15, 30].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? "Al entrar" : `${n} segundos`}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pf">A la misma persona</label>
              <select id="pf" value={p.frequency} onChange={(e) => setP({ frequency: e.target.value as StoreSettings["popup"]["frequency"] })}>
                <option value="once">Solo una vez</option>
                <option value="daily">Una vez al día</option>
                <option value="session">Cada que vuelve a entrar</option>
              </select>
            </div>
          </div>
        </div>

        <p className="lbl mb-2 mt-6">Así se ve</p>
        <div className="pv">
          <StorePopup popup={p} preview />
        </div>
      </section>

      <div className="savebar" style={{ gridColumn: "1 / -1" }}>
        <span>{dirty ? "Tienes cambios sin guardar" : "Todo guardado"}</span>
        <button type="button" className="btn btn-rosa btn-sm" disabled={pending} onClick={save}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

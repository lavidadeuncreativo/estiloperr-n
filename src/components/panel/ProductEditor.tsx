"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProductsAction, saveProductAction, uploadPhotoAction } from "@/app/panel/actions";
import { SIZES } from "@/lib/sizes";
import { CATEGORY_LABELS, type Category, type Product, type ProductStatus, type Size } from "@/lib/types";
import { useGuide } from "./Guide";
import { useToast } from "./Toaster";

type Img = { url: string; color: string | null; storagePath: string | null };
type Color = { name: string; hex: string };

const toPesos = (c: number | null) => (c ? String(c / 100) : "");
const toCents = (s: string) => {
  const n = Number(String(s).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

/** Achica la foto en el navegador (máx. 1600 px, WebP) para que suba rápido aun con datos del cel. */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error("No pudimos leer esa imagen. Prueba con una foto JPG o PNG.");
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const webp = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.84));
  if (webp && webp.type === "image/webp") return webp;
  return (await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85)))!;
}

export function ProductEditor({ product }: { product: Product | null }) {
  const router = useRouter();
  const toast = useToast();
  const guide = useGuide();
  const [saving, startSave] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);

  const initColors: Color[] = product
    ? Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()).map(([name, hex]) => ({ name, hex }))
    : [{ name: "Negro", hex: "#1d1e22" }];
  const [name, setName] = useState(product?.name ?? "");
  const [tagline, setTagline] = useState(product?.tagline ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [details, setDetails] = useState(product?.details.join("\n") ?? "");
  const [category, setCategory] = useState<Category>(product?.category ?? "hoodies");
  const [price, setPrice] = useState(toPesos(product?.priceCents ?? null));
  const [compare, setCompare] = useState(toPesos(product?.compareAtCents ?? null));
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? "draft");
  const [isNew, setIsNew] = useState(product?.isNew ?? true);
  const [colors, setColors] = useState<Color[]>(initColors.length ? initColors : [{ name: "Único", hex: "#1c2340" }]);
  const [sizes, setSizes] = useState<Size[]>(product ? SIZES.filter((s) => product.variants.some((v) => v.size === s)) : ["S", "M", "L"]);
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries((product?.variants ?? []).map((v) => [`${v.color}|${v.size}`, v.stock])));
  const [images, setImages] = useState<Img[]>(() => (product?.images ?? []).map((i) => ({ url: i.url, color: i.color ?? null, storagePath: i.storagePath ?? null })));

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDirty(true);
  };

  const renameColor = (i: number, next: string) => {
    const prev = colors[i].name;
    setColors(colors.map((c, j) => (j === i ? { ...c, name: next } : c)));
    setStock(Object.fromEntries(Object.entries(stock).map(([k, v]) => [k.startsWith(`${prev}|`) ? `${next}|${k.split("|")[1]}` : k, v])));
    setImages(images.map((im) => (im.color === prev ? { ...im, color: next } : im)));
    setDirty(true);
  };

  async function addFiles(files: FileList | File[]) {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setUploading((n) => n + list.length);
    const color = colors.length === 1 ? colors[0].name : null;
    for (const f of list) {
      try {
        const blob = await compress(f);
        const fd = new FormData();
        fd.set("file", new File([blob], `foto.${blob.type === "image/webp" ? "webp" : "jpg"}`, { type: blob.type }));
        const r = await uploadPhotoAction(fd);
        if (!r.ok) throw new Error(r.error);
        setImages((imgs) => [...imgs, { url: r.url, color, storagePath: r.storagePath }]);
        setDirty(true);
        guide("foto");
      } catch (e) {
        toast(e instanceof Error ? e.message : "No se pudo subir una foto.");
      }
      setUploading((n) => n - 1);
    }
  }

  const total = colors.reduce((n, c) => n + sizes.reduce((m, s) => m + (stock[`${c.name}|${s}`] ?? 0), 0), 0);

  function save() {
    const e: Record<string, string> = {};
    const priceCents = toCents(price);
    const compareCents = toCents(compare);
    if (name.trim().length < 2) e.name = "Ponle un nombre.";
    if (!priceCents) e.price = "Escribe un precio mayor a 0.";
    const names = colors.map((c) => c.name.trim().toLowerCase());
    if (names.some((n) => !n) || new Set(names).size !== names.length) e.colors = "Cada color necesita un nombre distinto.";
    if (!sizes.length) e.sizes = "Elige al menos una talla.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast("Revisa lo marcado en rosa.");
      return;
    }
    startSave(async () => {
      const r = await saveProductAction({
        id: product?.id,
        name,
        tagline,
        description,
        details: details.split("\n").map((s) => s.trim()).filter(Boolean),
        category,
        priceCents,
        compareAtCents: compareCents && priceCents && compareCents > priceCents ? compareCents : null,
        status,
        isNew,
        colors: colors.map((c) => ({ name: c.name.trim(), hex: c.hex })),
        sizes,
        stock: Object.fromEntries(colors.flatMap((c) => sizes.map((s) => [`${c.name.trim()}|${s}`, Math.max(0, Math.floor(stock[`${c.name}|${s}`] ?? 0))]))),
        images,
      });
      if (!r.ok) {
        toast(r.error);
        return;
      }
      guide("producto");
      if (product?.status === "active" && status !== "active") guide("visibles");
      toast(product ? "Cambios guardados." : "Producto guardado.");
      setDirty(false);
      router.push("/panel/productos");
      router.refresh();
    });
  }

  const err = (k: string) => (errors[k] ? <p className="err">{errors[k]}</p> : null);

  return (
    <>
      <div className="ptop">
        <div>
          <Link className="small muted" href="/panel/productos">
            ← Productos
          </Link>
          <h1 className="mt-1">{product ? name || "Producto" : "Nuevo producto"}</h1>
        </div>
        {product && product.status === "active" ? (
          <Link className="btn btn-suave btn-sm" href={`/producto/${product.slug}`} target="_blank">
            Ver en la tienda
          </Link>
        ) : null}
      </div>

      <div className="ed">
        <div className="grid gap-4">
          <section className="card" aria-labelledby="ed-f">
            <h2 id="ed-f">Fotos</h2>
            <p className="small muted -mt-2 mb-4">La primera es la portada. Asigna cada foto a su color para que la galería cambie cuando el cliente elija color.</p>
            <div className="fotos">
              {images.map((im, i) => (
                <div key={im.url + i} className="foto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.url} alt={`Foto ${i + 1}`} />
                  {i === 0 ? <span className="pill cover">Portada</span> : null}
                  <select
                    aria-label={`Color de la foto ${i + 1}`}
                    value={im.color ?? ""}
                    onChange={(e) => touch(setImages)(images.map((x, j) => (j === i ? { ...x, color: e.target.value || null } : x)))}
                  >
                    <option value="">Todos los colores</option>
                    {colors.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <div className="acts">
                    <button type="button" aria-label="Mover antes" disabled={i === 0} onClick={() => touch(setImages)(swap(images, i, i - 1))}>
                      ←
                    </button>
                    <button type="button" aria-label="Mover después" disabled={i === images.length - 1} onClick={() => touch(setImages)(swap(images, i, i + 1))}>
                      →
                    </button>
                    <button type="button" aria-label={`Quitar foto ${i + 1}`} className="ml-auto" onClick={() => touch(setImages)(images.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  </div>
                </div>
              ))}
              <label
                className={`drop ${over ? "over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  void addFiles(e.dataTransfer.files);
                }}
              >
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => e.target.files && void addFiles(e.target.files)} />
                <span className="font-semibold">Subir fotos</span>
                <span className="muted">o arrástralas aquí</span>
              </label>
              <label className="drop">
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => e.target.files && void addFiles(e.target.files)} />
                <span className="font-semibold">Tomar foto</span>
                <span className="muted">con la cámara del cel</span>
              </label>
            </div>
            {uploading ? (
              <p className="small mt-3" aria-live="polite">
                Subiendo {uploading} {uploading === 1 ? "foto" : "fotos"}…
              </p>
            ) : null}
          </section>

          <section className="card" aria-labelledby="ed-d">
            <h2 id="ed-d">Lo básico</h2>
            <div className="grid gap-4">
              <div className="field">
                <label htmlFor="e-name">Nombre</label>
                <input id="e-name" value={name} onChange={(e) => touch(setName)(e.target.value)} placeholder="Hoodie Barrio" aria-invalid={!!errors.name} maxLength={80} />
                {err("name")}
              </div>
              <div className="field">
                <label htmlFor="e-tag">Frase corta</label>
                <input id="e-tag" value={tagline} onChange={(e) => touch(setTagline)(e.target.value)} maxLength={120} placeholder="El de diario. Para el parque, la siesta y la foto." />
              </div>
              <div className="field">
                <label htmlFor="e-desc">Descripción</label>
                <textarea id="e-desc" rows={4} value={description} onChange={(e) => touch(setDescription)(e.target.value)} maxLength={2000} />
              </div>
              <div className="field">
                <label htmlFor="e-det">Detalles (uno por renglón)</label>
                <textarea id="e-det" rows={3} value={details} onChange={(e) => touch(setDetails)(e.target.value)} placeholder={"Felpa 80% algodón\nLavar en frío"} />
              </div>
              <div className="grid2">
                <div className="field">
                  <label htmlFor="e-cat">Categoría</label>
                  <select id="e-cat" value={category} onChange={(e) => touch(setCategory)(e.target.value as Category)}>
                    {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="e-new">Etiqueta</label>
                  <select id="e-new" value={isNew ? "1" : "0"} onChange={(e) => touch(setIsNew)(e.target.value === "1")}>
                    <option value="1">Mostrar “Nuevo”</option>
                    <option value="0">Sin etiqueta</option>
                  </select>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="grid gap-4">
          <section className="card" aria-labelledby="ed-s">
            <h2 id="ed-s">¿Se ve en la tienda?</h2>
            <div role="radiogroup" aria-labelledby="ed-s" className="chips">
              {(
                [
                  ["active", "Sí, visible"],
                  ["paused", "Pausado"],
                  ["draft", "Borrador"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" className="tag" role="radio" aria-checked={status === k} onClick={() => touch(setStatus)(k)}>
                  {l}
                </button>
              ))}
            </div>
            <p className="small muted mt-3">
              {status === "active" ? "Tus clientes lo ven y lo pueden comprar." : status === "paused" ? "Escondido de la tienda. Conserva fotos y piezas." : "Solo tú lo ves mientras lo terminas."}
            </p>
          </section>

          <section className="card" aria-labelledby="ed-p">
            <h2 id="ed-p">Precio</h2>
            <div className="grid2">
              <div className="field">
                <label htmlFor="e-price">Precio (MXN)</label>
                <input id="e-price" inputMode="decimal" value={price} onChange={(e) => touch(setPrice)(e.target.value)} placeholder="549" aria-invalid={!!errors.price} />
                {err("price")}
              </div>
              <div className="field">
                <label htmlFor="e-cmp">Precio antes (opcional)</label>
                <input id="e-cmp" inputMode="decimal" value={compare} onChange={(e) => touch(setCompare)(e.target.value)} placeholder="Para mostrar rebaja" />
              </div>
            </div>
          </section>

          <section className="card" aria-labelledby="ed-v">
            <h2 id="ed-v">Colores y tallas</h2>
            <div className="colores">
              {colors.map((c, i) => (
                <div key={i} className="row">
                  <input type="color" value={c.hex} aria-label={`Tono del color ${i + 1}`} onChange={(e) => touch(setColors)(colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} />
                  <input className="inp" value={c.name} aria-label={`Nombre del color ${i + 1}`} placeholder="Nombre del color" onChange={(e) => renameColor(i, e.target.value)} />
                  <button type="button" className="btn btn-suave btn-sm" disabled={colors.length === 1} aria-label={`Quitar color ${c.name}`} onClick={() => touch(setColors)(colors.filter((_, j) => j !== i))}>
                    Quitar
                  </button>
                </div>
              ))}
            </div>
            {err("colors")}
            <button type="button" className="btn btn-linea btn-sm mt-3" onClick={() => touch(setColors)([...colors, { name: `Color ${colors.length + 1}`, hex: "#e4007c" }])}>
              Agregar color
            </button>

            <p className="lbl mb-2 mt-6">Tallas que manejas</p>
            <div className="chips">
              {SIZES.map((s) => (
                <button key={s} type="button" className="tag" aria-pressed={sizes.includes(s)} onClick={() => touch(setSizes)(sizes.includes(s) ? sizes.filter((x) => x !== s) : SIZES.filter((x) => x === s || sizes.includes(x)))}>
                  {s}
                </button>
              ))}
            </div>
            {err("sizes")}

            <p className="lbl mb-1 mt-6">Piezas en existencia</p>
            <p className="small muted mb-2">Escribe cuántas tienes de cada combinación. En 0 se marca agotada.</p>
            <div className="scroll">
              <table className="stockm">
                <thead>
                  <tr>
                    <th>Color</th>
                    {sizes.map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {colors.map((c) => (
                    <tr key={c.name}>
                      <th scope="row" className="whitespace-nowrap text-left font-semibold text-tinta">
                        <i className="mr-1.5 inline-block h-3 w-3 rounded-full align-[-1px]" style={{ background: c.hex }} />
                        {c.name}
                        {images.some((im) => im.color === c.name) ? null : <span className="small muted"> (sin foto)</span>}
                      </th>
                      {sizes.map((s) => {
                        const k = `${c.name}|${s}`;
                        const n = stock[k] ?? 0;
                        return (
                          <td key={s}>
                            <input
                              inputMode="numeric"
                              className={n ? "" : "cero"}
                              value={n}
                              aria-label={`Piezas de ${c.name} talla ${s}`}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => touch(setStock)({ ...stock, [k]: Math.min(9999, Math.max(0, parseInt(e.target.value.replace(/\D/g, "") || "0", 10))) })}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted mt-2">
              Total: <b className="num">{total}</b> piezas
            </p>
          </section>

          {product ? (
            <section className="card">
              <h2>Zona de cuidado</h2>
              <p className="small muted -mt-2 mb-4">Si solo quieres esconderla un rato, mejor páusala.</p>
              <button
                type="button"
                className="btn btn-linea btn-sm text-rosa-deep"
                onClick={() => {
                  if (!window.confirm(`¿Borrar ${product.name} para siempre?`)) return;
                  startSave(async () => {
                    const r = await deleteProductsAction([product.id]);
                    toast(r.ok ? "Producto borrado." : r.error);
                    if (r.ok) router.push("/panel/productos");
                  });
                }}
              >
                Borrar producto
              </button>
            </section>
          ) : null}
        </div>
      </div>

      <div className="savebar">
        <span>{dirty ? "Tienes cambios sin guardar" : product ? "Todo guardado" : "Producto nuevo"}</span>
        <div className="flex gap-2">
          <Link className="btn btn-sm text-hueso" href="/panel/productos">
            Cancelar
          </Link>
          <button type="button" className="btn btn-rosa btn-sm" disabled={saving || uploading > 0} onClick={save}>
            {saving ? "Guardando…" : product ? "Guardar cambios" : "Guardar producto"}
          </button>
        </div>
      </div>
    </>
  );
}

function swap<T>(arr: T[], i: number, j: number) {
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

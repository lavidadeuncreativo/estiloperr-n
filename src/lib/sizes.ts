import type { Size } from "./types";

export const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];

/** Medidas en cm. Espalda: del cuello al inicio de la cola. Pecho: contorno detrás de las patas delanteras. */
export const SIZE_CHART: Record<Size, { back: [number, number]; chest: [number, number]; weight: string }> = {
  XS: { back: [20, 25], chest: [30, 38], weight: "1 a 3 kg" },
  S: { back: [25, 31], chest: [38, 46], weight: "3 a 6 kg" },
  M: { back: [31, 37], chest: [46, 55], weight: "6 a 11 kg" },
  L: { back: [37, 44], chest: [55, 66], weight: "11 a 20 kg" },
  XL: { back: [44, 52], chest: [66, 78], weight: "20 a 32 kg" },
};

export type Breed = { id: string; name: string; size: Size; note?: string };

export const BREEDS: Breed[] = [
  { id: "chihuahua", name: "Chihuahua", size: "XS" },
  { id: "pomerania", name: "Pomerania", size: "XS", note: "Si tiene mucho pelo, pide S." },
  { id: "yorkie", name: "Yorkie", size: "XS" },
  { id: "maltes", name: "Maltés", size: "S" },
  { id: "salchicha", name: "Salchicha", size: "M", note: "Espalda larga y pecho angosto: mide su espalda para confirmar." },
  { id: "pug", name: "Pug", size: "M", note: "Pecho ancho: guíate por el pecho, no por la espalda." },
  { id: "frenchie", name: "Bulldog francés", size: "M", note: "Pecho ancho: si duda entre dos, la más grande." },
  { id: "schnauzer", name: "Schnauzer mini", size: "M" },
  { id: "beagle", name: "Beagle", size: "L" },
  { id: "cocker", name: "Cocker", size: "L" },
  { id: "bullterrier", name: "Bull terrier", size: "L" },
  { id: "labrador", name: "Labrador", size: "XL" },
];

/** Recomienda una talla con medidas reales. El pecho manda, porque es donde aprieta. */
export function sizeFromMeasures(backCm: number, chestCm: number): Size {
  const byChest = SIZES.find((s) => chestCm <= SIZE_CHART[s].chest[1]) ?? "XL";
  const byBack = SIZES.find((s) => backCm <= SIZE_CHART[s].back[1]) ?? "XL";
  return SIZES.indexOf(byChest) >= SIZES.indexOf(byBack) ? byChest : byBack;
}

"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, Size } from "@/lib/types";

type CartState = {
  lines: CartLine[];
  open: boolean;
  /** Talla que recomendó el buscador de tallas, para preseleccionarla en las fichas. */
  dogSize: Size | null;
  dogName: string;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setDog: (size: Size | null) => void;
  setDogName: (name: string) => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      dogSize: null,
      dogName: "",
      add: (line, qty = 1) =>
        set((s) => {
          const found = s.lines.find((l) => l.variantId === line.variantId);
          const lines = found
            ? s.lines.map((l) => (l.variantId === line.variantId ? { ...l, qty: Math.min(10, l.qty + qty) } : l))
            : [...s.lines, { ...line, qty }];
          return { lines, open: true };
        }),
      setQty: (variantId, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.variantId !== variantId) : s.lines.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(10, qty) } : l)),
        })),
      remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      setDog: (dogSize) => set({ dogSize }),
      setDogName: (dogName) => set({ dogName }),
    }),
    {
      name: "estilo-perron-carrito",
      partialize: (s) => ({ lines: s.lines, dogSize: s.dogSize, dogName: s.dogName }),
    },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty, 0);
}
export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty * l.unitCents, 0);
}

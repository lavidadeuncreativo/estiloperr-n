import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** true solo en el navegador, después de hidratar. Evita que el carrito guardado no coincida con el HTML del servidor. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

const Ctx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Avisos cortos abajo de la pantalla ("Cambios guardados"). */
export function Toaster({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState(false);
  const t = useRef<number>(0);
  const show = useCallback((m: string) => {
    setMsg(m);
    setOn(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOn(false), 3200);
  }, []);
  return (
    <Ctx value={show}>
      {children}
      <div className={`toast ${on ? "on" : ""}`} role="status" aria-live="polite">
        {msg}
      </div>
    </Ctx>
  );
}

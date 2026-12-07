import type { Metadata } from "next";
import "./panel.css";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel Estilo Perrón" },
  robots: { index: false, follow: false },
};

export default function PanelRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-hueso">{children}</div>;
}

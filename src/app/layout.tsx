import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const bricolage = localFont({
  src: "../fonts/bricolage.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});
const instrument = localFont({
  src: "../fonts/instrument.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Estilo Perrón · Ropa para perros con actitud",
    template: "%s · Estilo Perrón",
  },
  description: "Ropa mexicana para perros con actitud. Hoodies, chamarras y playeras con tallas pensadas por raza. Envío a todo México.",
  openGraph: {
    locale: "es_MX",
    type: "website",
    siteName: "Estilo Perrón",
    images: ["/img/tnf-foto-8.webp"],
  },
};

export const viewport: Viewport = {
  themeColor: "#e4007c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX" className={`${bricolage.variable} ${instrument.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

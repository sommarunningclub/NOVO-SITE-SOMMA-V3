import type { Metadata, Viewport } from "next";
import { Archivo, Azeret_Mono } from "next/font/google";

/** Grotesca larga para títulos e números, no espírito do logotipo. */
const display = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-cf-display",
  display: "swap",
});

/** Mono para rótulos, numeração e meses. */
const mono = Azeret_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-cf-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SOMMA Insider 2027 · Confra 2026",
  description: "Apresentação interna dos Insiders do SOMMA Club: retrospectiva de 2026 e direção para 2027.",
  robots: { index: false, follow: false },
  alternates: { canonical: "https://sommaclub.com.br/ppt-confra-2026" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#141414",
};

export default function ConfraLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${mono.variable}`}>{children}</div>;
}

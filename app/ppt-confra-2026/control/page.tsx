import type { Metadata, Viewport } from "next";
import { Controle } from "../_controle";
import { Gate } from "../_gate";
import { canalAoVivo, temAcesso } from "../auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Controle · SOMMA Insider 2027",
  // No iPhone, "Adicionar à Tela de Início" abre como aplicativo, em tela cheia.
  appleWebApp: { capable: true, title: "Controle Confra", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#141414",
};

/** Controle da apresentação pelo celular. O telão fica em /ppt-confra-2026/live. */
export default async function PptConfra2026ControlPage() {
  if (!(await temAcesso())) return <Gate />;
  return <Controle canal={canalAoVivo()} />;
}

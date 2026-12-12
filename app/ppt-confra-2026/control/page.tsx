import type { Metadata, Viewport } from "next";
import { Controle } from "../_controle";
import { Gate } from "../_gate";
import { canalAoVivo, chaveControleValida, temAcesso } from "../auth";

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

/**
 * Controle da apresentação pelo celular. O telão fica em /ppt-confra-2026/live.
 * Entra com o código de acesso ou direto pelo link copiado dentro do deck.
 */
export default async function PptConfra2026ControlPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams;
  if (!chaveControleValida(k) && !(await temAcesso())) return <Gate />;
  return <Controle canal={canalAoVivo()} />;
}

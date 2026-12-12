import type { Metadata, Viewport } from "next";
import { Plateia } from "../_deck";
import { Gate } from "../_gate";
import { canalPlateia, chavePlateiaValida, temAcesso } from "../auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Acompanhe · SOMMA Insider 2027" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#141414" };

/**
 * Acompanhar pelo celular: mostra o slide em que o telão está, sem controle.
 * Quem chega pelo QR da capa entra direto; sem a chave, vale o código de acesso.
 */
export default async function PptConfra2026VerPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams;
  if (!chavePlateiaValida(k) && !(await temAcesso())) return <Gate />;
  return <Plateia canal={canalPlateia()} />;
}

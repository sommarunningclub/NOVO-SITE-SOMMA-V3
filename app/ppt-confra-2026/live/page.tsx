import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { Deck } from "../_deck";
import { Gate } from "../_gate";
import { canalAoVivo, temAcesso } from "../auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Telão · SOMMA Insider 2027" };

/**
 * Telão: o mesmo deck, ligado ao controle do celular.
 * Abra neste endereço o computador que vai para o projetor.
 */
export default async function PptConfra2026LivePage() {
  if (!(await temAcesso())) return <Gate />;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "sommaclub.com.br";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const urlControle = `${proto}://${host}/ppt-confra-2026/control`;
  const qrControle = await QRCode.toString(urlControle, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#141414", light: "#F7F7F7" },
  });

  return <Deck canal={canalAoVivo()} qrControle={qrControle} urlControle={urlControle.replace(/^https?:\/\//, "")} />;
}

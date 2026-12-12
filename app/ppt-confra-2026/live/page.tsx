import type { Metadata } from "next";
import { Deck } from "../_deck";
import { Gate } from "../_gate";
import { canalAoVivo, canalPlateia, temAcesso } from "../auth";
import { origem, qr, qrDaPlateia } from "../_servidor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Telão · SOMMA Insider 2027" };

/**
 * Telão: o mesmo deck, ligado ao controle do celular e repetindo o slide atual
 * para quem acompanha pelo QR da capa. Abra neste endereço o computador que
 * vai para o projetor.
 */
export default async function PptConfra2026LivePage() {
  if (!(await temAcesso())) return <Gate />;

  const urlControle = `${await origem()}/ppt-confra-2026/control`;
  return (
    <Deck
      canal={canalAoVivo()}
      canalPlateia={canalPlateia()}
      qrControle={await qr(urlControle)}
      urlControle={urlControle.replace(/^https?:\/\//, "")}
      {...(await qrDaPlateia())}
    />
  );
}

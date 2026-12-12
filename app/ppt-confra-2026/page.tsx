import { Deck } from "./_deck";
import { Gate } from "./_gate";
import { canalAoVivo, canalPlateia, temAcesso } from "./auth";
import { linksDoControle, qrDaPlateia } from "./_servidor";

export const dynamic = "force-dynamic";

/**
 * O deck. Em tela grande (computador, TV) ele já obedece ao controle do
 * celular, sem precisar abrir /live; /live só acrescenta a tela de preparo.
 */
export default async function PptConfra2026Page() {
  if (!(await temAcesso())) return <Gate />;
  return <Deck canal={canalAoVivo()} canalPlateia={canalPlateia()} {...(await linksDoControle())} {...(await qrDaPlateia())} />;
}

import { Deck } from "./_deck";
import { Gate } from "./_gate";
import { temAcesso } from "./auth";
import { qrDaPlateia } from "./_servidor";

export const dynamic = "force-dynamic";

export default async function PptConfra2026Page() {
  if (!(await temAcesso())) return <Gate />;
  return <Deck {...(await qrDaPlateia())} />;
}

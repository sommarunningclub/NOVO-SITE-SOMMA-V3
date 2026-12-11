import { Deck } from "./_deck";
import { Gate } from "./_gate";
import { temAcesso } from "./auth";

export const dynamic = "force-dynamic";

export default async function PptConfra2026Page() {
  if (!(await temAcesso())) return <Gate />;
  return <Deck />;
}

import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { chavePlateia } from "./auth";

/** Endereço do site como o navegador o vê (produção, prévia ou rede local). */
export async function origem(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "sommaclub.com.br";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function qr(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#141414", light: "#F7F7F7" },
  });
}

/** QR da capa: leva o celular da plateia à página de acompanhar, já com a chave. */
export async function qrDaPlateia(): Promise<{ qrPlateia: string; urlPlateia: string }> {
  const base = `${await origem()}/ppt-confra-2026/ver`;
  return { qrPlateia: await qr(`${base}?k=${chavePlateia()}`), urlPlateia: base.replace(/^https?:\/\//, "") };
}

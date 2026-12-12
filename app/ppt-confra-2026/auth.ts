import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Trava da apresentação da Confra 2026 (SOMMA Insider 2027).
 *
 * Material de alinhamento interno dos Insiders. Mesma mecânica dos outros
 * decks /ppt-*: código de 6 dígitos conferido no servidor e cookie assinado
 * próprio desta rota. O código pode ser trocado pela variável de ambiente
 * `PPT_CONFRA_2026_CODE`; sem ela, vale o padrão dos decks.
 */

export const COOKIE = "ppt-confra-2026";
const DIAS = 30;

function codigo(): string {
  return process.env.PPT_CONFRA_2026_CODE?.trim() || "258510";
}

/**
 * Segredo para assinar o cookie e nomear o canal ao vivo. Prefixo distinto,
 * tokens não se cruzam. Em produção vem do segredo de sessão da aplicação, que
 * não está no repositório; só sem ele cai no derivado do código.
 */
function segredo(): string {
  const proprio = process.env.PPT_CONFRA_2026_SECRET?.trim();
  if (proprio) return proprio;
  const sessao = process.env.AUTH_SECRET?.trim();
  return `somma-confra-2026:${sessao || codigo()}`;
}

function assina(valor: string): string {
  return createHmac("sha256", segredo()).update(valor).digest("hex");
}

/** Comparação em tempo constante, para não vazar o acerto pelo tempo de resposta. */
function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function senhaCorreta(tentativa: string): boolean {
  return iguais(tentativa.trim(), codigo());
}

/** Valor gravado no cookie: assinado, então não dá para forjar. */
export function tokenDeAcesso(): string {
  return assina("liberado");
}

export function cookieValido(valor: string | undefined): boolean {
  if (!valor) return false;
  return iguais(valor, tokenDeAcesso());
}

export async function temAcesso(): Promise<boolean> {
  const jar = await cookies();
  return cookieValido(jar.get(COOKIE)?.value);
}

export const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/ppt-confra-2026",
  maxAge: 60 * 60 * 24 * DIAS,
};

/**
 * Nome do canal de tempo real que liga o telão aos controles. Só é entregue a
 * páginas que já passaram pelo código; quem não sabe o nome não ouve nem manda
 * comando.
 */
export function canalAoVivo(): string {
  return `ppt-confra-${assina("canal-ao-vivo").slice(0, 24)}`;
}

/**
 * Canal da plateia: o telão repete nele o slide em que está, e quem acompanha
 * pelo celular só escuta. É outro canal de propósito: quem tem o endereço de
 * acompanhar não recebe o nome do canal de comando, então não tem como mexer
 * no telão.
 */
export function canalPlateia(): string {
  return `ppt-confra-plateia-${assina("canal-plateia").slice(0, 24)}`;
}

/** Chave que vai no QR da capa: abre a página de acompanhar sem pedir o código. */
export function chavePlateia(): string {
  return assina("chave-plateia").slice(0, 20);
}

export function chavePlateiaValida(k: string | undefined): boolean {
  return !!k && iguais(k, chavePlateia());
}

/**
 * Chave do link direto do controle: abre /control sem pedir o código, para
 * quem apresenta comandar de qualquer lugar. Só sai pelo botão "Copiar link",
 * dentro do deck já aberto com o código; o QR mostrado na tela não a carrega.
 */
export function chaveControle(): string {
  return assina("chave-controle").slice(0, 24);
}

export function chaveControleValida(k: string | undefined): boolean {
  return !!k && iguais(k, chaveControle());
}

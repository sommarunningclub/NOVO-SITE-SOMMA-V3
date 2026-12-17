import { getEmailFrom, getResendClient } from "@/lib/resend";
import { ehTreinoHyrox } from "@/lib/check-in/extras";

/**
 * E-mail de confirmação do /check-in: data, horário e endereço do evento.
 *
 * Por enquanto só sai para os treinos de HYROX (título com "HYROX"). Para
 * ligar em outro evento, mude `enviaConfirmacaoDeCheckin`.
 *
 * Sem travessão na copy.
 */

const LOGO_URL =
  "https://cdn.shopify.com/s/files/1/0788/1932/8253/files/HORIZONTAL_PRETA_LARANJA.png?v=1772322941";

/** A tabela `eventos` só tem o nome do local: o endereço completo fica aqui. */
const ENDERECO_POR_LOCAL: Record<string, { nome: string; endereco: string }> = {
  "academia evolve - sia": {
    nome: "Evolve SIA (unidade nova)",
    endereco: "SIA Quadra 5C, Zona Industrial, Brasília - DF, CEP 71200-055",
  },
};

export type EventoCheckin = {
  id: string;
  titulo: string;
  data_evento: string | null;
  horario_inicio: string | null;
  local: string | null;
  local_url: string | null;
};

export function enviaConfirmacaoDeCheckin(evento: Pick<EventoCheckin, "titulo">): boolean {
  return ehTreinoHyrox(evento.titulo);
}

function escapar(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] || nome;
}

/** "2026-12-17" vira "quinta-feira, 17 de dezembro". */
export function dataPorExtenso(data: string): string {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/** "15:30:00" vira "15h30"; "19:00:00" vira "19h". */
export function horario(h: string): string {
  const [hh, mm] = h.split(":");
  const hora = String(Number(hh));
  return mm && mm !== "00" ? `${hora}h${mm}` : `${hora}h`;
}

function hojeEmBrasilia(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

function localDoEvento(evento: EventoCheckin): { nome: string; endereco: string | null } {
  const local = (evento.local ?? "").trim();
  const conhecido = ENDERECO_POR_LOCAL[local.toLowerCase()];
  if (conhecido) return conhecido;
  return { nome: local || "Local a confirmar", endereco: null };
}

export function assuntoConfirmacao(evento: EventoCheckin): string {
  const hora = evento.horario_inicio ? ` às ${horario(evento.horario_inicio)}` : "";
  if (evento.data_evento && evento.data_evento === hojeEmBrasilia()) {
    return `Confirmado: ${evento.titulo} é hoje${hora}`;
  }
  const dia = evento.data_evento ? `, ${dataPorExtenso(evento.data_evento)}` : "";
  return `Confirmado: ${evento.titulo}${dia}${hora}`;
}

export function renderConfirmacaoCheckin(nome: string, evento: EventoCheckin): string {
  const titulo = escapar(evento.titulo);
  const pessoa = escapar(primeiroNome(nome));
  const ehHoje = !!evento.data_evento && evento.data_evento === hojeEmBrasilia();
  const data = evento.data_evento ? escapar(dataPorExtenso(evento.data_evento)) : "A confirmar";
  const hora = evento.horario_inicio ? escapar(horario(evento.horario_inicio)) : "A confirmar";
  const local = localDoEvento(evento);
  const mapa = evento.local_url ? escapar(evento.local_url) : null;
  const linha = (rotulo: string, valor: string) => `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#71717a;font-size:12px;letter-spacing:1px;text-transform:uppercase;font-weight:bold;width:96px;vertical-align:top;">${rotulo}</td>
            <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#18181b;font-size:15px;line-height:1.5;">${valor}</td>
          </tr>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:24px;">
    <div style="background:#0a0a0a;border-radius:20px 20px 0 0;padding:32px 28px;text-align:center;">
      <img src="${LOGO_URL}" alt="Somma Club" style="height:34px;background:#fff;padding:8px 14px;border-radius:8px;" />
      <p style="margin:18px 0 0;color:#ff2c03;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold;">Check-in confirmado</p>
      <h1 style="margin:8px 0 0;color:#fff;font-size:26px;line-height:1.25;">${titulo}</h1>
    </div>

    <div style="background:#fff;padding:28px;">
      <p style="color:#3f3f46;font-size:15px;line-height:1.6;margin:0 0 20px;">
        Olá, <strong>${pessoa}</strong>! Sua vaga está garantida. ${ehHoje ? "O treino é <strong>hoje</strong>." : ""} Guarde os dados abaixo:
      </p>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">${linha("Data", `${data}${ehHoje ? " (hoje)" : ""}`)}${linha("Horário", hora)}${linha("Local", escapar(local.nome))}${local.endereco ? linha("Endereço", escapar(local.endereco)) : ""}
      </table>
${
  mapa
    ? `
      <a href="${mapa}" style="display:block;background:#ff2c03;color:#fff;text-decoration:none;text-align:center;font-weight:bold;font-size:15px;padding:14px 20px;border-radius:999px;margin-bottom:20px;">
        Abrir no mapa
      </a>
`
    : ""
}
      <div style="background:#f4f4f5;border-radius:12px;padding:18px 20px;">
        <p style="margin:0 0 8px;color:#18181b;font-size:14px;font-weight:bold;">Para o dia</p>
        <ul style="margin:0;padding-left:20px;color:#3f3f46;font-size:14px;line-height:1.8;">
          <li>Chegue alguns minutos antes do horário</li>
          <li>Leve sua garrafa de água</li>
          <li>Vá com roupa e tênis de treino</li>
        </ul>
      </div>
    </div>

    <div style="background:#0a0a0a;border-radius:0 0 20px 20px;padding:22px;text-align:center;">
      <p style="margin:0;color:#a1a1aa;font-size:12px;">Somma Club · Maior running club do Distrito Federal</p>
      <p style="margin:6px 0 0;"><a href="https://sommaclub.com.br" style="color:#ff2c03;font-size:12px;text-decoration:none;">sommaclub.com.br</a></p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Manda a confirmação. A chave de idempotência (uma por check-in, vale 24 h
 * na Resend) impede e-mail repetido se o envio rodar de novo.
 */
export async function enviarConfirmacaoCheckin(dados: {
  checkinId: string;
  nome: string;
  email: string;
  evento: EventoCheckin;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const resend = getResendClient();
  const from = getEmailFrom();
  if (!resend || !from) {
    console.error("[check-in-email] RESEND_API_KEY ou VIP_EMAIL_FROM não configurados.");
    return { ok: false, error: "Resend não configurado" };
  }

  const { data, error } = await resend.emails.send(
    {
      from,
      to: dados.email.trim(),
      subject: assuntoConfirmacao(dados.evento),
      html: renderConfirmacaoCheckin(dados.nome, dados.evento),
      tags: [
        { name: "tipo", value: "checkin-confirmacao" },
        { name: "evento", value: dados.evento.id },
      ],
    },
    { idempotencyKey: `checkin-confirmacao/${dados.checkinId}` },
  );

  if (error) {
    console.error("[check-in-email] Falha ao enviar:", error.message, { checkinId: dados.checkinId });
    return { ok: false, error: error.message };
  }
  return { ok: true, id: data?.id };
}

import 'server-only'
import { getEmailFrom, getResendClient } from '@/lib/resend'
import { CONFRA, reais } from '@/lib/confra-insiders/config'

/**
 * Comprovante da Confra Insiders 2026: sai pela Resend quando o pagamento é
 * confirmado no Asaas. Mesma linguagem da página: preto, laranja SOMMA,
 * título pesado em caixa alta.
 *
 * Regras de e-mail: tudo em tabela e estilo inline; imagens com alt e cor de
 * fundo. Sem travessão na copy.
 */

const LARANJA = '#FF4800'
const PRETO = '#0B0B0B'
const CINZA = '#151515'
const DISPLAY = "'Arial Black','Helvetica Neue',Arial,sans-serif"
const TEXTO = "'Helvetica Neue',Helvetica,Arial,sans-serif"
const SITE = 'https://sommaclub.com.br'
const URL_PAGINA = `${SITE}/confra-insiders-2026`

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const primeiro = (nome: string) => {
  const p = nome.trim().split(/\s+/)[0] || ''
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : ''
}

export type DadosComprovante = {
  nome: string
  /** Entradas pagas nesta cobrança. */
  pessoas: number
  /** Opens de cerveja pagos nesta cobrança. */
  open: number
  valor: number
  forma: 'PIX' | 'CREDIT_CARD'
  comConvidado: boolean
  convidado: string | null
  base?: string
}

export const assuntoComprovante = () => 'Pagamento confirmado: você está na Confra Insiders'

export function renderComprovanteEmail(d: DadosComprovante): string {
  const base = d.base ?? SITE
  const nome = esc(primeiro(d.nome))
  const forma = d.forma === 'PIX' ? 'Pix' : 'Cartão de crédito'
  const quem = d.comConvidado ? `Você + ${d.convidado ? esc(d.convidado) : 'convidado'}` : 'Só você'
  const itens = [
    d.pessoas ? `${d.pessoas} × entrada (${esc(reais(CONFRA.valorPorPessoa))})` : '',
    d.open ? `${d.open} × open de cerveja (${esc(reais(CONFRA.valorOpen))})` : '',
  ].filter(Boolean).join(' + ')

  const linha = (rotulo: string, valor: string) => `
    <tr>
      <td style="padding:12px 0;border-top:1px solid #2a2a2a;font-family:${TEXTO};font-size:11px;line-height:14px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#8a8a8a;width:120px;vertical-align:top">${rotulo}</td>
      <td style="padding:12px 0;border-top:1px solid #2a2a2a;font-family:${TEXTO};font-size:16px;line-height:21px;font-weight:700;color:#ffffff;vertical-align:top">${valor}</td>
    </tr>`

  const bloco = (conteudo: string, o: { fundo?: string; topo?: number; base?: number } = {}) => `
    <tr><td class="cf-pad" bgcolor="${o.fundo ?? PRETO}" style="background:${o.fundo ?? PRETO};padding:${o.topo ?? 32}px 40px ${o.base ?? 32}px">${conteudo}</td></tr>`

  const corpo = [
    bloco(
      `<img src="${base}/confra-insiders-2026/email/somma-logo.png" width="112" height="30" alt="SOMMA Club" style="display:block;border:0;width:112px;height:30px;color:#ffffff;font-family:${TEXTO};font-size:14px">`,
      { topo: 30, base: 10 }
    ),
    bloco(
      `<div style="font-family:${TEXTO};font-size:12px;line-height:16px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${LARANJA}">Pagamento confirmado</div>
       <div class="cf-h" style="margin-top:14px;font-family:${DISPLAY};font-size:46px;line-height:44px;text-transform:uppercase;color:#ffffff;letter-spacing:-1.5px">Tá pago,<br><span style="color:${LARANJA}">${nome || 'Insider'}!</span></div>
       <p style="margin:18px 0 0;font-family:${TEXTO};font-size:16px;line-height:24px;color:#cfcfcf">Recebemos o seu pagamento e sua vaga na Confra Insiders está garantida. Agora é guardar o fim de semana: tem lugar para dormir no rancho. O desafio surpresa a gente revela no dia.</p>`,
      { topo: 22, base: 28 }
    ),
    bloco(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CINZA}" style="background:${CINZA};border-radius:22px;border:1px solid #262626">
        <tr><td style="padding:24px 24px 12px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="font-family:${TEXTO};font-size:11px;line-height:14px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${LARANJA}">Confra Insiders</td>
            <td align="right" style="font-family:${DISPLAY};font-size:15px;line-height:15px;color:#ffffff">12·13</td>
          </tr></table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">
            ${linha('Quando', `${esc(CONFRA.dataTexto)} · ${esc(CONFRA.horario)}`)}
            ${linha('Onde', CONFRA.local ? `${esc(CONFRA.local)}<br><a href="${esc(CONFRA.localMapa)}" style="color:${LARANJA};font-size:14px;text-decoration:none">Como chegar &rarr;</a>` : esc(CONFRA.localPendente))}
            ${linha('Quem vai', quem)}
            ${d.open ? linha('Open', `Cerveja garantida para ${d.open === 1 ? '1 pessoa' : `${d.open} pessoas`}`) : ''}
            ${linha('Valor pago', `${esc(reais(d.valor))}<br><span style="font-weight:400;font-size:13px;color:#8a8a8a">${itens}</span>`)}
            ${linha('Forma', forma)}
          </table>
        </td></tr>
      </table>`,
      { topo: 0, base: 28 }
    ),
    bloco(
      `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>
        <td bgcolor="${LARANJA}" style="background:${LARANJA};border-radius:999px;text-align:center">
          <a href="${URL_PAGINA}" style="display:inline-block;padding:16px 34px;font-family:${DISPLAY};font-size:15px;line-height:20px;text-transform:uppercase;color:#000000;text-decoration:none;letter-spacing:.5px">Ver minha confirmação &rarr;</a>
        </td>
      </tr></table>
      <p style="margin:18px 0 0;text-align:center;font-family:${TEXTO};font-size:14px;line-height:22px;color:#a8a8a8">Quer incluir ou trocar o convidado? Entre de novo na página com o seu CPF.</p>`,
      { topo: 4, base: 34 }
    ),
    bloco(
      `<p style="margin:0;text-align:center;font-family:${TEXTO};font-size:12px;line-height:19px;color:#7a7a7a">
         ${esc(CONFRA.aviso)}<br>
         SOMMA Club · <a href="${URL_PAGINA}" style="color:#9a9a9a">sommaclub.com.br/confra-insiders-2026</a>
       </p>`,
      { fundo: CINZA, topo: 24, base: 30 }
    ),
  ].join('')

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light">
<title>Confra Insiders</title>
<style>
@media (max-width:620px){
  .cf-pad{padding-left:20px !important;padding-right:20px !important}
  .cf-h{font-size:36px !important;line-height:36px !important}
}
</style></head>
<body style="margin:0;padding:0;background:${PRETO};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PRETO}">Sua vaga está garantida. ${esc(CONFRA.dataTexto)}, ${esc(CONFRA.horario.toLowerCase())}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${PRETO}" style="background:${PRETO}"><tr><td align="center" style="padding:0">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${PRETO}">
${corpo}
</table></td></tr></table></body></html>`
}

export function renderComprovanteTexto(d: DadosComprovante): string {
  return [
    `Tá pago, ${primeiro(d.nome) || 'Insider'}!`,
    '',
    'Recebemos o seu pagamento e sua vaga na Confra Insiders está garantida.',
    '',
    `Quando: ${CONFRA.dataTexto} · ${CONFRA.horario}`,
    `Onde: ${CONFRA.local ?? CONFRA.localPendente}`,
    ...(CONFRA.local ? [`Como chegar: ${CONFRA.localMapa}`] : []),
    `Quem vai: ${d.comConvidado ? `você + ${d.convidado || 'convidado'}` : 'só você'}`,
    ...(d.open ? [`Open de cerveja: ${d.open === 1 ? '1 pessoa' : `${d.open} pessoas`}`] : []),
    `Valor pago: ${reais(d.valor)}`,
    `Forma: ${d.forma === 'PIX' ? 'Pix' : 'Cartão de crédito'}`,
    '',
    `Para ver ou mudar o convidado: ${URL_PAGINA}`,
    '',
    CONFRA.aviso,
  ].join('\n')
}

/** Nunca lança: o pagamento já está gravado quando isto roda. */
export async function enviarComprovanteConfra(input: Omit<DadosComprovante, 'base'> & { email: string }): Promise<{ ok: boolean }> {
  const resend = getResendClient()
  const from = getEmailFrom()
  if (!resend || !from) {
    console.warn('[confra-email] Resend não configurado: comprovante não enviado.')
    return { ok: false }
  }
  try {
    const { error } = await resend.emails.send({
      from,
      to: input.email,
      subject: assuntoComprovante(),
      html: renderComprovanteEmail(input),
      text: renderComprovanteTexto(input),
    })
    if (error) {
      console.error('[confra-email] Falha ao enviar:', error.name, error.message)
      return { ok: false }
    }
    return { ok: true }
  } catch (e) {
    console.error('[confra-email] Erro ao enviar:', e)
    return { ok: false }
  }
}

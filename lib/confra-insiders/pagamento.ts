import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { CONFRA } from './config'
import { enviarComprovanteConfra } from '@/lib/emails/confra-insiders-pagamento'

/**
 * Pagamento da Confra Insiders 2026 no Asaas (mesma conta da assessoria).
 *
 * R$ 35 por pessoa. O valor sai sempre daqui: o navegador só diz "Pix" ou
 * "cartão". Cada cobrança vira uma linha em `confra_insiders_2026_pagamentos`
 * e leva `externalReference = confra2026:<insider_id>`, que o webhook usa para
 * reconhecer o pagamento.
 *
 * O status é conferido em três lugares, para não depender só do webhook (que
 * pode estar apontado para o site da assessoria): na própria página enquanto
 * o Pix está aberto, na lista da equipe e no webhook.
 */

const ASAAS_API_URL = 'https://api.asaas.com/v3'
export const REFERENCIA = 'confra2026'
const TABELA = 'confra_insiders_2026_pagamentos'

export const STATUS_PAGOS = new Set(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'])
export const STATUS_ABERTOS = new Set(['PENDING', 'OVERDUE', 'AWAITING_RISK_ANALYSIS'])

export type Insider = {
  id: string
  nome: string | null
  cpf: string | null
  email: string | null
  telefone: string | null
  cep: string | null
  numero: string | null
}

export type LinhaPagamento = {
  id: string
  insider_id: string
  nome: string | null
  email: string | null
  pessoas: number
  /** Quantas pessoas desta cobrança levam o open de cerveja. */
  open_pessoas: number
  valor: number
  forma: 'PIX' | 'CREDIT_CARD'
  status: string
  asaas_customer_id: string | null
  asaas_payment_id: string | null
  pix_payload: string | null
  pix_imagem: string | null
  erro: string | null
  pago_em: string | null
  email_enviado_em: string | null
  criado_em: string
  atualizado_em: string
}

type AsaasPayment = {
  id: string
  status?: string
  value?: number
  billingType?: string
  externalReference?: string | null
  deleted?: boolean
}

export const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '')

function hojeEmBrasilia(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

/** Vencimento do Pix: o dia da confra (ou hoje, se já passou). */
function vencimentoPix(): string {
  const hoje = hojeEmBrasilia()
  return hoje > CONFRA.data ? hoje : CONFRA.data
}

async function asaas<T = Record<string, unknown>>(
  caminho: string,
  init: { method?: string; body?: unknown } = {}
): Promise<{ ok: boolean; status: number; data: T & { errors?: { code?: string; description?: string }[] } }> {
  const chave = process.env.ASAAS_API_KEY
  if (!chave) throw new Error('ASAAS_API_KEY ausente')
  const r = await fetch(`${ASAAS_API_URL}${caminho}`, {
    method: init.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', access_token: chave, 'User-Agent': 'somma-site' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: 'no-store',
  })
  const data = await r.json().catch(() => ({}))
  return { ok: r.ok, status: r.status, data }
}

function erroAmigavel(data: { errors?: { code?: string; description?: string }[] }): string {
  const code = data.errors?.[0]?.code
  if (code === 'invalid_creditCard' || code === 'invalid_creditCardNumber')
    return 'Pagamento não autorizado. Confira os dados do cartão ou tente outro.'
  if (code === 'invalid_creditCardHolderInfo') return 'Dados do titular do cartão inválidos. Confira CPF, CEP e número.'
  return data.errors?.[0]?.description || 'Não deu para processar o pagamento. Tente de novo.'
}

/* ───────────────────────── leitura e resumo ───────────────────────── */

/** O que uma cobrança cobre: entradas (pessoas) e opens de bebida. */
export type Pedido = { pessoas: number; open: number }

const valorDo = (p: Pedido) => p.pessoas * CONFRA.valorPorPessoa + p.open * CONFRA.valorOpen

function descricao(p: Pedido): string {
  const partes = [
    p.pessoas ? (p.pessoas === 1 ? '1 pessoa' : `${p.pessoas} pessoas`) : '',
    p.open ? `open de cerveja (${p.open})` : '',
  ].filter(Boolean)
  return `Confra Insiders 2026 · ${partes.join(' + ')}`
}

// Linha do banco com números de verdade (numeric chega como string).
function normalizar(l: Record<string, unknown>): LinhaPagamento {
  return { ...l, valor: Number(l.valor), pessoas: Number(l.pessoas), open_pessoas: Number(l.open_pessoas ?? 0) } as LinhaPagamento
}

export async function carregarPagamentos(supabase: SupabaseClient, insiderId?: string): Promise<LinhaPagamento[]> {
  let q = supabase.from(TABELA).select('*').order('criado_em', { ascending: false })
  if (insiderId) q = q.eq('insider_id', insiderId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []).map(normalizar)
}

export type ResumoPagamento = {
  valorPorPessoa: number
  valorOpen: number
  /** Pessoas da confirmação atual (0, 1 ou 2). */
  pessoas: number
  /** Pessoas já pagas, somando todas as cobranças pagas. */
  pagas: number
  /** Pessoas que faltam pagar (entrada). */
  falta: number
  /** Pessoas com open de bebidas na confirmação atual (0 se não quis). */
  open: number
  openPagas: number
  /** Opens que faltam pagar. */
  faltaOpen: number
  /** Total que falta pagar (entradas + opens). */
  valorFalta: number
  valorPago: number
  pix: { valor: number; pessoas: number; open: number; payload: string; imagem: string } | null
  /** Recusa de cartão mais recente, se for a última tentativa. */
  recusa: string | null
  formasPagas: ('PIX' | 'CREDIT_CARD')[]
  pagoEm: string | null
  /** Cobrança no cartão aberta (em análise no Asaas): não pode cobrar de novo. */
  cartaoEmAnalise: boolean
}

export function resumir(pessoas: number, open: number, linhas: LinhaPagamento[]): ResumoPagamento {
  const pagas = linhas.filter(l => STATUS_PAGOS.has(l.status))
  const pessoasPagas = pagas.reduce((s, l) => s + l.pessoas, 0)
  const openPagas = pagas.reduce((s, l) => s + l.open_pessoas, 0)
  const falta = Math.max(0, pessoas - pessoasPagas)
  const faltaOpen = Math.max(0, open - openPagas)
  const pendente = falta + faltaOpen > 0
  const pixAberto = linhas.find(l => l.forma === 'PIX' && STATUS_ABERTOS.has(l.status) && l.pix_payload)
  const ultima = linhas[0]
  return {
    valorPorPessoa: CONFRA.valorPorPessoa,
    valorOpen: CONFRA.valorOpen,
    pessoas,
    pagas: pessoasPagas,
    falta,
    open,
    openPagas,
    faltaOpen,
    valorFalta: valorDo({ pessoas: falta, open: faltaOpen }),
    valorPago: pagas.reduce((s, l) => s + l.valor, 0),
    pix:
      pixAberto && pixAberto.pessoas === falta && pixAberto.open_pessoas === faltaOpen
        ? {
            valor: pixAberto.valor,
            pessoas: pixAberto.pessoas,
            open: pixAberto.open_pessoas,
            payload: pixAberto.pix_payload!,
            imagem: pixAberto.pix_imagem ?? '',
          }
        : null,
    recusa: ultima && ultima.status === 'RECUSADO' && pendente ? ultima.erro : null,
    formasPagas: [...new Set(pagas.map(l => l.forma))],
    pagoEm: pagas.map(l => l.pago_em).filter(Boolean).sort().at(-1) ?? null,
    cartaoEmAnalise: pendente && linhas.some(l => l.forma === 'CREDIT_CARD' && STATUS_ABERTOS.has(l.status)),
  }
}

/* ───────────────────────── sincronização ───────────────────────── */

/**
 * Aplica o status que veio do Asaas a uma linha. Se ela acabou de ser paga,
 * manda o comprovante por e-mail (uma vez só). Devolve a linha atualizada.
 */
async function aplicarStatus(supabase: SupabaseClient, linha: LinhaPagamento, status: string): Promise<LinhaPagamento> {
  if (status === linha.status) return linha
  const agora = new Date().toISOString()
  const pago = STATUS_PAGOS.has(status)
  const mudancas: Partial<LinhaPagamento> = {
    status,
    atualizado_em: agora,
    ...(pago && !linha.pago_em ? { pago_em: agora } : {}),
  }
  const { error } = await supabase.from(TABELA).update(mudancas).eq('id', linha.id)
  if (error) {
    console.error('[confra-pagamento] erro ao atualizar status:', error.message)
    return linha
  }
  const nova = { ...linha, ...mudancas }
  if (pago) await enviarComprovanteUmaVez(supabase, nova)
  return nova
}

/** Confere no Asaas as cobranças ainda abertas. Nunca lança. */
export async function sincronizar(supabase: SupabaseClient, linhas: LinhaPagamento[]): Promise<LinhaPagamento[]> {
  const abertas = linhas.filter(l => l.asaas_payment_id && STATUS_ABERTOS.has(l.status))
  if (!abertas.length) return linhas
  const atualizadas = new Map<string, LinhaPagamento>()
  await Promise.all(
    abertas.map(async l => {
      try {
        const r = await asaas<AsaasPayment>(`/payments/${l.asaas_payment_id}`)
        if (r.status === 404 || r.data.deleted) {
          atualizadas.set(l.id, await aplicarStatus(supabase, l, 'CANCELADO'))
        } else if (r.ok && r.data.status) {
          atualizadas.set(l.id, await aplicarStatus(supabase, l, r.data.status))
        }
      } catch (e) {
        console.error('[confra-pagamento] falha ao consultar', l.asaas_payment_id, e)
      }
    })
  )
  return linhas.map(l => atualizadas.get(l.id) ?? l)
}

/** Chamado pelo webhook do Asaas quando a cobrança é da confra. Nunca lança. */
export async function aplicarWebhook(supabase: SupabaseClient, evento: string, pagamento: AsaasPayment): Promise<void> {
  try {
    const { data } = await supabase.from(TABELA).select('*').eq('asaas_payment_id', pagamento.id).maybeSingle()
    if (!data) return
    const linha = normalizar(data)
    const status = evento === 'PAYMENT_DELETED' || pagamento.deleted ? 'CANCELADO' : pagamento.status
    if (status) await aplicarStatus(supabase, linha, status)
  } catch (e) {
    console.error('[confra-pagamento] webhook:', e)
  }
}

/* ───────────────────────── e-mail ───────────────────────── */

async function enviarComprovanteUmaVez(supabase: SupabaseClient, linha: LinhaPagamento): Promise<void> {
  // Marca antes de mandar: só quem conseguir marcar manda (página, lista e
  // webhook podem perceber o pagamento ao mesmo tempo).
  const { data: marcada } = await supabase
    .from(TABELA)
    .update({ email_enviado_em: new Date().toISOString() })
    .eq('id', linha.id)
    .is('email_enviado_em', null)
    .select('id')
    .maybeSingle()
  if (!marcada) return

  let email = linha.email
  if (!email) {
    const { data } = await supabase.from('dados_insiders').select('email').eq('id', linha.insider_id).maybeSingle()
    email = data?.email ?? null
    if (!email) {
      const { data: ext } = await supabase.from('confra_insiders_2026_externos').select('email').eq('id', linha.insider_id).maybeSingle()
      email = ext?.email ?? null
    }
  }
  const { data: conf } = await supabase
    .from('confra_insiders_2026')
    .select('leva_convidado, convidado_nome')
    .eq('insider_id', linha.insider_id)
    .maybeSingle()

  const ok = email
    ? (
        await enviarComprovanteConfra({
          email,
          nome: linha.nome ?? '',
          pessoas: linha.pessoas,
          open: linha.open_pessoas,
          valor: linha.valor,
          forma: linha.forma,
          comConvidado: !!conf?.leva_convidado,
          convidado: conf?.leva_convidado ? conf?.convidado_nome ?? null : null,
        })
      ).ok
    : false
  if (!ok) {
    // Libera para tentar de novo na próxima conferência.
    await supabase.from(TABELA).update({ email_enviado_em: null }).eq('id', linha.id)
  }
}

/* ───────────────────────── cobranças ───────────────────────── */

async function clienteAsaas(supabase: SupabaseClient, insider: Insider, linhas: LinhaPagamento[], email: string | null) {
  const existente = linhas.find(l => l.asaas_customer_id)?.asaas_customer_id
  if (existente) return existente

  // Cliente próprio da confra (não reaproveita o do aluno da assessoria, para
  // a cobrança não entrar na conta de mensalidade dele) e sem notificação do
  // Asaas: o comprovante sai pela Resend.
  const telefone = soDigitos(insider.telefone)
  const r = await asaas<{ id: string }>('/customers', {
    method: 'POST',
    body: {
      name: insider.nome || 'Insider SOMMA',
      cpfCnpj: soDigitos(insider.cpf),
      ...(email ? { email } : {}),
      ...(telefone.length >= 10 && telefone.length <= 11 ? { mobilePhone: telefone } : {}),
      externalReference: `${REFERENCIA}:${insider.id}`,
      notificationDisabled: true,
    },
  })
  if (!r.ok || !r.data.id) {
    console.error('[confra-pagamento] erro ao criar cliente:', r.data.errors)
    // Conta que não aceita CPF repetido: usa o cliente que já existe. O filtro
    // por cpfCnpj é conferido na volta (filtro desconhecido o Asaas ignora).
    const cpf = soDigitos(insider.cpf)
    const busca = await asaas<{ data?: { id: string; cpfCnpj?: string; deleted?: boolean }[] }>(
      `/customers?cpfCnpj=${cpf}&limit=10`
    )
    const existente = busca.data.data?.find(c => !c.deleted && soDigitos(c.cpfCnpj) === cpf)
    if (existente) return existente.id
    throw new ErroPagamento(r.data.errors?.[0]?.description || 'Não deu para iniciar o pagamento. Tente de novo.')
  }
  return r.data.id
}

export class ErroPagamento extends Error {}

/**
 * Depois de mudar a resposta: Pix aberto que não bate mais com o que falta
 * (não vai mais, tirou ou incluiu convidado ou open) é cancelado. Nunca lança.
 */
export async function ajustarPixAberto(supabase: SupabaseClient, linhas: LinhaPagamento[], pedido: Pedido): Promise<void> {
  const naoBate = (l: LinhaPagamento) => l.pessoas !== pedido.pessoas || l.open_pessoas !== pedido.open
  for (const l of linhas.filter(l => l.forma === 'PIX' && STATUS_ABERTOS.has(l.status) && naoBate(l))) {
    try {
      await cancelarPix(supabase, l)
    } catch (e) {
      console.error('[confra-pagamento] falha ao cancelar Pix', l.asaas_payment_id, e)
    }
  }
}

async function cancelarPix(supabase: SupabaseClient, linha: LinhaPagamento) {
  if (linha.asaas_payment_id) {
    const r = await asaas(`/payments/${linha.asaas_payment_id}`, { method: 'DELETE' })
    if (!r.ok && r.status !== 404) {
      // Já pago ou não removível: confere o status em vez de marcar cancelado.
      const s = await asaas<AsaasPayment>(`/payments/${linha.asaas_payment_id}`)
      if (s.ok && s.data.status) {
        await aplicarStatus(supabase, linha, s.data.status)
        return STATUS_PAGOS.has(s.data.status) ? 'pago' : 'aberto'
      }
    }
  }
  await supabase.from(TABELA).update({ status: 'CANCELADO', atualizado_em: new Date().toISOString() }).eq('id', linha.id)
  return 'cancelado'
}

/**
 * Pix do que falta pagar. Reaproveita o Pix aberto se for do mesmo tamanho;
 * se o convidado entrou ou saiu, troca por um novo.
 */
export async function gerarPix(
  supabase: SupabaseClient,
  insider: Insider,
  pedido: Pedido,
  linhas: LinhaPagamento[],
  email: string | null
): Promise<void> {
  if (pedido.pessoas + pedido.open < 1) return
  const abertos = linhas.filter(l => l.forma === 'PIX' && STATUS_ABERTOS.has(l.status))
  const igual = abertos.find(l => l.pessoas === pedido.pessoas && l.open_pessoas === pedido.open && l.pix_payload)
  for (const l of abertos) {
    if (l === igual) continue
    const r = await cancelarPix(supabase, l)
    if (r === 'pago') throw new ErroPagamento('Um pagamento seu acabou de ser confirmado. Atualize a página.')
  }
  if (igual) return

  const customer = await clienteAsaas(supabase, insider, linhas, email)
  const valor = valorDo(pedido)
  const cobranca = await asaas<AsaasPayment>('/payments', {
    method: 'POST',
    body: {
      customer,
      billingType: 'PIX',
      value: valor,
      dueDate: vencimentoPix(),
      description: descricao(pedido),
      externalReference: `${REFERENCIA}:${insider.id}`,
    },
  })
  if (!cobranca.ok || !cobranca.data.id) {
    console.error('[confra-pagamento] erro ao criar Pix:', cobranca.data.errors)
    throw new ErroPagamento(erroAmigavel(cobranca.data))
  }
  const qr = await asaas<{ encodedImage?: string; payload?: string }>(`/payments/${cobranca.data.id}/pixQrCode`)
  const { error } = await supabase.from(TABELA).insert({
    insider_id: insider.id,
    nome: insider.nome,
    email,
    pessoas: pedido.pessoas,
    open_pessoas: pedido.open,
    valor,
    forma: 'PIX',
    status: cobranca.data.status ?? 'PENDING',
    asaas_customer_id: customer,
    asaas_payment_id: cobranca.data.id,
    pix_payload: qr.data.payload ?? null,
    pix_imagem: qr.data.encodedImage ?? null,
  })
  if (error) console.error('[confra-pagamento] Pix criado mas não salvo:', cobranca.data.id, error.message)
  if (!qr.ok || !qr.data.payload) throw new ErroPagamento('O Pix foi criado, mas o QR Code não veio. Tente de novo em instantes.')
}

export type DadosCartao = {
  nomeNoCartao: string
  numero: string
  mes: string
  ano: string
  cvv: string
  cpfTitular: string
  cep: string
  numeroEndereco: string
}

/** Cobra no cartão, à vista, o que falta pagar. */
export async function pagarCartao(
  supabase: SupabaseClient,
  insider: Insider,
  pedido: Pedido,
  linhas: LinhaPagamento[],
  email: string,
  cartao: DadosCartao,
  ip: string
): Promise<void> {
  if (pedido.pessoas + pedido.open < 1) return
  if (linhas.some(l => l.forma === 'CREDIT_CARD' && STATUS_ABERTOS.has(l.status))) {
    throw new ErroPagamento('Seu pagamento no cartão está em análise. Assim que for aprovado, a confirmação chega por e-mail.')
  }
  // Pix aberto sai antes, para ninguém pagar duas vezes.
  for (const l of linhas.filter(l => l.forma === 'PIX' && STATUS_ABERTOS.has(l.status))) {
    const r = await cancelarPix(supabase, l)
    if (r === 'pago') throw new ErroPagamento('Seu Pix acabou de ser confirmado. Atualize a página.')
  }

  const customer = await clienteAsaas(supabase, insider, linhas, email)
  const valor = valorDo(pedido)
  const ano = cartao.ano.length === 2 ? `20${cartao.ano}` : cartao.ano
  const telefone = soDigitos(insider.telefone)
  const r = await asaas<AsaasPayment>('/payments', {
    method: 'POST',
    body: {
      customer,
      billingType: 'CREDIT_CARD',
      value: valor,
      dueDate: hojeEmBrasilia(),
      description: descricao(pedido),
      externalReference: `${REFERENCIA}:${insider.id}`,
      creditCard: {
        holderName: cartao.nomeNoCartao,
        number: cartao.numero,
        expiryMonth: cartao.mes.padStart(2, '0'),
        expiryYear: ano,
        ccv: cartao.cvv,
      },
      creditCardHolderInfo: {
        name: cartao.nomeNoCartao,
        email,
        cpfCnpj: cartao.cpfTitular,
        postalCode: cartao.cep,
        addressNumber: cartao.numeroEndereco,
        ...(telefone.length >= 10 ? { phone: telefone, mobilePhone: telefone } : {}),
      },
      remoteIp: ip,
    },
  })

  if (!r.ok || !r.data.id) {
    const msg = erroAmigavel(r.data)
    console.warn('[confra-pagamento] cartão recusado:', insider.id, r.data.errors?.[0]?.code)
    await supabase.from(TABELA).insert({
      insider_id: insider.id,
      nome: insider.nome,
      email,
      pessoas: pedido.pessoas,
      open_pessoas: pedido.open,
      valor,
      forma: 'CREDIT_CARD',
      status: 'RECUSADO',
      asaas_customer_id: customer,
      erro: msg,
    })
    throw new ErroPagamento(msg)
  }

  const status = r.data.status ?? 'PENDING'
  const { data: linha, error } = await supabase
    .from(TABELA)
    .insert({
      insider_id: insider.id,
      nome: insider.nome,
      email,
      pessoas: pedido.pessoas,
      open_pessoas: pedido.open,
      valor,
      forma: 'CREDIT_CARD',
      status: 'PENDING',
      asaas_customer_id: customer,
      asaas_payment_id: r.data.id,
    })
    .select('*')
    .single()
  if (error || !linha) {
    console.error('[confra-pagamento] cartão cobrado mas não salvo:', r.data.id, error?.message)
    return
  }
  await aplicarStatus(supabase, normalizar(linha), status)
}

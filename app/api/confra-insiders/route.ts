import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getServiceSupabase } from '@/lib/supabase'
import { isValidCPF } from '@/lib/cpf'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { limparNome, nomeCompletoValido, openDaConfirmacao, pessoasDaConfirmacao, primeiroNome } from '@/lib/confra-insiders/config'
import {
  ajustarPixAberto,
  carregarPagamentos,
  ErroPagamento,
  gerarPix,
  pagarCartao,
  resumir,
  sincronizar,
  soDigitos,
  type DadosCartao,
  type Insider,
  type LinhaPagamento,
} from '@/lib/confra-insiders/pagamento'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * Confra Insiders 2026.
 *
 * POST { acao: 'acessar', cpf }  → primeiro nome do Insider, confirmação e pagamento.
 * POST { acao: 'salvar', cpf, vai, leva_convidado, convidado_nome, convidado_maior_18, bebe, open_pessoas }
 * POST { acao: 'status', cpf }   → confere o pagamento no Asaas (a página chama com o Pix aberto).
 * POST { acao: 'pix', cpf, email? }
 * POST { acao: 'cartao', cpf, email?, cartao: {...} }
 *
 * O CPF é a chave (pedido do Alex). Para não virar consulta de CPF, a resposta
 * traz só o primeiro nome, a própria confirmação e o e-mail mascarado, e cada
 * ação tem rate limit. O valor (R$ 35 por pessoa) é sempre calculado aqui.
 */

const LIMITES: Record<string, [number, number]> = {
  acessar: [30, 600],
  cadastrar: [10, 600],
  salvar: [30, 600],
  status: [240, 600],
  pix: [12, 600],
  cartao: [6, 600],
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function mascararEmail(email: string | null): string | null {
  if (!email || !EMAIL_OK.test(email)) return null
  const [usuario, dominio] = email.split('@')
  return `${usuario.slice(0, 2)}${'•'.repeat(Math.max(2, Math.min(6, usuario.length - 2)))}@${dominio}`
}

function erro(msg: string, status: number) {
  return NextResponse.json({ error: msg }, { status })
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return erro('Pedido inválido.', 400)
  }
  const acao = typeof body.acao === 'string' && body.acao in LIMITES ? body.acao : 'acessar'

  const ip = clientIp(req)
  const [max, janela] = LIMITES[acao]
  const limite = await rateLimit(`confra-insiders:${acao}:${ip}`, max, janela)
  if (!limite.ok) return erro('Muitas tentativas. Espere alguns minutos.', 429)

  const supabase = getServiceSupabase()
  if (!supabase) return erro('Erro de configuração.', 500)

  const cpf = soDigitos(body.cpf)
  if (cpf.length !== 11) return erro('Confira o CPF.', 400)

  const { data: insiders, error } = await supabase
    .from('dados_insiders')
    .select('id, nome, cpf, email, telefone, cep, numero, ativo')
  if (error) {
    console.error('[confra-insiders] erro ao buscar insiders:', error.message)
    return erro('Erro ao consultar. Tente de novo.', 500)
  }
  const achado = insiders?.find(i => i.cpf && soDigitos(i.cpf) === cpf && i.ativo !== false)

  // Quem não é Insider entra como convidado de fora (externo): CPF + nome + e-mail.
  let externo = false
  let participante = achado as Insider | undefined
  if (!participante) {
    const { data: ext } = await supabase
      .from('confra_insiders_2026_externos')
      .select('id, nome, cpf, email')
      .eq('cpf', cpf)
      .maybeSingle()
    if (!ext && acao === 'cadastrar') {
      if (!isValidCPF(cpf)) return erro('Esse CPF não é válido. Confira os números.', 400)
      const nome = limparNome(body.nome)
      if (!nomeCompletoValido(nome)) return erro('Escreva seu nome e sobrenome.', 400)
      const email = String(body.email ?? '').trim().toLowerCase().slice(0, 120)
      if (!EMAIL_OK.test(email)) return erro('Confira o e-mail.', 400)
      const { data: novo, error: erroNovo } = await supabase
        .from('confra_insiders_2026_externos')
        .insert({ cpf, nome, email })
        .select('id, nome, cpf, email')
        .single()
      if (erroNovo || !novo) {
        console.error('[confra-insiders] erro ao cadastrar externo:', erroNovo?.message)
        return erro('Não deu para salvar agora. Tente de novo.', 500)
      }
      participante = { ...novo, telefone: null, cep: null, numero: null }
    } else if (ext) {
      participante = { ...ext, telefone: null, cep: null, numero: null }
    }
    if (!participante) {
      return NextResponse.json(
        { error: 'Não achamos esse CPF entre os Insiders. Sem problema: preencha seu nome e e-mail para confirmar.', cadastro: true },
        { status: 404 }
      )
    }
    externo = true
  }
  const insider = participante
  const emailCadastro = insider.email && EMAIL_OK.test(insider.email.trim()) ? insider.email.trim() : null

  if (acao === 'salvar') {
    const vai = body.vai !== false
    const levaConvidado = vai && body.leva_convidado === true
    const convidado = levaConvidado ? limparNome(body.convidado_nome) : ''
    if (convidado && !nomeCompletoValido(convidado)) return erro('Escreva nome e sobrenome do convidado.', 400)
    if (convidado && body.convidado_maior_18 !== true) return erro('Confirme que o convidado tem 18 anos ou mais.', 400)
    const convidadoCpf = levaConvidado ? soDigitos(body.convidado_cpf) : ''
    if (convidadoCpf && !isValidCPF(convidadoCpf)) return erro('Confira o CPF do convidado.', 400)
    if (convidadoCpf && convidadoCpf === cpf) return erro('O CPF do convidado precisa ser outro.', 400)
    if (externo && levaConvidado && (!convidado || !convidadoCpf)) {
      return erro('Informe nome e CPF do convidado.', 400)
    }
    const bebe = vai && typeof body.bebe === 'boolean' ? body.bebe : null
    const openPessoas = bebe ? Math.max(0, Math.min(Number(body.open_pessoas) || 0, levaConvidado ? 2 : 1)) : 0

    const { error: erroSalvar } = await supabase.from('confra_insiders_2026').upsert(
      {
        insider_id: insider.id,
        nome: insider.nome,
        vai,
        leva_convidado: levaConvidado,
        convidado_nome: convidado || null,
        convidado_maior_18: !!convidado,
        convidado_cpf: convidadoCpf || null,
        externo,
        bebe,
        open_pessoas: openPessoas,
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: 'insider_id' }
    )
    if (erroSalvar) {
      console.error('[confra-insiders] erro ao salvar:', erroSalvar.message)
      return erro('Não deu para salvar agora. Tente de novo.', 500)
    }
  }

  const { data: confirmacao } = await supabase
    .from('confra_insiders_2026')
    .select('vai, leva_convidado, convidado_nome, convidado_cpf, bebe, open_pessoas, atualizado_em')
    .eq('insider_id', insider.id)
    .maybeSingle()
  const pessoas = pessoasDaConfirmacao(confirmacao)
  const open = openDaConfirmacao(confirmacao)

  let linhas: LinhaPagamento[] = []
  let pagamentosOk = true
  try {
    linhas = await carregarPagamentos(supabase, insider.id)
    if (linhas.length) linhas = await sincronizar(supabase, linhas)
  } catch (e) {
    pagamentosOk = false
    console.error('[confra-insiders] erro ao carregar pagamentos:', e)
  }
  let resumo = resumir(pessoas, open, linhas)

  if (acao === 'salvar') {
    await ajustarPixAberto(supabase, linhas, { pessoas: resumo.falta, open: resumo.faltaOpen })
    linhas = await recarregar(supabase, insider.id, linhas)
    resumo = resumir(pessoas, open, linhas)
  }

  if (acao === 'pix' || acao === 'cartao') {
    if (!confirmacao?.vai) return erro('Confirme sua presença antes de pagar.', 400)
    // Sem a tabela de pagamentos não cobra: a cobrança nasceria no Asaas sem registro aqui.
    if (!pagamentosOk) return erro('O pagamento está indisponível agora. Tente de novo em alguns minutos.', 503)
    if (resumo.valorFalta <= 0) return responder()
    const pedido = { pessoas: resumo.falta, open: resumo.faltaOpen }

    const emailInformado = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 120) : ''
    const email = emailCadastro ?? (EMAIL_OK.test(emailInformado) ? emailInformado : null)

    try {
      if (acao === 'pix') {
        await gerarPix(supabase, insider, pedido, linhas, email)
      } else {
        if (!email) return erro('Informe um e-mail para receber o comprovante.', 400)
        const porInsider = await rateLimit(`confra-insiders:cartao-insider:${insider.id}`, 6, 3600)
        if (!porInsider.ok) return erro('Muitas tentativas com cartão. Tente o Pix ou espere um pouco.', 429)
        const cartao = lerCartao(body.cartao, cpf)
        if (typeof cartao === 'string') return erro(cartao, 400)
        await pagarCartao(supabase, insider, pedido, linhas, email, cartao, ip)
      }
    } catch (e) {
      if (e instanceof ErroPagamento) {
        linhas = await recarregar(supabase, insider.id, linhas)
        return NextResponse.json({ error: e.message, ...corpo(resumir(pessoas, open, linhas)) }, { status: 402 })
      }
      console.error('[confra-insiders] erro no pagamento:', e)
      return erro('Não deu para processar o pagamento agora. Tente de novo.', 500)
    }
    linhas = await recarregar(supabase, insider.id, linhas)
    resumo = resumir(pessoas, open, linhas)
  }

  return responder()

  function corpo(r: ReturnType<typeof resumir>) {
    return {
      nome: primeiroNome(insider.nome),
      confirmacao: confirmacao ?? null,
      pagamento: r,
      email: mascararEmail(emailCadastro),
      externo,
    }
  }
  function responder() {
    return NextResponse.json(corpo(resumo), { headers: { 'Cache-Control': 'no-store' } })
  }
}

async function recarregar(supabase: SupabaseClient, insiderId: string, atual: LinhaPagamento[]) {
  try {
    return await carregarPagamentos(supabase, insiderId)
  } catch {
    return atual
  }
}

function lerCartao(v: unknown, cpfInsider: string): DadosCartao | string {
  const c = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const nomeNoCartao = String(c.nome ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 60)
  const numero = soDigitos(c.numero)
  const validade = soDigitos(c.validade)
  const mes = validade.slice(0, 2)
  const ano = validade.slice(2)
  const cvv = soDigitos(c.cvv)
  const cpfTitular = soDigitos(c.cpf) || cpfInsider
  const cep = soDigitos(c.cep)
  const numeroEndereco = String(c.numeroEndereco ?? '').trim().slice(0, 10)

  if (nomeNoCartao.split(' ').length < 2) return 'Escreva o nome como está no cartão.'
  if (numero.length < 13 || numero.length > 19) return 'Confira o número do cartão.'
  if (!(Number(mes) >= 1 && Number(mes) <= 12) || (ano.length !== 2 && ano.length !== 4)) return 'Confira a validade (MM/AA).'
  if (cvv.length < 3 || cvv.length > 4) return 'Confira o código de segurança.'
  if (cpfTitular.length !== 11 && cpfTitular.length !== 14) return 'Confira o CPF do titular do cartão.'
  if (cep.length !== 8) return 'Confira o CEP do titular.'
  if (!numeroEndereco) return 'Informe o número do endereço do titular.'
  return { nomeNoCartao, numero, mes, ano, cvv, cpfTitular, cep, numeroEndereco }
}

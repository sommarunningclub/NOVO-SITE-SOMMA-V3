import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { openDaConfirmacao, pessoasDaConfirmacao } from '@/lib/confra-insiders/config'
import {
  carregarPagamentos,
  resumir,
  sincronizar,
  STATUS_ABERTOS,
  STATUS_PAGOS,
  type LinhaPagamento,
} from '@/lib/confra-insiders/pagamento'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

function codigoEquipe() {
  return (
    process.env.CONFRA_LISTA_CODIGO?.trim() ||
    process.env.PPT_SILVER_CARE_CODE?.trim() ||
    '258510'
  )
}

/** Cobrança aberta conferida há menos que isto não volta ao Asaas (a lista recarrega a cada 30 s). */
const INTERVALO_CONFERENCIA_MS = 60_000

export type Situacao =
  | 'pago'
  | 'pago_parcial'
  | 'pix_aberto'
  | 'recusado'
  | 'sem_pagamento'
  | 'nao_vai'
  | 'sem_resposta'

/**
 * Lista da Confra Insiders 2026. POST { codigo } com o código da equipe.
 * Uma linha por Insider ativo, com a resposta e a situação do pagamento.
 */
export async function POST(req: NextRequest) {
  const limite = await rateLimit(`confra-lista:${clientIp(req)}`, 40, 600)
  if (!limite.ok) return NextResponse.json({ error: 'Muitas tentativas. Espere alguns minutos.' }, { status: 429 })

  let body: { codigo?: unknown } = {}
  try {
    body = await req.json()
  } catch {}
  if (String(body.codigo ?? '').trim() !== codigoEquipe()) {
    return NextResponse.json({ error: 'Código incorreto.' }, { status: 401 })
  }

  const supabase = getServiceSupabase()
  if (!supabase) return NextResponse.json({ error: 'Erro de configuração.' }, { status: 500 })

  const [conf, ins] = await Promise.all([
    supabase
      .from('confra_insiders_2026')
      .select('insider_id, nome, vai, leva_convidado, convidado_nome, bebe, open_pessoas, atualizado_em'),
    supabase.from('dados_insiders').select('id, nome, ativo'),
  ])
  if (conf.error || ins.error) {
    console.error('[confra-lista]', conf.error?.message, ins.error?.message)
    return NextResponse.json({ error: 'Erro ao carregar.' }, { status: 500 })
  }

  let pagamentos: LinhaPagamento[] = []
  let pagamentosOk = true
  try {
    pagamentos = await carregarPagamentos(supabase)
    const agora = Date.now()
    const conferir = pagamentos.filter(
      l => STATUS_ABERTOS.has(l.status) && agora - new Date(l.atualizado_em).getTime() > INTERVALO_CONFERENCIA_MS
    )
    if (conferir.length) {
      const novas = new Map((await sincronizar(supabase, conferir)).map(l => [l.id, l]))
      // Marca como conferida mesmo sem mudança, para a próxima volta não repetir.
      const semMudanca = conferir.filter(l => novas.get(l.id)?.status === l.status).map(l => l.id)
      if (semMudanca.length) {
        await supabase
          .from('confra_insiders_2026_pagamentos')
          .update({ atualizado_em: new Date().toISOString() })
          .in('id', semMudanca)
      }
      pagamentos = pagamentos.map(l => novas.get(l.id) ?? l)
    }
  } catch (e) {
    pagamentosOk = false
    console.error('[confra-lista] pagamentos:', e)
  }

  const porInsider = new Map<string, LinhaPagamento[]>()
  for (const l of pagamentos) {
    const arr = porInsider.get(l.insider_id) ?? []
    arr.push(l)
    porInsider.set(l.insider_id, arr)
  }
  const confPorInsider = new Map((conf.data ?? []).map(c => [c.insider_id as string, c]))
  const ids = new Set<string>([
    ...(ins.data ?? []).filter(i => i.ativo !== false).map(i => i.id as string),
    ...confPorInsider.keys(),
    ...porInsider.keys(),
  ])
  const nomes = new Map((ins.data ?? []).map(i => [i.id as string, i.nome as string]))

  const linhas = [...ids].map(id => {
    const c = confPorInsider.get(id)
    const ps = porInsider.get(id) ?? []
    const confirmacao = c
      ? { vai: c.vai as boolean, leva_convidado: c.leva_convidado as boolean, bebe: c.bebe as boolean | null, open_pessoas: c.open_pessoas as number }
      : null
    const pessoas = pessoasDaConfirmacao(confirmacao)
    const open = openDaConfirmacao(confirmacao)
    const r = resumir(pessoas, open, ps)
    const pixAberto = ps.find(l => l.forma === 'PIX' && STATUS_ABERTOS.has(l.status))
    const recusas = ps.filter(l => l.status === 'RECUSADO').length

    let situacao: Situacao
    if (!c) situacao = 'sem_resposta'
    else if (!c.vai) situacao = 'nao_vai'
    else if (r.valorFalta === 0) situacao = 'pago'
    else if (r.valorPago > 0) situacao = 'pago_parcial'
    else if (pixAberto) situacao = 'pix_aberto'
    else if (recusas > 0) situacao = 'recusado'
    else situacao = 'sem_pagamento'

    return {
      nome: (c?.nome as string) || nomes.get(id) || '',
      situacao,
      vai: c ? (c.vai as boolean) : null,
      convidado: c?.leva_convidado ? (c.convidado_nome as string | null) || 'Nome a informar' : null,
      pessoas,
      pessoasPagas: r.pagas,
      bebe: c ? ((c.bebe as boolean | null) ?? null) : null,
      open,
      openPagas: r.openPagas,
      valorPago: r.valorPago,
      valorFalta: r.valorFalta,
      formas: r.formasPagas,
      pagoEm: r.pagoEm,
      pixGeradoEm: pixAberto?.criado_em ?? null,
      recusas,
      emailEnviado: ps.some(l => STATUS_PAGOS.has(l.status) && l.email_enviado_em),
      respondidoEm: (c?.atualizado_em as string) ?? null,
    }
  })

  linhas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

  const confirmados = linhas.filter(l => l.vai)
  const totais = {
    insiders: linhas.length,
    confirmados: confirmados.length,
    pessoasConfirmadas: confirmados.reduce((s, l) => s + l.pessoas, 0),
    pessoasPagas: linhas.reduce((s, l) => s + l.pessoasPagas, 0),
    openConfirmados: confirmados.reduce((s, l) => s + l.open, 0),
    openPagos: linhas.reduce((s, l) => s + l.openPagas, 0),
    arrecadado: linhas.reduce((s, l) => s + l.valorPago, 0),
    aReceber: confirmados.reduce((s, l) => s + l.valorFalta, 0),
    pagos: linhas.filter(l => l.situacao === 'pago').length,
    pixAberto: linhas.filter(l => l.situacao === 'pix_aberto').length,
    semPagamento: linhas.filter(l => l.situacao === 'sem_pagamento' || l.situacao === 'recusado' || l.situacao === 'pago_parcial').length,
    naoVao: linhas.filter(l => l.situacao === 'nao_vai').length,
    semResposta: linhas.filter(l => l.situacao === 'sem_resposta').length,
  }

  return NextResponse.json({ linhas, totais, pagamentosOk }, { headers: { 'Cache-Control': 'no-store' } })
}

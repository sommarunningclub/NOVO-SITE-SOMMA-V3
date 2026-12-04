import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { limparNome, nomeCompletoValido, primeiroNome } from '@/lib/confra-insiders/config'

export const dynamic = 'force-dynamic'

/**
 * Confra Insiders 2026.
 *
 * POST { acao: 'acessar', cpf }  → primeiro nome do Insider + confirmação atual.
 * POST { acao: 'salvar', cpf, vai, leva_convidado, convidado_nome, convidado_maior_18 }
 *
 * O CPF é a chave (pedido do Alex). Para não virar consulta de CPF, a resposta
 * traz só o primeiro nome e a própria confirmação, e o acesso tem rate limit.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const limite = await rateLimit(`confra-insiders:${ip}`, 30, 600)
  if (!limite.ok) {
    return NextResponse.json({ error: 'Muitas tentativas. Espere alguns minutos.' }, { status: 429 })
  }

  const supabase = getServiceSupabase()
  if (!supabase) return NextResponse.json({ error: 'Erro de configuração.' }, { status: 500 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }

  const cpf = String(body.cpf ?? '').replace(/\D/g, '')
  if (cpf.length !== 11) return NextResponse.json({ error: 'Confira o CPF.' }, { status: 400 })

  const { data: insiders, error } = await supabase.from('dados_insiders').select('id, nome, cpf, ativo')
  if (error) {
    console.error('[confra-insiders] erro ao buscar insiders:', error.message)
    return NextResponse.json({ error: 'Erro ao consultar. Tente de novo.' }, { status: 500 })
  }
  const insider = insiders?.find(i => i.cpf && String(i.cpf).replace(/\D/g, '') === cpf && i.ativo !== false)
  if (!insider) {
    return NextResponse.json(
      { error: 'Não achamos esse CPF na lista de Insiders. Se você é Insider, fala com a gente.' },
      { status: 404 }
    )
  }

  if (body.acao === 'salvar') {
    const vai = body.vai !== false
    const levaConvidado = vai && body.leva_convidado === true
    const convidado = levaConvidado ? limparNome(body.convidado_nome) : ''
    if (convidado && !nomeCompletoValido(convidado)) {
      return NextResponse.json({ error: 'Escreva nome e sobrenome do convidado.' }, { status: 400 })
    }
    if (convidado && body.convidado_maior_18 !== true) {
      return NextResponse.json({ error: 'Confirme que o convidado tem 18 anos ou mais.' }, { status: 400 })
    }

    const { error: erroSalvar } = await supabase.from('confra_insiders_2026').upsert(
      {
        insider_id: insider.id,
        nome: insider.nome,
        vai,
        leva_convidado: levaConvidado,
        convidado_nome: convidado || null,
        convidado_maior_18: !!convidado,
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: 'insider_id' }
    )
    if (erroSalvar) {
      console.error('[confra-insiders] erro ao salvar:', erroSalvar.message)
      return NextResponse.json({ error: 'Não deu para salvar agora. Tente de novo.' }, { status: 500 })
    }
  }

  const { data: confirmacao } = await supabase
    .from('confra_insiders_2026')
    .select('vai, leva_convidado, convidado_nome, atualizado_em')
    .eq('insider_id', insider.id)
    .maybeSingle()

  return NextResponse.json({ nome: primeiroNome(insider.nome), confirmacao: confirmacao ?? null })
}

import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

function codigoEquipe() {
  return (
    process.env.CONFRA_LISTA_CODIGO?.trim() ||
    process.env.PPT_SILVER_CARE_CODE?.trim() ||
    '258510'
  )
}

/** Lista da Confra Insiders 2026. POST { codigo } com o código da equipe. */
export async function POST(req: NextRequest) {
  const limite = await rateLimit(`confra-lista:${clientIp(req)}`, 20, 600)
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
      .select('insider_id, nome, vai, convidado_nome, atualizado_em')
      .order('atualizado_em', { ascending: false }),
    supabase.from('dados_insiders').select('id, nome, ativo'),
  ])
  if (conf.error || ins.error) {
    console.error('[confra-lista]', conf.error?.message, ins.error?.message)
    return NextResponse.json({ error: 'Erro ao carregar.' }, { status: 500 })
  }

  const respondidos = new Set((conf.data ?? []).map(c => c.insider_id))
  const semResposta = (ins.data ?? [])
    .filter(i => i.ativo !== false && !respondidos.has(i.id))
    .map(i => i.nome as string)
    .sort((a, b) => (a || '').localeCompare(b || '', 'pt-BR'))

  return NextResponse.json(
    {
      confirmacoes: (conf.data ?? []).map(c => ({
        nome: c.nome,
        vai: c.vai,
        convidado: c.convidado_nome,
        atualizado_em: c.atualizado_em,
      })),
      semResposta,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

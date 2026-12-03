import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { ITEM_OUTROS, extrasDoEvento } from '@/lib/check-in/extras'

export const dynamic = 'force-dynamic'

/**
 * Totais do café compartilhado de um evento: quantas pessoas vão levar cada
 * item e quantos brinquedos vêm. Público, mas só números: nome, CPF e o texto
 * livre de "Outros" nunca saem daqui.
 *
 * GET /api/checkin/cafe?evento=<id>
 */
export async function GET(request: NextRequest) {
  const eventoId = request.nextUrl.searchParams.get('evento') || ''
  const extras = extrasDoEvento(eventoId)
  if (!extras?.cafe) {
    return NextResponse.json({ error: 'Evento sem café compartilhado' }, { status: 404 })
  }

  const vazio = Object.fromEntries([...extras.cafe.itens.map(i => i.id), ITEM_OUTROS].map(id => [id, 0]))
  const resposta = (corpo: object) =>
    NextResponse.json(corpo, {
      headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30' },
    })

  const supabase = getServiceSupabase()
  if (!supabase) return resposta({ itens: vazio, total: 0, brinquedos: 0 })

  const { data, error } = await supabase
    .from('checkin_cafe_comunidade')
    .select('item, leva_brinquedo')
    .eq('evento_id', eventoId)
    .limit(5000)

  if (error) {
    console.error('[site] Erro ao contar o Café da Comunidade:', error.message)
    return resposta({ itens: vazio, total: 0, brinquedos: 0 })
  }

  const itens = { ...vazio }
  let brinquedos = 0
  for (const linha of data || []) {
    const chave = linha.item in itens ? linha.item : ITEM_OUTROS
    itens[chave] += 1
    if (linha.leva_brinquedo) brinquedos += 1
  }

  return resposta({ itens, total: data?.length ?? 0, brinquedos })
}

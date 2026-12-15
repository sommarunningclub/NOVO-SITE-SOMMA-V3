import { NextResponse } from 'next/server'
import { getServiceSupabase, getSupabase } from '@/lib/supabase'
import { contarInscritos } from '@/lib/check-in/vagas'

// Cache curto (ISR 15s): esta rota é chamada em TODO load do /check-in. Sem cache,
// centenas de pessoas num sábado de evento = centenas de leituras idênticas no banco.
// Com 15s, o Supabase é consultado ~1x a cada 15s e o resto sai do cache do edge.
// (dado de evento muda pouco; 15s de defasagem é imperceptível para o check-in.)
export const revalidate = 15

// `eventos` é dado PÚBLICO (RLS permite leitura anon). Usar a anon key desacopla
// a listagem da service-role — o check-in aberto na gestão sempre aparece no site.
export async function GET() {
  try {
    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ proximo_evento: null, historico: [] }, { status: 200 })
    }
    const today = new Date().toISOString().split('T')[0]

    // Próximos eventos (futuros ou abertos/bloqueados, excluindo encerrados e ocultos)
    const { data: upcoming, error: upErr } = await supabase
      .from('eventos')
      .select('id, titulo, slug, data_evento, horario_inicio, local, local_url, lp_url, tipo, checkin_status, pelotoes, descricao, capacidade')
      .or(`data_evento.gt.${today},checkin_status.eq.aberto,checkin_status.eq.bloqueado`)
      .neq('checkin_status', 'encerrado')
      .eq('oculto_no_checkin_publico', false)
      .order('data_evento', { ascending: true })
      .limit(10)

    if (upErr) {
      console.error('[site] Erro ao buscar próximos eventos:', upErr)
    }

    const upcomingIds = (upcoming || []).map(e => e.id)

    // Histórico (últimos 30 dias, apenas encerrados)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const { data: historico, error: histErr } = await supabase
      .from('eventos')
      .select('id, titulo, slug, data_evento, local, checkin_status')
      .eq('checkin_status', 'encerrado')
      .eq('oculto_no_checkin_publico', false)
      .gte('data_evento', thirtyDaysAgo)
      .not('id', 'in', `(${upcomingIds.join(',')})`)
      .order('data_evento', { ascending: false })
      .limit(10)

    if (histErr) {
      console.error('[site] Erro ao buscar histórico:', histErr)
    }

    // Vagas: só para evento com capacidade. A contagem lê `checkins`, que é
    // privada, então usa a service-role; sem ela, o evento segue sem contador.
    const comCapacidade = (upcoming || []).filter(e => typeof e.capacidade === 'number' && e.capacidade > 0)
    const service = comCapacidade.length ? getServiceSupabase() : null
    const inscritos = service ? await contarInscritos(service, comCapacidade.map(e => e.id)) : {}
    const proximos = (upcoming || []).map(e => {
      const n = inscritos[e.id]
      return {
        ...e,
        vagas_restantes:
          typeof e.capacidade === 'number' && e.capacidade > 0 && typeof n === 'number'
            ? Math.max(0, e.capacidade - n)
            : null,
      }
    })

    return NextResponse.json({
      proximos_eventos: proximos,
      proximo_evento: proximos[0] || null,
      historico: historico || [],
    })
  } catch (error) {
    console.error('[site] Erro em GET /api/eventos:', error)
    return NextResponse.json(
      { proximo_evento: null, historico: [] },
      { status: 500 }
    )
  }
}

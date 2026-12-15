import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Vagas de evento com `eventos.capacidade` preenchida (ex.: treino de HYROX
 * com 20 lugares). Sem capacidade, o evento não tem limite.
 *
 * Conta só check-ins que ocupam lugar: os ativos (ou antigos, sem status).
 * Quem transferiu o ingresso fica com outro status e não conta duas vezes.
 */
const OCUPA_VAGA = 'status.is.null,status.eq.ativo'

export async function contarInscritos(
  supabase: SupabaseClient,
  eventoIds: string[],
): Promise<Record<string, number>> {
  const contagem: Record<string, number> = {}
  await Promise.all(
    eventoIds.map(async id => {
      const { count, error } = await supabase
        .from('checkins')
        .select('id', { count: 'exact', head: true })
        .eq('evento_id', id)
        .or(OCUPA_VAGA)
      if (error) {
        console.error('[site] Erro ao contar inscritos:', error.message, { id })
        return
      }
      contagem[id] = count ?? 0
    }),
  )
  return contagem
}

/**
 * Confere, depois de gravar, se o check-in ficou dentro das vagas.
 *
 * Duas pessoas podem passar pela conta "ainda tem vaga" ao mesmo tempo; a
 * ordem de chegada (horário do check-in, depois id) decide quem fica, e quem
 * ficou de fora apaga o próprio registro. Assim o evento nunca passa do limite.
 */
export async function dentroDasVagas(
  supabase: SupabaseClient,
  eventoId: string,
  capacidade: number,
  checkinId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('checkins')
    .select('id')
    .eq('evento_id', eventoId)
    .or(OCUPA_VAGA)
    .order('data_hora_checkin', { ascending: true })
    .order('id', { ascending: true })
    .limit(capacidade)
  // Se a conferência falhar, o check-in fica: melhor uma vaga a mais do que
  // tirar alguém que já recebeu a confirmação na tela.
  if (error || !data) return true
  return data.some(r => String(r.id) === String(checkinId))
}

export const MENSAGEM_ESGOTADO = 'As vagas acabaram. Fique de olho nos próximos encontros!'

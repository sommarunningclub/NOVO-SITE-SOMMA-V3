import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'
import { registrarAceites } from '@/lib/aceites/registrar'
import { ITEM_OUTROS, extrasDoEvento, limparItemOutro } from '@/lib/check-in/extras'
import { MENSAGEM_ESGOTADO, contarInscritos, dentroDasVagas } from '@/lib/check-in/vagas'
import { enviaConfirmacaoDeCheckin, enviarConfirmacaoCheckin, type EventoCheckin } from '@/lib/emails/check-in-confirmacao'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = getServiceSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Configuração do banco ausente' }, { status: 500 })
    }
    const body = await request.json()

    const {
      nome_completo,
      email,
      telefone,
      cpf,
      sexo,
      pelotao,
      data_do_evento,
      nome_do_evento,
      evento_id,
      aceite_imagem,
      cafe_item,
      cafe_outro,
      leva_brinquedo,
    } = body

    // Validação básica
    if (!nome_completo || !email || !telefone || !cpf || !sexo) {
      return NextResponse.json(
        { error: 'Campos obrigatórios faltando' },
        { status: 400 }
      )
    }

    if (aceite_imagem !== true) {
      return NextResponse.json(
        { error: 'Aceite o Termo de Uso de Imagem para confirmar. Se a opção não aparecer, atualize a página.' },
        { status: 400 }
      )
    }

    // Café compartilhado: no evento que tem a lista, escolher um item é obrigatório.
    const extras = extrasDoEvento(evento_id)
    let cafe: { item: string; item_outro: string | null } | null = null
    if (extras?.cafe) {
      const item = typeof cafe_item === 'string' ? cafe_item : ''
      const outro = limparItemOutro(cafe_outro)
      const valido =
        item === ITEM_OUTROS ? outro.length >= 2 : extras.cafe.itens.some(i => i.id === item)
      if (!valido) {
        return NextResponse.json(
          { error: `Escolha o que você vai levar para o ${extras.cafe.nome}.` },
          { status: 400 }
        )
      }
      cafe = { item, item_outro: item === ITEM_OUTROS ? outro : null }
    }

    // Verificar duplicidade: mesmo CPF + mesmo evento
    if (evento_id) {
      const cpfLimpo = cpf.replace(/\D/g, '')
      const { data: existing } = await supabase
        .from('checkins')
        .select('id')
        .eq('evento_id', evento_id)
        .or(`cpf.eq.${cpfLimpo},cpf.eq.${cpf}`)
        .limit(1)

      if (existing && existing.length > 0) {
        return NextResponse.json(
          { error: 'Você já está inscrito neste evento. Cada CPF pode ser cadastrado apenas uma vez por evento.' },
          { status: 409 }
        )
      }
    }

    // Evento com vagas contadas (eventos.capacidade): recusa quando lotou.
    let capacidade: number | null = null
    let evento: EventoCheckin | null = null
    if (evento_id) {
      const { data: ev } = await supabase
        .from('eventos')
        .select('id, titulo, data_evento, horario_inicio, local, local_url, capacidade')
        .eq('id', evento_id)
        .maybeSingle()
      if (ev) evento = ev as EventoCheckin
      capacidade = typeof ev?.capacidade === 'number' && ev.capacidade > 0 ? ev.capacidade : null
      if (capacidade) {
        const inscritos = (await contarInscritos(supabase, [evento_id]))[evento_id] ?? 0
        if (inscritos >= capacidade) {
          return NextResponse.json({ error: MENSAGEM_ESGOTADO, esgotado: true }, { status: 410 })
        }
      }
    }

    // Inserir na tabela checkins
    const { data, error } = await supabase
      .from('checkins')
      .insert([
        {
          nome_completo,
          email,
          telefone,
          cpf,
          sexo,
          pelotao: pelotao || null,
          data_do_evento: data_do_evento || '',
          nome_do_evento: nome_do_evento || '',
          evento_id: evento_id || null,
          data_hora_checkin: new Date().toISOString(),
          validacao_do_checkin: false,
        },
      ])
      .select()

    if (error) {
      console.error('[v0] Erro ao inserir check-in:', error.message, error.details, error.hint)
      return NextResponse.json(
        { error: `Erro ao salvar check-in: ${error.message}` },
        { status: 500 }
      )
    }

    // Duas pessoas podem ter passado pela conta acima ao mesmo tempo: quem
    // chegou depois do limite tem o registro apagado e recebe "esgotado".
    const checkinId = data?.[0]?.id
    if (capacidade && evento_id && checkinId) {
      const ficou = await dentroDasVagas(supabase, evento_id, capacidade, checkinId)
      if (!ficou) {
        await supabase.from('checkins').delete().eq('id', checkinId)
        return NextResponse.json({ error: MENSAGEM_ESGOTADO, esgotado: true }, { status: 410 })
      }
    }

    // A escolha do café não pode derrubar o check-in, que já foi gravado:
    // se falhar (ex.: tabela ainda não criada), fica só o registro no log.
    if (cafe && evento_id) {
      const { error: cafeErr } = await supabase.from('checkin_cafe_comunidade').upsert(
        {
          checkin_id: data?.[0]?.id ?? null,
          evento_id,
          cpf: String(cpf).replace(/\D/g, ''),
          nome: String(nome_completo).trim(),
          item: cafe.item,
          item_outro: cafe.item_outro,
          leva_brinquedo: leva_brinquedo === true,
        },
        { onConflict: 'evento_id,cpf' }
      )
      if (cafeErr) {
        console.error('[site] Café da Comunidade não gravado:', cafeErr.message, { evento_id, item: cafe.item })
      }
    }

    await registrarAceites(request, {
      tipos: ['uso_imagem'],
      origem: 'check-in',
      cpf,
      nome: nome_completo,
      email,
      eventoId: evento_id || null,
    })

    // E-mail com data, horário e endereço. Falhar aqui não desfaz o check-in.
    if (evento && checkinId && enviaConfirmacaoDeCheckin(evento)) {
      try {
        await enviarConfirmacaoCheckin({ checkinId, nome: nome_completo, email, evento })
      } catch (e) {
        console.error('[site] E-mail de confirmação do check-in falhou:', e)
      }
    }

    return NextResponse.json(
      { success: true, data },
      { status: 201 }
    )
  } catch (error) {
    console.error('[v0] Erro no servidor:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

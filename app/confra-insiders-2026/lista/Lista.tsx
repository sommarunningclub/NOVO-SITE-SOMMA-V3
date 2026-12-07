'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

type Situacao = 'pago' | 'pago_parcial' | 'pix_aberto' | 'recusado' | 'sem_pagamento' | 'nao_vai' | 'sem_resposta'

type Linha = {
  id: string
  nome: string
  levaConvidado: boolean
  convidadoNome: string | null
  externo: boolean
  convidadoCpf: string | null
  situacao: Situacao
  vai: boolean | null
  convidado: string | null
  pessoas: number
  pessoasPagas: number
  bebe: boolean | null
  open: number
  openPagas: number
  valorPago: number
  valorFalta: number
  formas: ('PIX' | 'CREDIT_CARD')[]
  pagoEm: string | null
  pixGeradoEm: string | null
  recusas: number
  emailEnviado: boolean
  respondidoEm: string | null
}

type Dados = {
  linhas: Linha[]
  pagamentosOk: boolean
  totais: {
    insiders: number
    confirmados: number
    pessoasConfirmadas: number
    pessoasPagas: number
    openConfirmados: number
    openPagos: number
    arrecadado: number
    aReceber: number
    pagos: number
    pixAberto: number
    semPagamento: number
    naoVao: number
    semResposta: number
  }
}

const CHAVE = 'confra-lista-codigo'

const SITUACOES: Record<Situacao, { rotulo: string; cor: string }> = {
  pago: { rotulo: 'Pago', cor: 'bg-[#30D158]/15 text-[#30D158] border-[#30D158]/30' },
  pago_parcial: { rotulo: 'Pagou parte', cor: 'bg-[#FFD60A]/15 text-[#FFD60A] border-[#FFD60A]/30' },
  pix_aberto: { rotulo: 'Gerou Pix, não pagou', cor: 'bg-[#FF9F0A]/15 text-[#FF9F0A] border-[#FF9F0A]/30' },
  recusado: { rotulo: 'Cartão recusado', cor: 'bg-[#FF453A]/15 text-[#FF8A80] border-[#FF453A]/30' },
  sem_pagamento: { rotulo: 'Confirmou, não pagou', cor: 'bg-[#FF453A]/15 text-[#FF8A80] border-[#FF453A]/30' },
  nao_vai: { rotulo: 'Não vai', cor: 'bg-white/5 text-white/50 border-white/10' },
  sem_resposta: { rotulo: 'Sem resposta', cor: 'bg-white/5 text-white/50 border-white/10' },
}

const FILTROS: { id: 'todos' | 'pagou' | 'pix' | 'nao_pagou' | 'nao_vai' | 'sem_resposta'; rotulo: string; casa: (s: Situacao) => boolean }[] = [
  { id: 'todos', rotulo: 'Todos', casa: () => true },
  { id: 'pagou', rotulo: 'Pagaram', casa: s => s === 'pago' },
  { id: 'pix', rotulo: 'Pix gerado', casa: s => s === 'pix_aberto' },
  { id: 'nao_pagou', rotulo: 'Ainda não pagaram', casa: s => s === 'sem_pagamento' || s === 'recusado' || s === 'pago_parcial' || s === 'pix_aberto' },
  { id: 'nao_vai', rotulo: 'Não vão', casa: s => s === 'nao_vai' },
  { id: 'sem_resposta', rotulo: 'Sem resposta', casa: s => s === 'sem_resposta' },
]

const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const forma = (f: Linha['formas']) => f.map(x => (x === 'PIX' ? 'Pix' : 'Cartão')).join(' + ')

function quando(iso: string | null) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function Lista() {
  const [codigo, setCodigo] = useState('')
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['id']>('todos')
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async (c: string, extra: object = {}): Promise<boolean> => {
    setCarregando(true)
    setErro('')
    try {
      const r = await fetch('/api/confra-insiders/lista', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ codigo: c, ...extra }),
      })
      const j = await r.json()
      if (!r.ok) {
        setErro(j.error || 'Erro.')
        if (r.status === 401) sessionStorage.removeItem(CHAVE)
        return false
      }
      sessionStorage.setItem(CHAVE, c)
      setDados(j)
      return true
    } catch {
      setErro('Sem conexão. Tente de novo.')
      return false
    } finally {
      setCarregando(false)
    }
  }, [])

  async function salvarEdicao(id: string, campos: object) {
    if (await carregar(codigo, { acao: 'editar', insider_id: id, ...campos })) {
      setEditando(null)
      setAviso('Confirmação atualizada.')
    }
  }

  async function apagar(l: Linha) {
    const pago = l.valorPago ? `\n\n${l.nome.split(' ')[0]} já pagou ${reais(l.valorPago)}. O pagamento continua registrado; a devolução é com vocês.` : ''
    if (!window.confirm(`Apagar a confirmação de ${l.nome}?${pago}`)) return
    if (await carregar(codigo, { acao: 'apagar', insider_id: l.id })) {
      setEditando(null)
      setAviso(`Confirmação de ${l.nome} apagada.`)
    }
  }

  useEffect(() => {
    const salvo = sessionStorage.getItem(CHAVE)
    if (salvo) {
      setCodigo(salvo)
      carregar(salvo)
    }
  }, [carregar])

  useEffect(() => {
    if (!dados) return
    if (editando) return
    const t = setInterval(() => carregar(codigo), 30000)
    return () => clearInterval(t)
  }, [dados, codigo, carregar, editando])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  const visiveis = useMemo(() => {
    if (!dados) return []
    const f = FILTROS.find(x => x.id === filtro)!
    const b = busca.trim().toLowerCase()
    return dados.linhas.filter(l => f.casa(l.situacao) && (!b || l.nome.toLowerCase().includes(b) || (l.convidado ?? '').toLowerCase().includes(b)))
  }, [dados, filtro, busca])

  if (!dados) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] px-5 py-16 text-white">
        <form
          onSubmit={e => {
            e.preventDefault()
            carregar(codigo)
          }}
          className="mx-auto max-w-sm rounded-3xl border border-white/10 bg-[#141414] p-7"
        >
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#ff4d00]">Confra Insiders</p>
          <h1 className="mt-2 text-2xl font-extrabold">Painel da confra</h1>
          <p className="mt-2 text-sm text-white/60">Digite o código da equipe.</p>
          <input
            value={codigo}
            onChange={e => setCodigo(e.target.value)}
            inputMode="numeric"
            type="password"
            autoFocus
            className="mt-5 w-full rounded-2xl border border-white/15 bg-black px-4 py-3 text-lg outline-none focus:border-[#ff4d00]"
          />
          {erro && <p className="mt-3 text-sm text-red-400">{erro}</p>}
          <button
            disabled={carregando || !codigo}
            className="mt-5 w-full rounded-2xl bg-[#ff4d00] py-3 font-bold text-black disabled:opacity-50"
          >
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </main>
    )
  }

  const t = dados.totais

  function exportar() {
    const linhas = [
      ['Nome', 'Insider', 'Situação', 'Convidado', 'CPF do convidado', 'Pessoas', 'Pessoas pagas', 'Bebe', 'Open de cerveja', 'Open pago', 'Valor pago', 'Falta pagar', 'Forma', 'Pago em', 'Pix gerado em', 'Cartões recusados', 'E-mail enviado', 'Respondeu em'],
      ...dados!.linhas.map(l => [
        l.nome,
        l.externo ? 'Não' : 'Sim',
        SITUACOES[l.situacao].rotulo,
        l.convidado ?? '',
        l.convidadoCpf ?? '',
        String(l.pessoas),
        String(l.pessoasPagas),
        l.bebe === null ? '' : l.bebe ? 'Sim' : 'Não',
        l.open ? String(l.open) : '',
        l.openPagas ? String(l.openPagas) : '',
        l.valorPago ? reais(l.valorPago) : '',
        l.valorFalta ? reais(l.valorFalta) : '',
        forma(l.formas),
        quando(l.pagoEm),
        quando(l.pixGeradoEm),
        l.recusas ? String(l.recusas) : '',
        l.emailEnviado ? 'Sim' : '',
        quando(l.respondidoEm),
      ]),
    ]
    const csv = linhas.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'confra-insiders-2026.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const Numero = ({ valor, rotulo, destaque }: { valor: string | number; rotulo: string; destaque?: boolean }) => (
    <div className={`rounded-2xl border p-4 ${destaque ? 'border-[#ff4d00]/40 bg-[#ff4d00]/10' : 'border-white/10 bg-[#141414]'}`}>
      <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{valor}</p>
      <p className="mt-1 text-[13px] text-white/60">{rotulo}</p>
    </div>
  )

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-5 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#ff4d00]">Confra Insiders · 12 e 13/12</p>
            <h1 className="mt-1 text-3xl font-extrabold">Painel da confra</h1>
            <p className="mt-1 text-[13px] text-white/50">
              Presença e pagamento (R$ 35 por pessoa). Atualiza sozinho a cada 30 segundos.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                if (await carregar(codigo)) setAviso('Lista atualizada.')
              }}
              disabled={carregando}
              className="rounded-xl bg-[#ff4d00] px-4 py-2 text-sm font-bold text-black hover:opacity-90 disabled:opacity-50"
            >
              {carregando ? 'Atualizando...' : 'Atualizar'}
            </button>
            <button onClick={exportar} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10">
              Exportar planilha
            </button>
          </div>
        </div>

        {!dados.pagamentosOk && (
          <p className="mt-5 rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/10 px-4 py-3 text-sm text-[#FF8A80]">
            Os pagamentos não carregaram. Se for a primeira vez, falta rodar o SQL da tabela confra_insiders_2026_pagamentos no Supabase.
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Numero valor={reais(t.arrecadado)} rotulo="Arrecadado" destaque />
          <Numero valor={`${t.pessoasPagas}/${t.pessoasConfirmadas}`} rotulo="Pessoas pagas / confirmadas" />
          <Numero valor={reais(t.aReceber)} rotulo="Falta receber dos confirmados" />
          <Numero valor={t.confirmados} rotulo="Insiders que vão" />
          <Numero valor={t.pagos} rotulo="Pagaram tudo" />
          <Numero valor={t.pixAberto} rotulo="Gerou Pix, não pagou" />
          <Numero valor={t.semPagamento} rotulo="Confirmou, não pagou" />
          <Numero valor={`${t.semResposta} · ${t.naoVao}`} rotulo="Sem resposta · não vão" />
          <Numero valor={`${t.openPagos}/${t.openConfirmados}`} rotulo="Opens de cerveja pagos / pedidos" />
        </div>

        {(aviso || erro) && (
          <p
            className={`mt-6 rounded-2xl border px-4 py-3 text-sm ${
              erro ? 'border-[#FF453A]/30 bg-[#FF453A]/10 text-[#FF8A80]' : 'border-[#30D158]/30 bg-[#30D158]/10 text-[#30D158]'
            }`}
          >
            {erro || aviso}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-2">
          {FILTROS.map(f => {
            const n = dados.linhas.filter(l => f.casa(l.situacao)).length
            return (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                  filtro === f.id ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/15 text-white/70 hover:bg-white/5'
                }`}
              >
                {f.rotulo} <span className="opacity-60">{n}</span>
              </button>
            )
          })}
          <input
            value={busca}
            onChange={e => setBusca(e.target.value)}
            placeholder="Buscar nome"
            className="ml-auto h-9 w-full rounded-full border border-white/15 bg-black px-4 text-sm outline-none focus:border-[#ff4d00] sm:w-56"
          />
        </div>

        <ul className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141414]">
          {visiveis.length === 0 && <li className="p-4 text-sm text-white/50">Ninguém aqui.</li>}
          {visiveis.map((l, i) => (
            <li key={l.id || `${l.nome}-${i}`} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  {l.nome}
                  {l.externo && (
                    <span className="ml-2 rounded-full border border-white/20 px-2 py-0.5 align-middle text-[11px] font-semibold text-white/60">
                      Não é Insider
                    </span>
                  )}
                </p>
                {l.vai && (
                  <p className="text-[13px] text-white/60">
                    {l.convidado ? `+ ${l.convidado}` : 'Sem convidado'}
                    {l.open ? ` · Open de cerveja (${l.open})` : l.bebe === false ? ' · Não bebe' : ''}
                  </p>
                )}
                <p className="mt-1 text-[12px] text-white/40">
                  {[
                    l.pagoEm && `Pago em ${quando(l.pagoEm)}${l.formas.length ? ` · ${forma(l.formas)}` : ''}`,
                    l.situacao === 'pix_aberto' && l.pixGeradoEm && `Pix gerado em ${quando(l.pixGeradoEm)}`,
                    l.recusas > 0 && `${l.recusas} cartão recusado${l.recusas > 1 ? 's' : ''}`,
                    l.pessoasPagas > 0 && !l.emailEnviado && 'E-mail ainda não enviado',
                    !l.pagoEm && l.respondidoEm && `Respondeu em ${quando(l.respondidoEm)}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${SITUACOES[l.situacao].cor}`}>
                  {SITUACOES[l.situacao].rotulo}
                </span>
                {l.vai ? (
                  <span className="text-[13px] tabular-nums text-white/70">
                    {l.valorPago ? reais(l.valorPago) : 'R$ 0'}
                    {l.valorFalta ? <span className="text-white/40"> · falta {reais(l.valorFalta)}</span> : null}
                  </span>
                ) : l.valorPago ? (
                  <span className="text-[13px] tabular-nums text-[#FFD60A]">Pagou {reais(l.valorPago)}</span>
                ) : null}
                {editando !== l.id && (
                  <div className="mt-1 flex gap-3 text-[13px] font-semibold">
                    <button onClick={() => setEditando(l.id)} className="text-white/70 hover:text-white">
                      {l.vai === null ? 'Confirmar por ele' : 'Editar'}
                    </button>
                    {l.vai !== null && (
                      <button onClick={() => apagar(l)} disabled={carregando} className="text-[#FF8A80]/80 hover:text-[#FF8A80]">
                        Apagar
                      </button>
                    )}
                  </div>
                )}
              </div>
              </div>
              {editando === l.id && (
                <Editor linha={l} salvando={carregando} onCancelar={() => setEditando(null)} onSalvar={c => salvarEdicao(l.id, c)} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

function Escolha<T extends string | number | boolean>({
  rotulo,
  valor,
  opcoes,
  onChange,
}: {
  rotulo: string
  valor: T | null
  opcoes: { v: T; r: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/45">{rotulo}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {opcoes.map(o => (
          <button
            key={String(o.v)}
            type="button"
            onClick={() => onChange(o.v)}
            className={`rounded-xl border px-3.5 py-2 text-[14px] font-semibold ${
              valor === o.v ? 'border-[#ff4d00] bg-[#ff4d00] text-black' : 'border-white/15 text-white/75 hover:bg-white/5'
            }`}
          >
            {o.r}
          </button>
        ))}
      </div>
    </div>
  )
}

function Editor({
  linha,
  salvando,
  onSalvar,
  onCancelar,
}: {
  linha: Linha
  salvando: boolean
  onSalvar: (campos: object) => void
  onCancelar: () => void
}) {
  const [vai, setVai] = useState<boolean>(linha.vai ?? true)
  const [comConvidado, setComConvidado] = useState(linha.levaConvidado)
  const [convidado, setConvidado] = useState(linha.convidadoNome ?? '')
  const [bebe, setBebe] = useState<boolean | null>(linha.bebe)
  const [open, setOpen] = useState(linha.open)

  const maxOpen = comConvidado ? 2 : 1
  const openOpcoes = [
    { v: 0, r: 'Sem open' },
    { v: 1, r: comConvidado ? 'Open para 1' : 'Com open' },
    ...(comConvidado ? [{ v: 2, r: 'Open para os 2' }] : []),
  ]

  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        onSalvar({
          vai,
          leva_convidado: vai && comConvidado,
          convidado_nome: vai && comConvidado ? convidado : '',
          bebe: vai ? bebe : null,
          open_pessoas: vai && bebe ? Math.min(open, maxOpen) : 0,
        })
      }}
      className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-black/40 p-4"
    >
      <Escolha rotulo="Presença" valor={vai} onChange={setVai} opcoes={[{ v: true, r: 'Vai' }, { v: false, r: 'Não vai' }]} />
      {vai && (
        <>
          <Escolha
            rotulo="Convidado"
            valor={comConvidado}
            onChange={v => {
              setComConvidado(v)
              if (!v) setOpen(o => Math.min(o, 1))
            }}
            opcoes={[{ v: false, r: 'Sem convidado' }, { v: true, r: 'Com convidado' }]}
          />
          {comConvidado && (
            <input
              value={convidado}
              onChange={e => setConvidado(e.target.value.slice(0, 80))}
              placeholder="Nome e sobrenome do convidado (pode ficar em branco)"
              className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-[15px] outline-none focus:border-[#ff4d00]"
            />
          )}
          <Escolha rotulo="Bebe bebida alcoólica" valor={bebe} onChange={setBebe} opcoes={[{ v: true, r: 'Sim' }, { v: false, r: 'Não' }]} />
          {bebe && <Escolha rotulo="Open de cerveja (R$ 35 por pessoa)" valor={Math.min(open, maxOpen)} onChange={setOpen} opcoes={openOpcoes} />}
        </>
      )}
      {linha.valorPago > 0 && (
        <p className="text-[13px] text-[#FFD60A]">
          Já pagou {reais(linha.valorPago)}. Se a mudança aumentar o valor, a diferença aparece para ele pagar na página; se diminuir, a devolução é com vocês.
        </p>
      )}
      <div className="flex gap-2">
        <button disabled={salvando} className="rounded-xl bg-[#ff4d00] px-5 py-2.5 text-[14px] font-bold text-black disabled:opacity-50">
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" onClick={onCancelar} className="rounded-xl border border-white/20 px-5 py-2.5 text-[14px] font-semibold">
          Cancelar
        </button>
      </div>
    </form>
  )
}

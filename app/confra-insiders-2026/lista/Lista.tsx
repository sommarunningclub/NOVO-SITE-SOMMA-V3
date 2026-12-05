'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

type Situacao = 'pago' | 'pago_parcial' | 'pix_aberto' | 'recusado' | 'sem_pagamento' | 'nao_vai' | 'sem_resposta'

type Linha = {
  nome: string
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

  const carregar = useCallback(async (c: string) => {
    setCarregando(true)
    setErro('')
    try {
      const r = await fetch('/api/confra-insiders/lista', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ codigo: c }),
      })
      const j = await r.json()
      if (!r.ok) {
        setErro(j.error || 'Erro.')
        if (r.status === 401) sessionStorage.removeItem(CHAVE)
        return
      }
      sessionStorage.setItem(CHAVE, c)
      setDados(j)
    } catch {
      setErro('Sem conexão. Tente de novo.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    const salvo = sessionStorage.getItem(CHAVE)
    if (salvo) {
      setCodigo(salvo)
      carregar(salvo)
    }
  }, [carregar])

  useEffect(() => {
    if (!dados) return
    const t = setInterval(() => carregar(codigo), 30000)
    return () => clearInterval(t)
  }, [dados, codigo, carregar])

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
      ['Insider', 'Situação', 'Convidado', 'Pessoas', 'Pessoas pagas', 'Bebe', 'Open de cerveja', 'Open pago', 'Valor pago', 'Falta pagar', 'Forma', 'Pago em', 'Pix gerado em', 'Cartões recusados', 'E-mail enviado', 'Respondeu em'],
      ...dados!.linhas.map(l => [
        l.nome,
        SITUACOES[l.situacao].rotulo,
        l.convidado ?? '',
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
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#ff4d00]">Confra Insiders · 12/12</p>
            <h1 className="mt-1 text-3xl font-extrabold">Painel da confra</h1>
            <p className="mt-1 text-[13px] text-white/50">
              Presença e pagamento (R$ 35 por pessoa). Atualiza sozinho a cada 30 segundos.
            </p>
          </div>
          <button onClick={exportar} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10">
            Exportar planilha
          </button>
        </div>

        {!dados.pagamentosOk && (
          <p className="mt-5 rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/10 px-4 py-3 text-sm text-[#FF8A80]">
            Os pagamentos não carregaram. Se for a primeira vez, falta rodar o SQL da tabela confra_insiders_2026_pagamentos no Supabase.
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            <li key={`${l.nome}-${i}`} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold">{l.nome}</p>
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
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

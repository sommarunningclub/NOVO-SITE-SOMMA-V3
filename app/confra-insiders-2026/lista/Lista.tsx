'use client'

import { useCallback, useEffect, useState } from 'react'

type Confirmacao = { nome: string | null; vai: boolean; convidado: string | null; atualizado_em: string }
type Dados = { confirmacoes: Confirmacao[]; semResposta: string[] }

const CHAVE = 'confra-lista-codigo'

function quando(iso: string) {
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
          <h1 className="mt-2 text-2xl font-extrabold">Lista de confirmados</h1>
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

  const vao = dados.confirmacoes.filter(c => c.vai)
  const naoVao = dados.confirmacoes.filter(c => !c.vai)
  const convidados = vao.filter(c => c.convidado).length

  function exportar() {
    const linhas = [
      ['Insider', 'Presença', 'Convidado', 'Atualizado em'],
      ...dados!.confirmacoes.map(c => [c.nome || '', c.vai ? 'Vai' : 'Não vai', c.convidado || '', quando(c.atualizado_em)]),
      ...dados!.semResposta.map(n => [n || '', 'Sem resposta', '', '']),
    ]
    const csv = linhas.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'confra-insiders-2026.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const Numero = ({ valor, rotulo, destaque }: { valor: number; rotulo: string; destaque?: boolean }) => (
    <div className={`rounded-2xl border p-4 ${destaque ? 'border-[#ff4d00]/40 bg-[#ff4d00]/10' : 'border-white/10 bg-[#141414]'}`}>
      <p className="text-3xl font-extrabold">{valor}</p>
      <p className="mt-1 text-[13px] text-white/60">{rotulo}</p>
    </div>
  )

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-5 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#ff4d00]">Confra Insiders · 12/12</p>
            <h1 className="mt-1 text-3xl font-extrabold">Lista de confirmados</h1>
            <p className="mt-1 text-[13px] text-white/50">Atualiza sozinha a cada 30 segundos.</p>
          </div>
          <button onClick={exportar} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10">
            Exportar planilha
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero valor={vao.length + convidados} rotulo="Pessoas no total" destaque />
          <Numero valor={vao.length} rotulo="Insiders confirmados" />
          <Numero valor={convidados} rotulo="Convidados" />
          <Numero valor={dados.semResposta.length} rotulo="Sem resposta" />
        </div>

        <h2 className="mt-10 text-lg font-bold">Vão ({vao.length})</h2>
        <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141414]">
          {vao.length === 0 && <li className="p-4 text-sm text-white/50">Ninguém confirmou ainda.</li>}
          {vao.map((c, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="font-semibold">{c.nome}</p>
                <p className="text-[13px] text-white/60">{c.convidado ? `+ ${c.convidado}` : 'Sem convidado'}</p>
              </div>
              <span className="text-[12px] text-white/40">{quando(c.atualizado_em)}</span>
            </li>
          ))}
        </ul>

        {naoVao.length > 0 && (
          <>
            <h2 className="mt-10 text-lg font-bold">Não vão ({naoVao.length})</h2>
            <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141414]">
              {naoVao.map((c, i) => (
                <li key={i} className="p-4 text-white/70">{c.nome}</li>
              ))}
            </ul>
          </>
        )}

        <h2 className="mt-10 text-lg font-bold">Ainda não responderam ({dados.semResposta.length})</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {dados.semResposta.map((n, i) => (
            <li key={i} className="rounded-xl border border-white/10 bg-[#141414] px-4 py-3 text-sm text-white/70">{n}</li>
          ))}
        </ul>
      </div>
    </main>
  )
}

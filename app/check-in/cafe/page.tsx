'use client'

import { useEffect, useState } from 'react'
import { Coffee, Gift, Users } from 'lucide-react'
import { BarraNav, Grupo, IconeQuadrado, Linha } from '../_components/ios'
import { ITEM_OUTROS, extrasDoEvento } from '@/lib/check-in/extras'

/**
 * Painel do Café da Comunidade: quantas pessoas vão levar cada item e quantos
 * brinquedos vêm. Só números (os mesmos de /api/checkin/cafe), atualiza sozinho.
 */
const EVENTO = '559d0204-7437-42e1-b94e-09c48a222987'

type Dados = { itens: Record<string, number>; total: number; brinquedos: number }

export default function PainelCafe() {
  const extras = extrasDoEvento(EVENTO)
  const [dados, setDados] = useState<Dados | null>(null)
  const [hora, setHora] = useState('')

  useEffect(() => {
    let vivo = true
    const buscar = () =>
      fetch(`/api/checkin/cafe?evento=${EVENTO}`, { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          if (!vivo || !d?.itens) return
          setDados(d)
          setHora(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
        })
        .catch(() => {})
    buscar()
    const id = setInterval(buscar, 20_000)
    return () => {
      vivo = false
      clearInterval(id)
    }
  }, [])

  const itens = [...(extras?.cafe?.itens ?? []), { id: ITEM_OUTROS, rotulo: 'Outros' }]
  const max = Math.max(1, ...itens.map(i => dados?.itens[i.id] ?? 0))

  return (
    <main className="flex min-h-[100dvh] flex-col">
      <BarraNav voltar={{ rotulo: 'Check-in', href: '/check-in' }} titulo="Café da Comunidade" />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-10 pt-6 sm:px-6">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">Café da Comunidade</h1>
        <p className="mt-1 text-[15px] text-[var(--ck-sec)]">
          SOMMA DAY 05/12 · {hora ? `atualizado às ${hora}, atualiza sozinho` : 'carregando…'}
        </p>

        <Grupo className="mt-5">
          <Linha icone={<IconeQuadrado cor="#FF2C03"><Users /></IconeQuadrado>} direita={<b className="text-[22px] tabular-nums">{dados?.total ?? '–'}</b>}>
            Pessoas que escolheram o que levar
          </Linha>
          <Linha icone={<IconeQuadrado cor="#FF375F"><Gift /></IconeQuadrado>} direita={<b className="text-[22px] tabular-nums">{dados?.brinquedos ?? '–'}</b>}>
            Vão levar brinquedo
          </Linha>
        </Grupo>

        <Grupo className="mt-6" titulo="Por item" rodape="Itens com zero são os que estão faltando na mesa.">
          {itens.map(i => {
            const n = dados?.itens[i.id] ?? 0
            return (
              <Linha
                key={i.id}
                icone={<IconeQuadrado cor={n === 0 ? '#3A3A3C' : '#AC8E68'}><Coffee /></IconeQuadrado>}
                direita={<b className={`text-[18px] tabular-nums ${n === 0 ? 'text-[#FF453A]' : ''}`}>{dados ? n : '–'}</b>}
              >
                <span className="block text-[16px]">{i.rotulo}</span>
                <span className="mt-1 block h-[6px] overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-[var(--ck-tint)]" style={{ width: `${(n / max) * 100}%` }} />
                </span>
              </Linha>
            )
          })}
        </Grupo>
      </div>
    </main>
  )
}

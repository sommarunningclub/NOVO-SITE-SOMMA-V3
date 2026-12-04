'use client'

import { ArrowUpRight, Mail } from 'lucide-react'
import type { ExtrasEvento } from '@/lib/check-in/extras'

type Apadrinhar = NonNullable<NonNullable<ExtrasEvento['solidario']>['apadrinhar']>

/**
 * Área de apadrinhamento: explica a campanha de cartinhas da instituição e
 * leva para o site dela, onde a pessoa escolhe a criança.
 */
export function CartaoApadrinhar({ apadrinhar, className = '' }: { apadrinhar: Apadrinhar; className?: string }) {
  return (
    <section
      className={`relative overflow-hidden rounded-[18px] bg-[#B3261E] p-5 text-white ${className}`}
      aria-labelledby="ck-apadrinhar"
    >
      {/* Borda de envelope, como nas cartinhas */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[6px]"
        style={{
          background:
            'repeating-linear-gradient(135deg, #fff 0 10px, #B3261E 10px 20px, #141414 20px 30px, #B3261E 30px 40px)',
        }}
      />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-[12px] font-semibold">
        <Mail className="h-3.5 w-3.5" /> Cartinhas de Natal
      </span>
      <h3 id="ck-apadrinhar" className="mt-2.5 text-[22px] font-bold leading-tight tracking-[-0.03em]">
        {apadrinhar.titulo}
      </h3>
      <p className="mt-1.5 text-[15px] leading-snug text-white/90">{apadrinhar.texto}</p>
      <p className="mt-3 rounded-[12px] bg-black/20 px-3 py-2.5 text-[14px] leading-snug text-white">
        <b>A cartinha é um extra.</b> A doação de brinquedos no sábado continua valendo: pode levar o seu brinquedo
        normalmente, mesmo sem apadrinhar.
      </p>
      <a
        href={apadrinhar.url}
        target="_blank"
        rel="noopener noreferrer"
        className="ck-toque mt-4 flex h-[48px] w-full items-center justify-center gap-1.5 rounded-[14px] bg-white text-[16px] font-semibold text-[#B3261E]"
      >
        {apadrinhar.botao} <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2.4} />
      </a>
      <p className="mt-2 text-center text-[12px] text-white/70">Abre o site da Amor Aquém</p>
    </section>
  )
}

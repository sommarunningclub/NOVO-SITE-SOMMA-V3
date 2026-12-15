'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Calendar, Check, ChevronRight, Clock, Coffee, Dumbbell, Gift, Heart, Loader2, Lock, MapPin, Sparkles, Ticket, Users } from 'lucide-react'
import { Agenda } from './Agenda'
import { CartaoApadrinhar } from './Apadrinhar'
import { BarraNav, Grupo, IconeQuadrado, Linha, LinhaAceite, Segmentado } from './ios'
import { hojeEmBrasilia } from '../agenda-novembro'
import {
  type Evento,
  formatarHorario,
  encontrarEventoPorSlug,
  lpSegura,
  mapearEvento,
} from '@/lib/check-in/eventos'
import { caminhoCheckIn } from '@/lib/check-in/slug'
import { TERMO_IMAGEM_URL } from '@/lib/aceites/termos'
import { ITEM_OUTROS, extrasDoEvento, limparItemOutro, linkInstagram, rotuloItemCafe } from '@/lib/check-in/extras'

type FormData = {
  peloton: '' | '4km' | '6km' | '8km'
  nome: string
  telefone: string
  sexo: '' | 'masculino' | 'feminino'
  email: string
  cpf: string
  aceiteImagem: boolean
  cafeItem: string
  cafeOutro: string
  levaBrinquedo: boolean
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  const digito = (n: number) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(cpf[i]) * (n + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10])
}

const validar = {
  nome: (v: string) => v.trim().split(/\s+/).length >= 2,
  telefone: (v: string) => v.length >= 10 && v.length <= 11,
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  cpf: cpfValido,
}

const AVISOS: Record<keyof typeof validar, string> = {
  nome: 'Escreva nome e sobrenome.',
  telefone: 'Confira o telefone com DDD.',
  email: 'Confira o e-mail.',
  cpf: 'Confira o CPF: os números não batem.',
}

const pelotons = [
  { id: '4km' as const, label: 'Ritmo Iniciante', description: "Alterna corrida e caminhada · 1' correndo, 2' caminhando", cor: '#30D158' },
  { id: '6km' as const, label: 'Ritmo Moderado', description: 'Ritmo constante · Pace aproximado de 6\'30"', cor: '#FFD60A' },
  { id: '8km' as const, label: 'Ritmo Avançado', description: 'Para corredores experientes · Pace aproximado de 5\'30"', cor: '#FF453A' },
]

export function CheckInApp({ slug, eventoInicial }: { slug?: string; eventoInicial?: Evento | null }) {
  const router = useRouter()
  const [eventos, setEventos] = useState<Evento[]>(eventoInicial ? [eventoInicial] : [])
  const [loadingEventos, setLoadingEventos] = useState(!eventoInicial)
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(eventoInicial ?? null)
  const extras = extrasDoEvento(eventoSelecionado?.id, eventoSelecionado?.titulo)
  // Passos: evento, pelotão (só corrida), café (só evento com café compartilhado), dados.
  const passoPelotao = eventoSelecionado?.tipo === 'personalizado' ? 0 : 2
  const passoCafe = extras?.cafe ? (passoPelotao ? 3 : 2) : 0
  const totalSteps = 1 + (passoPelotao ? 1 : 0) + (passoCafe ? 1 : 0) + 1
  const passoDados = totalSteps
  const [step, setStep] = useState(1)
  const [direcao, setDirecao] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [tocados, setTocados] = useState<Partial<Record<keyof typeof validar, boolean>>>({})
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    peloton: '',
    nome: '',
    telefone: '',
    sexo: '',
    email: '',
    cpf: '',
    aceiteImagem: false,
    cafeItem: '',
    cafeOutro: '',
    levaBrinquedo: false,
  })
  const [contagemCafe, setContagemCafe] = useState<Record<string, number> | null>(null)
  const hoje = useMemo(() => hojeEmBrasilia(), [])

  useEffect(() => {
    async function fetchEventos() {
      try {
        const res = await fetch('/api/eventos')
        const data = await res.json()

        const lista: Evento[] = []

        const proximos = data.proximos_eventos || (data.proximo_evento ? [data.proximo_evento] : [])
        for (const e of proximos) lista.push(mapearEvento(e))

        if (data.historico) {
          for (const e of data.historico) lista.push(mapearEvento(e, { historico: true }))
        }

        setEventos(lista)

        if (slug) {
          const encontrado = encontrarEventoPorSlug(lista, slug) || eventoInicial || null
          setEventoSelecionado(encontrado)
          const lp = encontrado ? lpSegura(encontrado.lpUrl) : null
          if (lp) window.location.replace(lp)
        }
      } catch (err) {
        console.error('[site] Erro ao buscar eventos:', err)
      } finally {
        setLoadingEventos(false)
      }
    }

    fetchEventos()
  }, [slug, eventoInicial])

  // Totais do café: atualiza sempre que a pessoa chega no passo do café.
  const eventoComCafe = extras?.cafe ? eventoSelecionado?.id : undefined
  useEffect(() => {
    if (!eventoComCafe || step !== passoCafe) return
    let vivo = true
    fetch(`/api/checkin/cafe?evento=${encodeURIComponent(eventoComCafe)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (vivo && d?.itens) setContagemCafe(d.itens)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [eventoComCafe, step, passoCafe])

  const irPara = (n: number) => {
    setDirecao(n > step ? 1 : -1)
    setStep(n)
    window.scrollTo(0, 0)
  }

  const formatPhone = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 11)
    if (cleaned.length <= 2) return cleaned
    if (cleaned.length <= 7) return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`
  }

  const formatCPF = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 11)
    if (cleaned.length <= 3) return cleaned
    if (cleaned.length <= 6) return `${cleaned.slice(0, 3)}.${cleaned.slice(3)}`
    if (cleaned.length <= 9) return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6)}`
    return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9)}`
  }

  const dadosOk =
    validar.nome(formData.nome) &&
    validar.telefone(formData.telefone) &&
    validar.email(formData.email) &&
    validar.cpf(formData.cpf) &&
    !!formData.sexo &&
    formData.aceiteImagem

  const cafeOk =
    !extras?.cafe ||
    (formData.cafeItem === ITEM_OUTROS
      ? limparItemOutro(formData.cafeOutro).length >= 2
      : extras.cafe.itens.some(i => i.id === formData.cafeItem))

  const canAdvance = () => {
    if (step === 1) return true
    if (step === passoDados) return dadosOk && cafeOk
    if (step === passoCafe) return cafeOk
    if (step === passoPelotao) return !!formData.peloton
    return false
  }

  const handleNext = () => {
    if (canAdvance() && step < totalSteps) irPara(step + 1)
  }

  const handlePrev = () => {
    if (step > 1) irPara(step - 1)
    else router.push('/check-in')
  }

  const handleSubmit = async () => {
    if (!cafeOk) {
      irPara(passoCafe)
      return
    }
    if (!dadosOk || isLoading) {
      setTocados({ nome: true, telefone: true, email: true, cpf: true })
      setTentouEnviar(true)
      return
    }
    try {
      setIsLoading(true)
      setError('')

      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome_completo: formData.nome.trim(),
          email: formData.email.trim(),
          telefone: formData.telefone,
          cpf: formData.cpf,
          sexo: formData.sexo,
          pelotao: eventoSelecionado?.tipo === 'personalizado' ? null : formData.peloton,
          data_do_evento: eventoSelecionado?.dataEvento || '',
          nome_do_evento: eventoSelecionado?.titulo || '',
          evento_id: eventoSelecionado?.id || null,
          aceite_imagem: formData.aceiteImagem,
          ...(extras?.cafe
            ? {
                cafe_item: formData.cafeItem,
                cafe_outro: formData.cafeItem === ITEM_OUTROS ? limparItemOutro(formData.cafeOutro) : null,
                leva_brinquedo: formData.levaBrinquedo,
              }
            : {}),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        if (response.status === 409) {
          setError(errorData.error || 'Você já está inscrito neste evento.')
          return
        }
        if (response.status === 410) {
          setError(errorData.error || 'As vagas acabaram.')
          setEventoSelecionado(prev => (prev ? { ...prev, vagasRestantes: 0, esgotado: true } : prev))
          return
        }
        throw new Error(errorData.error || 'Erro ao salvar check-in')
      }

      const pelotao = pelotons.find(p => p.id === formData.peloton)
      const params = new URLSearchParams({
        data: eventoSelecionado?.dataFormatada || '',
        evento: eventoSelecionado?.titulo || '',
        horario: eventoSelecionado?.horarioInicio || '07:00',
        local: eventoSelecionado?.local || '',
        local_url: eventoSelecionado?.localUrl || '',
        descricao: eventoSelecionado?.descricao || '',
      })
      if (eventoSelecionado?.tipo !== 'personalizado' && pelotao) {
        params.set('pelotao', pelotao.id)
        params.set('pelotao_label', pelotao.label)
      }
      if (extras?.cafe) {
        params.set('cafe_nome', extras.cafe.nome)
        params.set('cafe', rotuloItemCafe(extras, formData.cafeItem, limparItemOutro(formData.cafeOutro)))
      }
      if (extras?.solidario) {
        params.set('solidario', extras.solidario.instituicao)
        if (extras.solidario.instagram) params.set('solidario_ig', extras.solidario.instagram)
        if (eventoSelecionado?.id) params.set('evento_id', eventoSelecionado.id)
        if (formData.levaBrinquedo) params.set('brinquedo', '1')
      }
      router.push(`/check-in/sucesso?${params.toString()}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar formulário')
      console.error('[v0] Erro no check-in:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const eventosProximos = eventos.filter(e => !e.encerrado)
  const eventosPassados = eventos.filter(e => e.encerrado)
  const datasReais = useMemo(
    () => new Set(eventos.filter(e => !e.encerrado).map(e => e.dataEvento)),
    [eventos],
  )

  if (!eventoSelecionado) {
    if (slug) {
      return <EstadoSlug carregando={loadingEventos} />
    }
    return (
      <Lista
        carregando={loadingEventos}
        proximos={eventosProximos}
        passados={eventosPassados}
        hoje={hoje}
        datasReais={datasReais}
      />
    )
  }

  const checkinTravado = eventoSelecionado.bloqueado || eventoSelecionado.encerrado || eventoSelecionado.esgotado

  const ev = eventoSelecionado
  const pelotaoEscolhido = pelotons.find(p => p.id === formData.peloton)
  const aviso = (campo: keyof typeof validar) =>
    tocados[campo] && !validar[campo](formData[campo]) ? AVISOS[campo] : null
  const avisos = (['nome', 'telefone', 'email', 'cpf'] as const).map(aviso).filter(Boolean)

  return (
    <main className="flex min-h-[100dvh] flex-col">
      <BarraNav
        voltar={
          step === 1
            ? { rotulo: 'Eventos', href: '/check-in' }
            : { rotulo: 'Voltar', onClick: handlePrev }
        }
        titulo="Check-in"
        direita={<span aria-live="polite">{step} de {totalSteps}</span>}
        linha={false}
      />
      {/* Progresso, colado na barra */}
      <div className="sticky top-[calc(44px+var(--ck-topo))] z-30 h-[3px] bg-white/10" aria-hidden>
        <motion.div
          className="h-full bg-[var(--ck-tint)]"
          initial={false}
          animate={{ width: `${(step / totalSteps) * 100}%` }}
          transition={{ type: 'spring', damping: 30, stiffness: 260 }}
        />
      </div>

      <div className="mx-auto w-full max-w-2xl flex-1 overflow-x-hidden px-4 pt-5 sm:px-6 sm:pt-8">
        <AnimatePresence mode="wait" initial={false} custom={direcao}>
          <motion.div
            key={step}
            custom={direcao}
            initial={{ opacity: 0, x: direcao * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direcao * -28 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {/* PASSO 1: evento */}
            {step === 1 && (
              <>
                <TituloPasso passo={1} total={totalSteps} titulo="Confirme o evento" apoio="Confira os detalhes antes de continuar." />

                <div className="overflow-hidden rounded-[18px] bg-gradient-to-br from-[#FF2C03] via-[#FF4A12] to-[#FF8A1F] p-5 sm:p-7">
                  {extras?.chamada ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-[12px] font-semibold text-white">
                      <IconeSelo icone={extras.chamada.icone} /> {extras.chamada.selo}
                    </span>
                  ) : (
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">Somma Running Club</p>
                  )}
                  <h2 className="mt-1.5 text-[24px] font-bold leading-[1.1] tracking-[-0.03em] text-white sm:text-[30px]">{ev.titulo}</h2>
                  <p className="mt-2 text-[15px] leading-snug text-white/85">
                    {extras?.chamada
                      ? extras.chamada.texto
                      : 'Corra. Celebre. Repita. Uma manhã de movimento, energia e comunidade, com café no final pra recarregar as baterias.'}
                  </p>
                </div>

                <Grupo className="mt-5" rodape={ev.descricao}>
                  <Linha icone={<IconeQuadrado cor="#FF2C03"><Calendar /></IconeQuadrado>}>
                    <span className="block text-[13px] text-[var(--ck-sec)]">Data</span>
                    <span className="block text-[16px]">{ev.dataFormatada}</span>
                  </Linha>
                  {ev.horarioInicio ? (
                    <Linha icone={<IconeQuadrado cor="#FF9F0A"><Clock /></IconeQuadrado>}>
                      <span className="block text-[13px] text-[var(--ck-sec)]">Horário</span>
                      <span className="block text-[16px]">{formatarHorario(ev.horarioInicio)}</span>
                    </Linha>
                  ) : null}
                  {ev.localUrl ? (
                    <a href={ev.localUrl} target="_blank" rel="noopener noreferrer" className="block active:bg-white/10">
                      <Linha
                        icone={<IconeQuadrado cor="#30D158"><MapPin /></IconeQuadrado>}
                        direita={<ArrowUpRight className="h-[18px] w-[18px] text-[var(--ck-ter)]" />}
                      >
                        <span className="block text-[13px] text-[var(--ck-sec)]">Local · abrir no mapa</span>
                        <span className="block text-[16px]">{ev.local}</span>
                      </Linha>
                    </a>
                  ) : (
                    <Linha icone={<IconeQuadrado cor="#30D158"><MapPin /></IconeQuadrado>}>
                      <span className="block text-[13px] text-[var(--ck-sec)]">Local</span>
                      <span className="block text-[16px]">{ev.local}</span>
                    </Linha>
                  )}
                  {ev.capacidade ? (
                    <Linha icone={<IconeQuadrado cor="#BF5AF2"><Ticket /></IconeQuadrado>}>
                      <span className="block text-[13px] text-[var(--ck-sec)]">Vagas</span>
                      <span className={`block text-[16px] ${ev.esgotado ? 'text-[#FF6961]' : ''}`}>{textoVagas(ev)}</span>
                    </Linha>
                  ) : null}
                </Grupo>

                {extras?.solidario ? (
                  <Grupo className="mt-6" titulo="Corre solidário">
                    <Linha icone={<IconeBrinquedo src={extras.solidario.icone} />}>
                      <span className="block text-[16px] font-medium">{extras.solidario.titulo}</span>
                      <span className="mt-0.5 block text-[14px] leading-snug text-[var(--ck-sec)]">{extras.solidario.texto}</span>
                    </Linha>
                    <LinhaInstituicao solidario={extras.solidario} />
                  </Grupo>
                ) : null}

                {extras?.solidario?.apadrinhar ? (
                  <CartaoApadrinhar className="mt-6" apadrinhar={extras.solidario.apadrinhar} />
                ) : null}

                {extras?.destaques?.length ? (
                  <Grupo className="mt-6" titulo="Vai ter">
                    {extras.destaques.map(d => (
                      <Linha
                        key={d.rotulo}
                        icone={
                          d.logo ? (
                            <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] bg-[#2C2C2E] p-[3px]" aria-hidden>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={d.logo} alt="" className="h-[24px] w-[24px] object-contain" />
                            </span>
                          ) : (
                            <IconeQuadrado cor={d.rotulo.startsWith('Café') ? '#AC8E68' : '#BF5AF2'}>
                              {d.rotulo.startsWith('Café') ? <Coffee /> : <Sparkles />}
                            </IconeQuadrado>
                          )
                        }
                      >
                        <span className="block text-[16px]">{d.rotulo}</span>
                        {d.detalhe ? <span className="block text-[13px] text-[var(--ck-sec)]">{d.detalhe}</span> : null}
                      </Linha>
                    ))}
                    {extras.marcas?.length ? (
                      <div
                        className="grid items-center justify-items-center gap-3 border-t border-[var(--ck-sep)] px-4 py-4"
                        style={{ gridTemplateColumns: `repeat(${extras.marcas.length}, minmax(0, 1fr))` }}
                        aria-label="Marcas do evento"
                      >
                        {extras.marcas.map(m => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={m.nome}
                            src={m.logo}
                            alt={m.nome}
                            className={m.alta ? 'h-11 w-auto max-w-full object-contain' : 'h-6 w-auto max-w-full object-contain'}
                          />
                        ))}
                      </div>
                    ) : null}
                  </Grupo>
                ) : null}
              </>
            )}

            {/* PASSO 2: pelotão */}
            {step === passoPelotao && (
              <>
                <TituloPasso passo={2} total={totalSteps} titulo="Escolha seu pelotão" apoio="A distância que mais combina com você hoje." />
                <div role="radiogroup" aria-label="Pelotão">
                  <Grupo rodape="Na dúvida, comece pelo mais leve. Dá para trocar de pelotão no próximo encontro.">
                    {pelotons.map(p => {
                      const ativo = formData.peloton === p.id
                      return (
                        <Linha
                          key={p.id}
                          onClick={() => setFormData(prev => ({ ...prev, peloton: p.id }))}
                          selecionada={ativo}
                          className="py-1"
                          icone={
                            <span
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-[15px] font-bold text-black"
                              style={{ background: p.cor }}
                              aria-hidden
                            >
                              {p.id.replace('km', '')}
                              <span className="-mt-1 block text-[9px] font-semibold leading-none">km</span>
                            </span>
                          }
                          direita={
                            <Check
                              className={`h-5 w-5 shrink-0 text-[var(--ck-tint)] transition-opacity ${ativo ? 'opacity-100' : 'opacity-0'}`}
                              strokeWidth={3}
                            />
                          }
                        >
                          <span className="block text-[17px] font-medium">{p.label}</span>
                          <span className="mt-0.5 block text-[13px] leading-snug text-[var(--ck-sec)]">{p.description}</span>
                        </Linha>
                      )
                    })}
                  </Grupo>
                </div>
              </>
            )}

            {/* PASSO do café compartilhado (e do brinquedo, no corre solidário) */}
            {step === passoCafe && extras?.cafe && (
              <PassoCafe
                passo={passoCafe}
                total={totalSteps}
                extras={extras}
                contagem={contagemCafe}
                item={formData.cafeItem}
                outro={formData.cafeOutro}
                levaBrinquedo={formData.levaBrinquedo}
                onItem={cafeItem => setFormData(prev => ({ ...prev, cafeItem }))}
                onOutro={cafeOutro => setFormData(prev => ({ ...prev, cafeOutro }))}
                onBrinquedo={levaBrinquedo => setFormData(prev => ({ ...prev, levaBrinquedo }))}
              />
            )}

            {/* Último passo: dados */}
            {step === passoDados && (
              <>
                <TituloPasso passo={passoDados} total={totalSteps} titulo="Seus dados" apoio="Para confirmar sua vaga. Leva menos de um minuto." />
                <form
                  id="ck-form"
                  noValidate
                  onSubmit={e => {
                    e.preventDefault()
                    handleSubmit()
                  }}
                >
                  <Grupo
                    rodape={
                      avisos.length > 0 ? (
                        <span className="text-[#FF453A]" role="alert">{avisos[0]}</span>
                      ) : (
                        'Usamos o CPF para identificar sua presença no evento.'
                      )
                    }
                  >
                    <Campo
                      rotulo="Nome"
                      erro={!!aviso('nome')}
                      input={{
                        value: formData.nome,
                        onChange: e => setFormData(prev => ({ ...prev, nome: e.target.value })),
                        onBlur: () => setTocados(t => ({ ...t, nome: true })),
                        placeholder: 'Nome completo',
                        autoComplete: 'name',
                        autoCapitalize: 'words',
                        enterKeyHint: 'next',
                        name: 'name',
                      }}
                    />
                    <Campo
                      rotulo="Telefone"
                      erro={!!aviso('telefone')}
                      input={{
                        type: 'tel',
                        inputMode: 'tel',
                        value: formatPhone(formData.telefone),
                        onChange: e => setFormData(prev => ({ ...prev, telefone: e.target.value.replace(/\D/g, '').slice(0, 11) })),
                        onBlur: () => setTocados(t => ({ ...t, telefone: true })),
                        placeholder: '(61) 99999-9999',
                        autoComplete: 'tel-national',
                        enterKeyHint: 'next',
                        name: 'tel',
                      }}
                    />
                    <Campo
                      rotulo="E-mail"
                      erro={!!aviso('email')}
                      input={{
                        type: 'email',
                        inputMode: 'email',
                        value: formData.email,
                        onChange: e => setFormData(prev => ({ ...prev, email: e.target.value })),
                        onBlur: () => setTocados(t => ({ ...t, email: true })),
                        placeholder: 'voce@email.com',
                        autoComplete: 'email',
                        autoCapitalize: 'none',
                        autoCorrect: 'off',
                        spellCheck: false,
                        enterKeyHint: 'next',
                        name: 'email',
                      }}
                    />
                    <Campo
                      rotulo="CPF"
                      erro={!!aviso('cpf')}
                      input={{
                        inputMode: 'numeric',
                        value: formatCPF(formData.cpf),
                        onChange: e => setFormData(prev => ({ ...prev, cpf: e.target.value.replace(/\D/g, '').slice(0, 11) })),
                        onBlur: () => setTocados(t => ({ ...t, cpf: true })),
                        placeholder: '000.000.000-00',
                        autoComplete: 'off',
                        enterKeyHint: 'done',
                        name: 'cpf',
                        className: 'tabular-nums',
                      }}
                    />
                  </Grupo>

                  <Grupo
                    className="mt-6"
                    titulo="Sexo"
                    rodape={
                      tentouEnviar && !formData.sexo ? (
                        <span className="text-[#FF453A]" role="alert">Escolha uma opção.</span>
                      ) : undefined
                    }
                  >
                    <div className="p-2">
                      <Segmentado
                        rotulo="Sexo"
                        valor={formData.sexo}
                        onChange={s => setFormData(prev => ({ ...prev, sexo: s }))}
                        opcoes={[
                          { valor: 'masculino', rotulo: 'Masculino' },
                          { valor: 'feminino', rotulo: 'Feminino' },
                        ]}
                      />
                    </div>
                  </Grupo>

                  {(ev.tipo !== 'personalizado' && pelotaoEscolhido) || (extras?.cafe && cafeOk) ? (
                    <Grupo className="mt-6" titulo="Resumo">
                      {ev.tipo !== 'personalizado' && pelotaoEscolhido ? (
                      <Linha
                        icone={<IconeQuadrado cor={pelotaoEscolhido.cor}><Users className="text-black" /></IconeQuadrado>}
                        direita={
                          <button
                            type="button"
                            onClick={() => irPara(2)}
                            className="ck-toque shrink-0 text-[15px] text-[var(--ck-tint)]"
                          >
                            Alterar
                          </button>
                        }
                      >
                        <span className="block text-[16px]">
                          {pelotaoEscolhido.id.replace('km', ' km')} · {pelotaoEscolhido.label}
                        </span>
                        <span className="block truncate text-[13px] text-[var(--ck-sec)]">{ev.dataFormatada}</span>
                      </Linha>
                      ) : null}
                      {extras?.cafe && cafeOk ? (
                        <Linha
                          icone={<IconeQuadrado cor="#AC8E68"><Coffee /></IconeQuadrado>}
                          direita={
                            <button
                              type="button"
                              onClick={() => irPara(passoCafe)}
                              className="ck-toque shrink-0 text-[15px] text-[var(--ck-tint)]"
                            >
                              Alterar
                            </button>
                          }
                        >
                          <span className="block truncate text-[16px]">
                            {rotuloItemCafe(extras, formData.cafeItem, limparItemOutro(formData.cafeOutro))}
                          </span>
                          <span className="block truncate text-[13px] text-[var(--ck-sec)]">
                            {extras.cafe.nome}
                            {formData.levaBrinquedo ? ' · + um brinquedo' : ''}
                          </span>
                        </Linha>
                      ) : null}
                    </Grupo>
                  ) : null}

                  <Grupo
                    className="mt-6"
                    rodape={
                      tentouEnviar && !formData.aceiteImagem ? (
                        <span className="text-[#FF453A]" role="alert">Aceite o termo para confirmar o check-in.</span>
                      ) : undefined
                    }
                  >
                    <LinhaAceite
                      marcado={formData.aceiteImagem}
                      onChange={aceiteImagem => setFormData(prev => ({ ...prev, aceiteImagem }))}
                      erro={tentouEnviar && !formData.aceiteImagem}
                    >
                      Li e aceito o{' '}
                      <a
                        href={TERMO_IMAGEM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ck-tint)] underline underline-offset-2"
                      >
                        Termo de Uso de Imagem
                      </a>
                      .
                    </LinhaAceite>
                  </Grupo>

                  {error ? (
                    <div role="alert" className="mt-6 rounded-[12px] bg-[#FF453A]/15 px-4 py-3 text-[15px] leading-snug text-[#FF6961]">
                      {error}
                    </div>
                  ) : null}
                  {/* Enter no teclado envia */}
                  <button type="submit" hidden aria-hidden tabIndex={-1} />
                </form>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="ck-espaco-rodape" />
      </div>

      <div className="ck-rodape">
        <div className="mx-auto max-w-2xl">
          {checkinTravado ? (
            <button
              type="button"
              disabled
              className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-white/10 text-[17px] font-semibold text-white/40"
            >
              <Lock className="h-4 w-4" />
              {eventoSelecionado.encerrado
                ? 'Check-in encerrado'
                : eventoSelecionado.esgotado
                  ? 'Vagas esgotadas'
                  : 'Check-in em breve'}
            </button>
          ) : step === passoDados ? (
            <button
              type="submit"
              form="ck-form"
              disabled={isLoading}
              aria-disabled={!dadosOk}
              className={`ck-toque flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] text-[17px] font-semibold transition-colors ${
                dadosOk ? 'bg-[var(--ck-tint)] text-white' : 'bg-white/10 text-white/40'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> Enviando
                </>
              ) : (
                <>
                  Confirmar check-in <Check className="h-5 w-5" strokeWidth={2.6} />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canAdvance()}
              className="ck-toque flex h-[50px] w-full items-center justify-center gap-1 rounded-[14px] bg-[var(--ck-tint)] text-[17px] font-semibold text-white transition-colors disabled:bg-white/10 disabled:text-white/40"
            >
              {step === 1 ? 'Confirmar e continuar' : 'Continuar'} <ChevronRight className="h-5 w-5" strokeWidth={2.6} />
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

function TituloPasso({ passo, total, titulo, apoio }: { passo: number; total: number; titulo: string; apoio: string }) {
  return (
    <div className="mb-5 px-1 sm:mb-6">
      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--ck-tint)]">
        Passo {passo} de {total}
      </p>
      <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[34px]">{titulo}</h1>
      <p className="mt-1 text-[15px] text-[var(--ck-sec)]">{apoio}</p>
    </div>
  )
}

/** "Restam 12 de 20 vagas", "Última vaga!", "Esgotadas (20 vagas)". */
function textoVagas(ev: Evento): string {
  if (!ev.capacidade) return ''
  if (ev.esgotado) return `Esgotadas (${ev.capacidade} vagas)`
  if (ev.vagasRestantes === null) return `${ev.capacidade} vagas`
  if (ev.vagasRestantes === 1) return `Última vaga! (de ${ev.capacidade})`
  return `Restam ${ev.vagasRestantes} de ${ev.capacidade} vagas`
}

function IconeSelo({ icone }: { icone?: 'coracao' | 'treino' }) {
  return icone === 'treino' ? <Dumbbell className="h-3 w-3" /> : <Heart className="h-3 w-3 fill-current" />
}

function textoContagemCafe(n: number | undefined): string {
  if (n === undefined) return ''
  if (n === 0) return 'Ninguém escolheu ainda'
  return n === 1 ? '1 pessoa vai levar' : `${n} pessoas vão levar`
}

function PassoCafe({
  passo,
  total,
  extras,
  contagem,
  item,
  outro,
  levaBrinquedo,
  onItem,
  onOutro,
  onBrinquedo,
}: {
  passo: number
  total: number
  extras: NonNullable<ReturnType<typeof extrasDoEvento>>
  contagem: Record<string, number> | null
  item: string
  outro: string
  levaBrinquedo: boolean
  onItem: (v: string) => void
  onOutro: (v: string) => void
  onBrinquedo: (v: boolean) => void
}) {
  const cafe = extras.cafe!
  const outroRef = useRef<HTMLInputElement>(null)
  const marca = (ativo: boolean) => (
    <Check
      className={`h-5 w-5 shrink-0 text-[var(--ck-tint)] transition-opacity ${ativo ? 'opacity-100' : 'opacity-0'}`}
      strokeWidth={3}
    />
  )

  return (
    <>
      <TituloPasso passo={passo} total={total} titulo="O que você vai levar?" apoio={cafe.texto} />
      <div role="radiogroup" aria-label={`Item para o ${cafe.nome}`}>
        <Grupo titulo={cafe.nome} rodape="Os números mostram o que a galera já escolheu. Prefira o que está faltando.">
          {cafe.itens.map(i => {
            const ativo = item === i.id
            return (
              <Linha
                key={i.id}
                onClick={() => onItem(i.id)}
                selecionada={ativo}
                icone={<IconeQuadrado cor={ativo ? '#FF2C03' : '#3A3A3C'}><Coffee /></IconeQuadrado>}
                direita={marca(ativo)}
              >
                <span className="block text-[16px]">
                  {i.rotulo}
                  {i.exemplo ? <span className="text-[var(--ck-sec)]"> · {i.exemplo}</span> : null}
                </span>
                {contagem ? (
                  <span className="block text-[13px] tabular-nums text-[var(--ck-sec)]">{textoContagemCafe(contagem[i.id])}</span>
                ) : null}
              </Linha>
            )
          })}
          <Linha
            onClick={() => {
              onItem(ITEM_OUTROS)
              setTimeout(() => outroRef.current?.focus(), 50)
            }}
            selecionada={item === ITEM_OUTROS}
            icone={<IconeQuadrado cor={item === ITEM_OUTROS ? '#FF2C03' : '#3A3A3C'}><Sparkles /></IconeQuadrado>}
            direita={marca(item === ITEM_OUTROS)}
          >
            <span className="block text-[16px]">Outros</span>
            <span className="block text-[13px] text-[var(--ck-sec)]">Escreva o que você vai levar</span>
          </Linha>
          {item === ITEM_OUTROS ? (
            <Linha rotulo>
              <input
                ref={outroRef}
                value={outro}
                onChange={e => onOutro(e.target.value.slice(0, 80))}
                placeholder="Ex.: tapioca, cuscuz, castanhas"
                aria-label="O que você vai levar"
                maxLength={80}
                enterKeyHint="done"
                className="h-7 w-full bg-transparent text-[16px] text-white outline-none"
              />
            </Linha>
          ) : null}
        </Grupo>
      </div>

      {extras.solidario ? (
        <Grupo className="mt-6" titulo="Corre solidário" rodape={extras.solidario.texto}>
          <LinhaAceite marcado={levaBrinquedo} onChange={onBrinquedo}>
            <span className="inline-flex items-center gap-2.5">
              {extras.solidario.icone ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={extras.solidario.icone} alt="" className="h-6 w-6 shrink-0" />
              ) : null}
              {extras.solidario.pergunta} para a {extras.solidario.instituicao}
            </span>
          </LinhaAceite>
          <LinhaInstituicao solidario={extras.solidario} />
        </Grupo>
      ) : null}
    </>
  )
}

function IconeBrinquedo({ src }: { src?: string }) {
  if (!src) return <IconeQuadrado cor="#FF375F"><Gift /></IconeQuadrado>
  return (
    <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] bg-white p-[4px]" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full" />
    </span>
  )
}

/** Logo da instituição + link do Instagram, para quem quiser conhecer. */
function LinhaInstituicao({ solidario }: { solidario: NonNullable<NonNullable<ReturnType<typeof extrasDoEvento>>['solidario']> }) {
  const ig = linkInstagram(solidario.instagram)
  const miolo = (
    <Linha
      icone={
        solidario.logo ? (
          <span className="grid h-[44px] w-[44px] shrink-0 place-items-center overflow-hidden rounded-full bg-white p-[3px]" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={solidario.logo} alt="" className="h-[38px] w-[38px] object-contain" />
          </span>
        ) : undefined
      }
      direita={ig ? <ArrowUpRight className="h-[18px] w-[18px] shrink-0 text-[var(--ck-ter)]" /> : undefined}
    >
      <span className="block text-[16px]">{solidario.instituicao}</span>
      {ig ? <span className="block text-[13px] text-[var(--ck-tint)]">Conheça no Instagram · @{solidario.instagram}</span> : null}
    </Linha>
  )
  return ig ? (
    <a href={ig} target="_blank" rel="noopener noreferrer" className="block active:bg-white/10">
      {miolo}
    </a>
  ) : (
    miolo
  )
}

function Campo({
  rotulo,
  erro,
  input,
}: {
  rotulo: string
  erro: boolean
  input: React.InputHTMLAttributes<HTMLInputElement>
}) {
  return (
    <Linha rotulo>
      <span className="flex items-center gap-3">
        <span className={`w-[76px] shrink-0 text-[17px] ${erro ? 'text-[#FF453A]' : ''}`}>{rotulo}</span>
        <input
          {...input}
          aria-invalid={erro || undefined}
          className={`h-7 min-w-0 flex-1 bg-transparent text-white outline-none ${input.className ?? ''}`}
        />
      </span>
    </Linha>
  )
}

/* ------------------------------ lista ------------------------------ */

function Lista({
  carregando,
  proximos,
  passados,
  hoje,
  datasReais,
}: {
  carregando: boolean
  proximos: Evento[]
  passados: Evento[]
  hoje: string
  datasReais: Set<string>
}) {
  // Título grande que, ao sair da tela, passa para a barra (como no iOS).
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const [compacto, setCompacto] = useState(false)
  useEffect(() => {
    const el = tituloRef.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => setCompacto(!e.isIntersecting), {
      rootMargin: '-56px 0px 0px 0px',
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const [verHistorico, setVerHistorico] = useState(false)
  const historicoVisivel = verHistorico ? passados : passados.slice(0, 3)

  return (
    <main className="flex min-h-[100dvh] flex-col">
      <BarraNav voltar={{ rotulo: 'Site', href: '/' }} titulo="Check-in" tituloVisivel={compacto} linha={compacto} />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-[calc(40px+var(--ck-base))] sm:px-6">
        <div className="pb-2 pt-1 sm:pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Logo_Nova_Somma_Branca_Laranja.svg" alt="SOMMA Club" className="mb-3 h-6 w-auto sm:h-7" />
          <h1 ref={tituloRef} className="text-[34px] font-bold leading-[1.1] tracking-[-0.035em] sm:text-[44px]">
            Check-in
          </h1>
          <p className="mt-1 text-[15px] text-[var(--ck-sec)] sm:text-[17px]">
            Confirme sua presença nos encontros do SOMMA.
          </p>
        </div>

        {/* Abertos agora */}
        <section aria-labelledby="ck-abertos" className="mt-5">
          <h2 id="ck-abertos" className="mb-3 px-1 text-[22px] font-bold tracking-[-0.03em] sm:text-[26px]">
            {proximos.length > 1 ? 'Próximos encontros' : 'Próximo encontro'}
          </h2>
          {carregando ? (
            <div className="ck-esqueleto h-[248px] rounded-[22px]" aria-label="Carregando eventos" role="status" />
          ) : proximos.length > 0 ? (
            <div className="flex flex-col gap-3">
              {proximos.map((e, i) => (
                <CartaoEvento key={e.id} evento={e} indice={i} />
              ))}
            </div>
          ) : (
            <div className="rounded-[22px] bg-[var(--ck-cel)] px-5 py-8 text-center">
              <Calendar className="mx-auto h-8 w-8 text-[var(--ck-ter)]" />
              <p className="mt-3 text-[17px] font-semibold">Nenhum check-in aberto agora</p>
              <p className="mt-1 text-[15px] text-[var(--ck-sec)]">Dá uma olhada no que vem por aí.</p>
            </div>
          )}
        </section>

        {carregando ? (
          <div className="mt-9 space-y-2.5" aria-hidden>
            <div className="ck-esqueleto h-6 w-52 rounded-md" />
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="ck-esqueleto h-[96px] rounded-[18px]" />
            ))}
          </div>
        ) : (
          <Agenda hoje={hoje} datasReais={datasReais} />
        )}

        {!carregando && passados.length > 0 ? (
          <Grupo
            className="mt-10"
            titulo="Já aconteceram"
            rodape={
              passados.length > 3 ? (
                <button type="button" onClick={() => setVerHistorico(v => !v)} className="text-[var(--ck-tint)]">
                  {verHistorico ? 'Mostrar menos' : `Ver todos (${passados.length})`}
                </button>
              ) : undefined
            }
          >
            {historicoVisivel.map(e => {
              const [, m, d] = e.dataEvento.split('-').map(Number)
              return (
                <Linha
                  key={e.id}
                  icone={
                    <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[9px] bg-[var(--ck-cel-2)] text-center leading-none" aria-hidden>
                      <span>
                        <span className="block text-[9px] font-semibold uppercase text-[var(--ck-sec)]">{MESES_CURTOS[m - 1]}</span>
                        <span className="block text-[16px] font-semibold">{String(d).padStart(2, '0')}</span>
                      </span>
                    </span>
                  }
                  direita={<span className="shrink-0 text-[13px] text-[var(--ck-ter)]">Encerrado</span>}
                >
                  <span className="block truncate text-[16px]">{e.titulo}</span>
                  <span className="block truncate text-[13px] text-[var(--ck-sec)]">{e.local}</span>
                </Linha>
              )
            })}
          </Grupo>
        ) : null}
      </div>
    </main>
  )
}

function EstadoSlug({ carregando }: { carregando: boolean }) {
  return (
    <main className="flex min-h-[100dvh] flex-col">
      <BarraNav voltar={{ rotulo: 'Eventos', href: '/check-in' }} titulo="Check-in" />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pt-10 text-center sm:px-6">
        {carregando ? (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[var(--ck-tint)]" />
            <p className="mt-3 text-[15px] text-[var(--ck-sec)]">Carregando o encontro…</p>
          </>
        ) : (
          <>
            <Calendar className="mx-auto h-8 w-8 text-[var(--ck-ter)]" />
            <p className="mt-3 text-[17px] font-semibold">Encontro não encontrado</p>
            <p className="mt-1 text-[15px] text-[var(--ck-sec)]">Esse link não bate com nenhum check-in aberto.</p>
            <Link
              href="/check-in"
              className="ck-toque mt-6 inline-flex h-[44px] items-center justify-center rounded-[12px] bg-white px-5 text-[15px] font-semibold text-black"
            >
              Ver encontros
            </Link>
          </>
        )}
      </div>
    </main>
  )
}

/** Card de evento real (vem da gestão), no formato de widget. */
function CartaoEvento({ evento, indice }: { evento: Evento; indice: number }) {
  // Evento com LP própria não passa pelo wizard: o destino é a LP, e por isso
  // o status de check-in (inclusive "bloqueado") não vale para ele: quem
  // controla inscrição ali é a própria página.
  const lp = lpSegura(evento.lpUrl)
  const esgotado = !lp && evento.esgotado
  const travado = !lp && (evento.bloqueado || esgotado)
  const chamada = extrasDoEvento(evento.id, evento.titulo)?.chamada
  const descricao = evento.descricao || chamada?.texto || null
  const destino = lp ?? caminhoCheckIn(evento)
  const [, m, d] = evento.dataEvento.split('-').map(Number)

  return (
    <article
      className="ck-sobe relative cursor-pointer overflow-hidden rounded-[22px] bg-[var(--ck-cel)]"
      style={{ animationDelay: `${indice * 60}ms` }}
    >
      {lp ? (
        <a href={destino} className="absolute inset-0 z-[1]" aria-label={`Ver ${evento.titulo}`} />
      ) : (
        <Link
          href={destino}
          className="absolute inset-0 z-[1]"
          aria-label={travado ? `Ver ${evento.titulo}` : `Fazer check-in em ${evento.titulo}`}
        />
      )}
      <div
        className={`pointer-events-none relative p-4 sm:p-5 ${
          travado ? 'bg-[var(--ck-cel-2)]' : 'bg-gradient-to-br from-[#FF2C03] via-[#FF4A12] to-[#FF8A1F]'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
            travado ? 'bg-white/10 text-[var(--ck-sec)]' : 'bg-black/20 text-white'
          }`}
        >
          {esgotado ? (
            <>
              <Lock className="h-3 w-3" /> Vagas esgotadas
            </>
          ) : travado ? (
            <>
              <Lock className="h-3 w-3" /> Check-in em breve
            </>
          ) : lp ? (
            <>Página do evento</>
          ) : (
            <>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
              </span>
              Check-in aberto
            </>
          )}
        </span>
        {chamada ? (
          <span
            className={`ml-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
              travado ? 'bg-white/10 text-[var(--ck-sec)]' : 'bg-black/20 text-white'
            }`}
          >
            <IconeSelo icone={chamada.icone} /> {chamada.selo}
          </span>
        ) : null}
        <div className="mt-3 flex items-center gap-3.5">
          <div className="grid h-[60px] w-[54px] shrink-0 place-items-center rounded-[12px] bg-white text-center leading-none shadow-[0_6px_16px_rgba(0,0,0,0.18)]" aria-hidden>
            <span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-[#FF2C03]">{MESES_CURTOS[m - 1]}</span>
              <span className="mt-0.5 block text-[26px] font-bold tracking-[-0.04em] text-black">{String(d).padStart(2, '0')}</span>
            </span>
          </div>
          <h3 className={`text-[20px] font-bold leading-[1.15] tracking-[-0.03em] sm:text-[24px] ${travado ? 'text-white/80' : 'text-white'}`}>
            {evento.titulo}
          </h3>
        </div>
      </div>

      <div className="pointer-events-none px-4 pt-1 sm:px-5">
        {descricao ? (
          <p className="pb-1 pt-3 text-[15px] leading-snug text-[var(--ck-sec)]">{descricao}</p>
        ) : null}
        <ul className="divide-y divide-[var(--ck-sep)] text-[15px]">
          <li className="flex items-center gap-2.5 py-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[var(--ck-sec)]" /> {evento.dataFormatada}
          </li>
          {evento.horarioInicio ? (
            <li className="flex items-center gap-2.5 py-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[var(--ck-sec)]" /> {formatarHorario(evento.horarioInicio)}
            </li>
          ) : null}
          <li className="flex items-center gap-2.5 py-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[var(--ck-sec)]" />
            {evento.localUrl ? (
              <a
                href={evento.localUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="relative z-[2] min-w-0 truncate pointer-events-auto underline decoration-white/30 underline-offset-2"
              >
                {evento.local}
              </a>
            ) : (
              <span className="min-w-0 truncate">{evento.local}</span>
            )}
          </li>
          {evento.capacidade && !lp ? (
            <li className={`flex items-center gap-2.5 py-2.5 ${esgotado ? 'text-[#FF6961]' : ''}`}>
              <Ticket className="h-4 w-4 shrink-0 text-[var(--ck-sec)]" /> {textoVagas(evento)}
            </li>
          ) : null}
        </ul>
      </div>

      <div className="p-4 pt-2 sm:p-5 sm:pt-2">
        {travado ? (
          <span className="pointer-events-none flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-white/10 text-[17px] font-semibold text-white/40">
            <Lock className="h-4 w-4" /> {esgotado ? 'Vagas esgotadas' : 'Check-in indisponível no momento'}
          </span>
        ) : lp ? (
          <a
            href={destino}
            className="relative z-[2] ck-toque flex h-[50px] w-full items-center justify-center gap-1 rounded-[14px] bg-white text-[17px] font-semibold text-black"
          >
            Ver o evento <ChevronRight className="h-5 w-5" strokeWidth={2.6} />
          </a>
        ) : (
          <Link
            href={destino}
            className="relative z-[2] ck-toque flex h-[50px] w-full items-center justify-center gap-1 rounded-[14px] bg-white text-[17px] font-semibold text-black"
          >
            Fazer check-in <ChevronRight className="h-5 w-5" strokeWidth={2.6} />
          </Link>
        )}
      </div>
    </article>
  )
}

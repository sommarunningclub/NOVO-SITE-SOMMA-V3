'use client'

import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, Beer, Check, Loader2, Lock, PartyPopper, UserPlus } from 'lucide-react'
import { CONFRA, limparNome, nomeCompletoValido, reais } from '@/lib/confra-insiders/config'
import { Pagamento, type ResumoPagamento } from './Pagamento'

type Confirmacao = {
  vai: boolean
  leva_convidado: boolean
  convidado_nome: string | null
  convidado_cpf?: string | null
  bebe?: boolean | null
  open_pessoas?: number | null
} | null
export type Resposta = { nome: string; confirmacao: Confirmacao; pagamento: ResumoPagamento; email: string | null; externo?: boolean }

const LARANJA = '#FF4800'

export function formatarCpf(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

const MARCAS = [
  { nome: 'Evolve', src: '/check-in/somma-day-1205/evolve.svg', classe: 'h-6' },
  { nome: 'Red Bull', src: '/check-in/somma-day-1205/redbull.png', classe: 'h-12' },
  { nome: 'Michelob Ultra', src: '/michelob/michelob-ultra-branco.png', classe: 'h-6' },
]

const ESPACO = [
  { src: '/confra-insiders-2026/espaco/piscina.webp', alt: 'Piscina com mesas de madeira e vista para o vale', foco: '50% 60%' },
  { src: '/confra-insiders-2026/espaco/area-coberta.webp', alt: 'Área coberta com mesas, de frente para a piscina', foco: '50% 60%' },
  { src: '/confra-insiders-2026/espaco/pergolado.webp', alt: 'Pergolado com sofás e varal de luzes', foco: '50% 70%' },
  { src: '/confra-insiders-2026/espaco/redario.webp', alt: 'Redário sobre o vale, debaixo do pergolado', foco: '50% 65%' },
]

export function Confra() {
  const formRef = useRef<HTMLDivElement>(null)
  const [cpf, setCpf] = useState('')
  const [nome, setNome] = useState('')
  const [etapa, setEtapa] = useState<'cpf' | 'form' | 'pagar' | 'feito'>('cpf')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [vai, setVai] = useState<boolean | null>(null)
  const [levaConvidado, setLevaConvidado] = useState<boolean | null>(null)
  const [convidado, setConvidado] = useState('')
  const [maior18, setMaior18] = useState(false)
  const [convidadoCpf, setConvidadoCpf] = useState('')
  const [externo, setExterno] = useState(false)
  const [cadastro, setCadastro] = useState(false)
  const [nomeCadastro, setNomeCadastro] = useState('')
  const [emailCadastro, setEmailCadastro] = useState('')
  const [bebe, setBebe] = useState<boolean | null>(null)
  const [openEscolha, setOpenEscolha] = useState<number | null>(null)
  const [salvo, setSalvo] = useState<Confirmacao>(null)
  const [pagamento, setPagamento] = useState<ResumoPagamento | null>(null)
  const [emailMascarado, setEmailMascarado] = useState<string | null>(null)

  async function chamar(corpo: object) {
    setCarregando(true)
    setErro('')
    try {
      const r = await fetch('/api/confra-insiders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cpf, ...corpo }),
      })
      const d = await r.json()
      if (d?.pagamento) setPagamento(d.pagamento)
      if (d?.cadastro) setCadastro(true)
      if (!r.ok) throw new Error(d.error || 'Algo deu errado. Tente de novo.')
      setEmailMascarado(d.email ?? null)
      setExterno(!!d.externo)
      return d as Resposta
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado. Tente de novo.')
      return null
    } finally {
      setCarregando(false)
    }
  }

  async function acessar(e: React.FormEvent) {
    e.preventDefault()
    if (cpf.replace(/\D/g, '').length !== 11) return setErro('Confira o CPF.')
    const d = await chamar(
      cadastro ? { acao: 'cadastrar', nome: nomeCadastro, email: emailCadastro } : { acao: 'acessar' }
    )
    if (!d) return
    setNome(d.nome)
    const c = d.confirmacao
    setSalvo(c)
    if (c) {
      setVai(c.vai)
      setLevaConvidado(c.leva_convidado)
      setConvidado(c.convidado_nome ?? '')
      setConvidadoCpf(c.convidado_cpf ?? '')
      setMaior18(!!c.convidado_nome)
      setBebe(c.bebe ?? null)
      setOpenEscolha(c.bebe ? c.open_pessoas ?? 0 : null)
    }
    // Presença vale sem pagamento: quem já confirmou vê o resumo; a contribuição é opcional.
    setEtapa(!c ? 'form' : 'feito')
  }

  const nomeConvidado = limparNome(convidado)
  const pessoasNoForm = vai ? (levaConvidado ? 2 : 1) : 0
  const openNoForm = vai && bebe ? Math.min(openEscolha ?? 0, pessoasNoForm) : 0
  const convidadoOk =
    levaConvidado === false ||
    (levaConvidado === true &&
      (externo
        ? nomeCompletoValido(nomeConvidado) && convidadoCpf.length === 11 && maior18
        : !nomeConvidado || (nomeCompletoValido(nomeConvidado) && maior18)))
  const bebidaOk = bebe === false || (bebe === true && openEscolha !== null)
  const podeSalvar = vai === false || (vai === true && convidadoOk && bebidaOk)
  const aPagar =
    Math.max(0, pessoasNoForm - (pagamento?.pagas ?? 0)) * CONFRA.valorPorPessoa +
    Math.max(0, openNoForm - (pagamento?.openPagas ?? 0)) * CONFRA.valorOpen

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!podeSalvar) {
      if (vai === null) return setErro('Conta pra gente se você vai.')
      if (levaConvidado === null) return setErro('Você vai levar convidado?')
      if (nomeConvidado && !nomeCompletoValido(nomeConvidado)) return setErro('Escreva nome e sobrenome do convidado.')
      if (externo && levaConvidado && (!nomeCompletoValido(nomeConvidado) || convidadoCpf.length !== 11))
        return setErro('Informe nome e CPF do convidado.')
      if (!convidadoOk) return setErro('Confirme que o convidado tem 18 anos ou mais.')
      if (bebe === null) return setErro('Conta pra gente se você bebe bebida alcoólica.')
      return setErro('Escolha se quer o open de cerveja.')
    }
    const d = await chamar({
      acao: 'salvar',
      vai,
      leva_convidado: !!levaConvidado,
      convidado_nome: levaConvidado ? nomeConvidado : '',
      convidado_maior_18: maior18,
      convidado_cpf: levaConvidado ? convidadoCpf : '',
      bebe,
      open_pessoas: openNoForm,
    })
    if (!d) return
    setSalvo(d.confirmacao)
    setEtapa('feito')
  }

  const opcoesOpen = levaConvidado
    ? [
        { v: 0, r: 'Só as caixinhas' },
        { v: 1, r: 'Open só para mim' },
        { v: 2, r: 'Open para nós dois' },
      ]
    : [
        { v: 0, r: 'Só as caixinhas' },
        { v: 1, r: 'Quero o open' },
      ]

  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-[#0B0B0B] text-[#F7F7F7] selection:bg-[#FF4800] selection:text-black">
      {/* Abertura */}
      <section className="relative flex min-h-[100dvh] flex-col justify-between px-6 pb-10 pt-8 sm:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background: `radial-gradient(60% 50% at 80% 20%, ${LARANJA}55 0%, transparent 70%), radial-gradient(50% 40% at 10% 90%, ${LARANJA}22 0%, transparent 70%)`,
          }}
        />
        <div className="relative flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Logo_Nova_Somma_Branca_Laranja.svg" alt="SOMMA Club" className="h-7 w-auto" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
            <Lock className="h-3 w-3" /> Só para Insiders
          </span>
        </div>

        <div className="relative mx-auto w-full max-w-5xl">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[13px] font-bold uppercase tracking-[0.3em]"
            style={{ color: LARANJA }}
          >
            {CONFRA.dataTexto} · {CONFRA.horario}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="mt-4 text-[clamp(64px,15vw,190px)] font-black uppercase leading-[0.84] tracking-[-0.05em]"
          >
            Confra
            <br />
            <span style={{ color: LARANJA }}>Insiders</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="mt-6 max-w-xl text-[19px] leading-snug text-white/80 sm:text-[22px]"
          >
            <b className="text-white">{CONFRA.chamada}</b> {CONFRA.texto}
          </motion.p>
        </div>

        <div className="relative mx-auto flex w-full max-w-5xl items-end justify-between gap-6">
          <button
            type="button"
            onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex h-14 items-center gap-2 rounded-full px-7 text-[17px] font-bold text-black transition-transform active:scale-[0.98]"
            style={{ background: LARANJA }}
          >
            Confirmar presença <ArrowDown className="h-5 w-5" />
          </button>
          <span className="hidden text-right font-black leading-none tracking-[-0.05em] text-white/10 sm:block sm:text-[120px]">12·13</span>
        </div>
      </section>

      {/* O que te espera */}
      <section className="px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="text-[13px] font-bold uppercase tracking-[0.3em]" style={{ color: LARANJA }}>O que te espera</p>
          <h2 className="mt-3 text-[40px] font-black leading-none tracking-[-0.04em] sm:text-[56px]">Um fim de semana inteiro de SOMMA.</h2>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CONFRA.atracoes.map((a, i) => (
              <motion.div
                key={a.titulo}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.05 }}
                className="rounded-[22px] border border-white/10 bg-white/[0.04] p-6"
              >
                <span className="text-[13px] font-black tabular-nums" style={{ color: LARANJA }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-[22px] font-bold tracking-[-0.02em]">{a.titulo}</h3>
                <p className="mt-1.5 text-[15px] leading-snug text-white/65">{a.texto}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-6 border-t border-white/10 pt-8">
            <span className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/50">Com</span>
            {MARCAS.map(m => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={m.nome} src={m.src} alt={m.nome} className={`${m.classe} w-auto object-contain`} />
            ))}
          </div>
        </div>
      </section>

      {/* O espaço */}
      <section className="px-6 pb-20 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="text-[13px] font-bold uppercase tracking-[0.3em]" style={{ color: LARANJA }}>O espaço</p>
          <h2 className="mt-3 text-[40px] font-black leading-none tracking-[-0.04em] sm:text-[56px]">Um fim de semana com vista.</h2>
          <p className="mt-4 max-w-xl text-[17px] leading-snug text-white/65">
            Piscina de frente para o vale, pergolado com redário, uma área coberta com mesas para a turma toda e lugar para dormir.
            O endereço chega para quem confirmar.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ESPACO.map((f, i) => (
              <motion.figure
                key={f.src}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.06 }}
                className={`overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.04] ${
                  i === 0 ? 'col-span-2 aspect-[16/8] sm:col-span-3 sm:aspect-[16/6]' : i === 3 ? 'col-span-2 aspect-[4/3] sm:col-span-1 sm:aspect-[3/4]' : 'aspect-[3/4]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.src} alt={f.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: f.foco }} />
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* Confirmação */}
      <section ref={formRef} className="scroll-mt-6 px-6 pb-24 sm:px-10">
        <div className="mx-auto max-w-xl rounded-[28px] border border-white/10 bg-[#151515] p-6 sm:p-9">
          {etapa === 'cpf' && (
            <form onSubmit={acessar}>
              <p className="text-[13px] font-bold uppercase tracking-[0.3em]" style={{ color: LARANJA }}>Sua vaga</p>
              <h2 className="mt-3 text-[32px] font-black leading-none tracking-[-0.04em]">Confirme com o seu CPF.</h2>
              <p className="mt-3 text-[15px] text-white/60">
                Insider usa o CPF do cadastro. Não é Insider? Pode confirmar também: é só informar seu nome. Já confirmou? Entre de novo
                para ver ou mudar.
              </p>
              <input
                inputMode="numeric"
                autoComplete="off"
                value={formatarCpf(cpf)}
                onChange={e => {
                  setCpf(e.target.value.replace(/\D/g, '').slice(0, 11))
                  setCadastro(false)
                }}
                placeholder="000.000.000-00"
                aria-label="CPF"
                className="mt-6 h-14 w-full rounded-[16px] border border-white/15 bg-black px-5 text-[20px] tabular-nums tracking-[0.04em] outline-none focus:border-[#FF4800]"
              />
              {cadastro && (
                <div className="mt-4 space-y-3">
                  <input
                    value={nomeCadastro}
                    onChange={e => setNomeCadastro(e.target.value.slice(0, 80))}
                    placeholder="Seu nome e sobrenome"
                    autoComplete="name"
                    autoCapitalize="words"
                    aria-label="Nome e sobrenome"
                    className="h-14 w-full rounded-[16px] border border-white/15 bg-black px-5 text-[17px] outline-none focus:border-[#FF4800]"
                  />
                  <input
                    type="email"
                    inputMode="email"
                    value={emailCadastro}
                    onChange={e => setEmailCadastro(e.target.value.slice(0, 120))}
                    placeholder="Seu e-mail (para o comprovante)"
                    autoComplete="email"
                    aria-label="E-mail"
                    className="h-14 w-full rounded-[16px] border border-white/15 bg-black px-5 text-[17px] outline-none focus:border-[#FF4800]"
                  />
                </div>
              )}
              <Erro texto={erro} />
              <BotaoPrincipal carregando={carregando}>Continuar</BotaoPrincipal>
            </form>
          )}

          {etapa === 'form' && (
            <form onSubmit={salvar}>
              <p className="text-[13px] font-bold uppercase tracking-[0.3em]" style={{ color: LARANJA }}>Oi, {nome}!</p>
              <h2 className="mt-3 text-[32px] font-black leading-none tracking-[-0.04em]">Você vai com a gente?</h2>
              <Opcoes
                valor={vai}
                onChange={v => {
                  setVai(v)
                  if (!v) setLevaConvidado(null)
                }}
                sim="Vou, tô dentro"
                nao="Dessa vez não vai dar"
              />

              {vai && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
                  <h3 className="flex items-center gap-2 text-[20px] font-bold">
                    <UserPlus className="h-5 w-5" style={{ color: LARANJA }} /> Vai levar um convidado?
                  </h3>
                  <Opcoes valor={levaConvidado} onChange={setLevaConvidado} sim="Sim, vou levar" nao="Vou sozinho" />
                  {levaConvidado && (
                    <div className="mt-5">
                      <label className="block text-[14px] text-white/60" htmlFor="convidado">
                        {externo ? 'Nome e sobrenome do convidado (e o CPF logo abaixo)' : 'Nome e sobrenome do convidado (pode deixar para depois)'}
                      </label>
                      <input
                        id="convidado"
                        value={convidado}
                        onChange={e => setConvidado(e.target.value.slice(0, 80))}
                        placeholder="Ex.: Maria Silva"
                        autoCapitalize="words"
                        className="mt-2 h-13 w-full rounded-[14px] border border-white/15 bg-black px-4 py-3 text-[17px] outline-none focus:border-[#FF4800]"
                      />
                      <input
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label="CPF do convidado"
                        value={formatarCpf(convidadoCpf)}
                        onChange={e => setConvidadoCpf(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        placeholder={externo ? 'CPF do convidado' : 'CPF do convidado (opcional)'}
                        className="mt-2 h-13 w-full rounded-[14px] border border-white/15 bg-black px-4 py-3 text-[17px] tabular-nums outline-none focus:border-[#FF4800]"
                      />
                      {nomeConvidado ? (
                        <label className="mt-3 flex items-start gap-3 text-[15px] text-white/80">
                          <input
                            type="checkbox"
                            checked={maior18}
                            onChange={e => setMaior18(e.target.checked)}
                            className="mt-0.5 h-5 w-5 accent-[#FF4800]"
                          />
                          Meu convidado tem 18 anos ou mais.
                        </label>
                      ) : null}
                    </div>
                  )}
                </motion.div>
              )}

              {vai && levaConvidado !== null && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
                  <h3 className="flex items-center gap-2 text-[20px] font-bold">
                    <Beer className="h-5 w-5" style={{ color: LARANJA }} />
                    {levaConvidado ? 'Vocês bebem bebida alcoólica?' : 'Você bebe bebida alcoólica?'}
                  </h3>
                  <Opcoes
                    valor={bebe}
                    onChange={v => {
                      setBebe(v)
                      if (!v) setOpenEscolha(null)
                    }}
                    sim="Sim"
                    nao="Não"
                  />
                  {bebe && (
                    <div className="mt-5 rounded-[18px] border border-[#FF4800]/40 bg-[#FF4800]/[0.07] p-5">
                      <p className="text-[18px] font-bold">Open de cerveja</p>
                      <p className="mt-0.5 text-[15px] font-bold tabular-nums" style={{ color: LARANJA }}>
                        +{reais(CONFRA.valorOpen)} por pessoa
                      </p>
                      <p className="mt-1.5 text-[14px] leading-snug text-white/70">{CONFRA.openTexto}</p>
                      <div className={`mt-4 grid gap-2 ${opcoesOpen.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`} role="radiogroup">
                        {opcoesOpen.map(o => (
                          <button
                            key={o.v}
                            type="button"
                            role="radio"
                            aria-checked={openEscolha === o.v}
                            onClick={() => setOpenEscolha(o.v)}
                            className={`min-h-12 rounded-[14px] border px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                              openEscolha === o.v ? 'border-[#FF4800] bg-[#FF4800] text-black' : 'border-white/15 bg-black/40 text-white/80'
                            }`}
                          >
                            {o.r}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {vai && (
                <div className="mt-8 rounded-[16px] border border-white/10 bg-black/40 px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] uppercase tracking-[0.12em] text-white/45">Contribuição (opcional)</p>
                    <p className="mt-0.5 text-[14px] text-white/60">
                      {pagamento && pagamento.valorPago > 0
                        ? `Você já contribuiu com ${reais(pagamento.valorPago)}`
                        : openNoForm
                          ? `${pessoasNoForm} × entrada + ${openNoForm} × open, ${reais(CONFRA.valorPorPessoa)} cada · Pix ou cartão`
                          : `${reais(CONFRA.valorPorPessoa)} por pessoa · Pix ou cartão`}
                    </p>
                  </div>
                  <p className="text-[24px] font-black tabular-nums">{reais(aPagar)}</p>
                </div>
                <p className="mt-3 border-t border-white/10 pt-3 text-[14px] leading-snug text-white/60">
                  {CONFRA.valorPara} Pode confirmar agora e contribuir depois, se quiser.
                </p>
                </div>
              )}

              <Erro texto={erro} />
              <BotaoPrincipal carregando={carregando}>
                {vai === false ? 'Enviar resposta' : pagamento && aPagar === 0 ? 'Salvar' : 'Confirmar presença'}
              </BotaoPrincipal>
              <p className="mt-4 text-center text-[13px] text-white/40">{CONFRA.aviso}</p>
            </form>
          )}

          {etapa === 'pagar' && salvo && pagamento && (
            <Pagamento
              cpf={cpf}
              nome={nome}
              convidado={salvo.leva_convidado ? salvo.convidado_nome || 'Convidado' : null}
              pagamento={pagamento}
              emailMascarado={emailMascarado}
              onAtualizar={p => {
                setPagamento(p)
                if (p.valorFalta === 0) setEtapa('feito')
              }}
              onPular={() => {
                setErro('')
                setEtapa('feito')
              }}
              onVoltar={() => {
                setErro('')
                setEtapa('form')
              }}
            />
          )}

          {etapa === 'feito' && salvo && (
            <div>
              <div className="grid h-16 w-16 place-items-center rounded-full" style={{ background: salvo.vai ? LARANJA : '#2A2A2A' }}>
                {salvo.vai ? <PartyPopper className="h-8 w-8 text-black" /> : <Check className="h-8 w-8" />}
              </div>
              <h2 className="mt-6 text-[34px] font-black leading-none tracking-[-0.04em]">
                {salvo.vai ? `Tá confirmado, ${nome}!` : `Tudo certo, ${nome}.`}
              </h2>
              <p className="mt-3 text-[16px] leading-snug text-white/70">
                {salvo.vai
                  ? pagamento && pagamento.valorFalta === 0 && pagamento.valorPago > 0
                    ? `Pagamento recebido e presença garantida na Confra Insiders.${
                        emailMascarado ? ` O comprovante vai para ${emailMascarado}.` : ''
                      } O desafio surpresa a gente revela no dia.`
                    : `Presença garantida na Confra Insiders. O desafio surpresa a gente revela no dia.${
                        pagamento && pagamento.valorFalta > 0
                          ? ' A contribuição para a alimentação é opcional: pode pagar agora ou depois.'
                          : ''
                      }`
                  : 'Vamos sentir sua falta. Se mudar de ideia, é só entrar de novo com o seu CPF.'}
              </p>
              {!salvo.vai && pagamento && pagamento.valorPago > 0 ? (
                <p className="mt-3 rounded-[12px] bg-[#FFD60A]/10 px-4 py-3 text-[14px] text-[#FFD60A]">
                  Você já tinha pago {reais(pagamento.valorPago)}. Fala com a gente para combinar a devolução.
                </p>
              ) : null}
              {salvo.vai && pagamento && pagamento.pagas > pagamento.pessoas ? (
                <p className="mt-3 rounded-[12px] bg-[#FFD60A]/10 px-4 py-3 text-[14px] text-[#FFD60A]">
                  Você pagou por {pagamento.pagas} pessoas. Se o convidado não for, fala com a gente.
                </p>
              ) : null}
              <dl className="mt-6 divide-y divide-white/10 rounded-[18px] border border-white/10">
                <Item rotulo="Quando" valor={`${CONFRA.dataTexto} · ${CONFRA.horario}`} />
                <Item rotulo="Onde" valor={CONFRA.local ?? CONFRA.localPendente} />
                {salvo.vai ? (
                  <Item
                    rotulo="Convidado"
                    valor={salvo.leva_convidado ? salvo.convidado_nome || 'Vai levar, nome ainda não informado' : 'Sem convidado'}
                  />
                ) : null}
                {salvo.vai && salvo.bebe ? (
                  <Item
                    rotulo="Open de cerveja"
                    valor={salvo.open_pessoas ? (salvo.open_pessoas > 1 ? 'Garantido para vocês dois' : 'Garantido para você') : 'Só as caixinhas'}
                  />
                ) : null}
                {salvo.vai && pagamento ? (
                  <Item
                    rotulo="Contribuição"
                    valor={
                      pagamento.valorPago > 0
                        ? pagamento.valorFalta > 0
                          ? `${reais(pagamento.valorPago)} pago · falta ${reais(pagamento.valorFalta)}`
                          : `${reais(pagamento.valorPago)} pago`
                        : 'Opcional · ainda não contribuiu'
                    }
                  />
                ) : null}
              </dl>
              {salvo.vai && pagamento && pagamento.valorFalta > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setErro('')
                    setEtapa('pagar')
                  }}
                  className="mt-3 flex h-12 w-full items-center justify-center rounded-[14px] text-[16px] font-bold text-black"
                  style={{ background: LARANJA }}
                >
                  Contribuir com {reais(pagamento.valorFalta)}
                </button>
              ) : null}
              {salvo.vai && CONFRA.local ? (
                <a
                  href={CONFRA.localMapa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-3 flex h-12 w-full items-center justify-center rounded-[14px] text-[16px] font-bold ${
                    pagamento && pagamento.valorFalta > 0
                      ? 'border border-white/20 text-white'
                      : 'text-black'
                  }`}
                  style={pagamento && pagamento.valorFalta > 0 ? undefined : { background: LARANJA }}
                >
                  Como chegar ao Rancho Moniz
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setErro('')
                  setEtapa('form')
                }}
                className="mt-6 h-12 w-full rounded-[14px] border border-white/20 text-[16px] font-semibold"
              >
                {salvo.vai ? 'Mudar convidado ou open' : 'Mudar minha resposta'}
              </button>
              <p className="mt-4 text-center text-[13px] text-white/40">{CONFRA.aviso}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

function Opcoes({ valor, onChange, sim, nao }: { valor: boolean | null; onChange: (v: boolean) => void; sim: string; nao: string }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup">
      {[
        { v: true, r: sim },
        { v: false, r: nao },
      ].map(o => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={valor === o.v}
          onClick={() => onChange(o.v)}
          className={`min-h-14 rounded-[14px] border px-3 py-3 text-[15px] font-semibold transition-colors ${
            valor === o.v ? 'border-[#FF4800] bg-[#FF4800] text-black' : 'border-white/15 text-white/80'
          }`}
        >
          {o.r}
        </button>
      ))}
    </div>
  )
}

export function BotaoPrincipal({ carregando, children }: { carregando: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={carregando}
      className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-[16px] text-[17px] font-bold text-black disabled:opacity-60"
      style={{ background: LARANJA }}
    >
      {carregando ? <Loader2 className="h-5 w-5 animate-spin" /> : children}
    </button>
  )
}

export function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="mt-4 rounded-[12px] bg-[#FF453A]/15 px-4 py-3 text-[15px] text-[#FF8A80]">
      {texto}
    </p>
  ) : null
}

export function Item({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-4">
      <dt className="text-[13px] uppercase tracking-[0.12em] text-white/45">{rotulo}</dt>
      <dd className="text-right text-[15px] font-semibold">{valor}</dd>
    </div>
  )
}

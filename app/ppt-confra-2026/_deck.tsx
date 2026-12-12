"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import s from "./deck.module.css";
import {
  BENEFICIO,
  CRACHA,
  ESTRUTURA,
  EVENTO_PAGO,
  LINHA_DO_ANO,
  LISTAS,
  LOJA,
  MOMENTOS,
  NOVAS_EXPERIENCIAS,
  NUMEROS,
  type Foto,
  type Momento,
} from "./_dados";
import { ROTEIRO, TOTAL } from "./_roteiro";
import { SlideBase, SlideCheckins, SlideEncontros, SlideFrequencia, SlideMapa, SlidePerfil } from "./_dados-slides";
import { useAoVivo, usePlateia } from "./_ao-vivo";

/* ══════════════════════════════════════════════════════════════════════════
   SOMMA Insider 2027 · apresentação da Confra 2026.

   Um slide por tela, com encaixe na rolagem. Setas, espaço, PageUp/PageDown
   (passador de slides), Home e End navegam; I abre o índice; F liga a tela
   cheia; B escurece a tela e L mostra a logo (espera). No celular é só rolar.

   Em /ppt-confra-2026/live o mesmo deck vira o telão: recebe os comandos do
   controle do celular (/ppt-confra-2026/control) e continua obedecendo ao
   teclado, com ou sem internet.
   ══════════════════════════════════════════════════════════════════════════ */

type Tema = "tinta" | "papel" | "laranja" | "foto";

interface Tela {
  id: string;
  /** Rótulo do canto superior direito e agrupador do índice. */
  secao: string;
  /** Nome curto no índice. */
  nome: string;
  tema: Tema;
  /** Camada de tela cheia, atrás do conteúdo. */
  fundo?: React.ReactNode;
  conteudo: (visto: boolean) => React.ReactNode;
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Versão do logotipo para cada base: no laranja entra a versão toda em preto. */
const LOGO: Record<Tema, string> = {
  tinta: "/logo-somma.svg",
  foto: "/logo-somma.svg",
  papel: "/logo-somma-dark.svg",
  laranja: "/ppt-confra-2026/logo-somma-tinta.svg",
};

/* ── Peças ─────────────────────────────────────────────────────────────── */

function Titulo({ children, grande = false }: { children: React.ReactNode; grande?: boolean }) {
  return <h2 className={`${grande ? s.mega : s.titulo} ${s.rv}`}>{children}</h2>;
}

function Apoio({ children }: { children: React.ReactNode }) {
  return (
    <p className={`${s.apoio} ${s.rv}`} style={{ "--d": 1 } as React.CSSProperties}>
      {children}
    </p>
  );
}

function Quadro({ foto, tamanhos, prioridade }: { foto: Foto; tamanhos: string; prioridade?: boolean }) {
  return (
    <Image
      src={foto.src}
      alt={foto.alt}
      fill
      sizes={tamanhos}
      quality={90}
      priority={prioridade}
      className={s.img}
      style={{ objectPosition: foto.foco ?? "center" }}
    />
  );
}

/** Slide de lista numerada: o formato mais comum do deck. */
function Lista({ dados }: { dados: { titulo: string; apoio: string; itens: readonly string[] } }) {
  return (
    <div className={s.duas}>
      <div className={s.cabeca}>
        <Titulo>{dados.titulo}</Titulo>
        <Apoio>{dados.apoio}</Apoio>
      </div>
      <ol className={`${s.lista} ${dados.itens.length > 4 ? s.listaDensa : ""}`}>
        {dados.itens.map((item, i) => (
          <li key={item} className={`${s.item} ${s.rv}`} style={{ "--d": i + 2 } as React.CSSProperties}>
            <span className={s.itemNum}>{dois(i + 1)}</span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Cartoes({
  dados,
}: {
  dados: {
    titulo: string;
    apoio: string;
    cartoes: { rotulo: string; numero?: string; valor: string; texto: string }[];
  };
}) {
  return (
    <div className={s.duas}>
      <div className={s.cabeca}>
        <Titulo>{dados.titulo}</Titulo>
        <Apoio>{dados.apoio}</Apoio>
      </div>
      <div className={s.cartoes}>
        {dados.cartoes.map((c, i) => (
          <article
            key={c.rotulo}
            className={`${s.cartao} ${i === 0 ? s.cartaoForte : ""} ${s.rv}`}
            style={{ "--d": i + 2 } as React.CSSProperties}
          >
            <p className={s.rotulo}>{c.rotulo}</p>
            <p className={s.cartaoValor}>
              {c.numero ? <span className={s.cartaoNumero}>{c.numero}</span> : null}
              {c.valor}
            </p>
            <p className={s.cartaoTexto}>{c.texto}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

/** Número que sobe de zero quando o slide entra na tela. */
function Contador({ valor, ligado }: { valor: number; ligado: boolean }) {
  const [n, setN] = useState(valor);
  useEffect(() => {
    if (!ligado) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(valor);
      return;
    }
    let quadro = 0;
    const inicio = performance.now();
    const DURACAO = 1400;
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / DURACAO);
      setN(Math.round(valor * (1 - Math.pow(1 - t, 3))));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    setN(0);
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ligado, valor]);
  return <>{n}</>;
}

function Retro({ m, primeira }: { m: Momento; primeira: boolean }) {
  return (
    <div className={s.retro}>
      <div className={s.retroTexto}>
        <p className={`${s.mes} ${s.rv}`} data-longo={m.mes.length > 3 ? "1" : undefined}>
          {m.mes}
        </p>
        <h2 className={`${s.retroTitulo} ${s.rv}`} style={{ "--d": 1 } as React.CSSProperties}>
          {m.titulo}
        </h2>
        <p className={`${s.apoio} ${s.rv}`} style={{ "--d": 2 } as React.CSSProperties}>
          {m.texto}
        </p>
        {m.numero ? (
          <p className={`${s.selo} ${s.rv}`} style={{ "--d": 3 } as React.CSSProperties}>
            <strong>{m.numero.valor}</strong>
            <span>{m.numero.rotulo}</span>
          </p>
        ) : null}
      </div>

      {m.layout === "heroi" ? (
        <div className={`${s.fotos} ${s.fotosHeroi}`}>
          <figure className={`${s.quadro} ${s.quadroHeroi} ${s.rvFoto}`} style={{ "--d": 1 } as React.CSSProperties}>
            <Quadro foto={m.fotos[0]} tamanhos="(max-width: 860px) 100vw, 55vw" prioridade={primeira} />
          </figure>
          <figure className={`${s.quadro} ${s.quadroInserto} ${s.rvFoto}`} style={{ "--d": 3 } as React.CSSProperties}>
            <Quadro foto={m.fotos[1]} tamanhos="(max-width: 860px) 34vw, 18vw" />
          </figure>
        </div>
      ) : (
        <div className={`${s.fotos} ${m.layout === "trio" ? s.fotosTrio : s.fotosDuo}`}>
          {m.fotos.map((f, i) => (
            <figure
              key={f.src}
              className={`${s.quadro} ${s.rvFoto}`}
              style={
                {
                  "--d": i + 1,
                  ...(m.layout === "duo" ? { aspectRatio: String(f.ratio), flexGrow: f.ratio } : {}),
                } as React.CSSProperties
              }
            >
              <Quadro foto={f} tamanhos={m.layout === "trio" ? "(max-width: 860px) 33vw, 20vw" : "(max-width: 860px) 50vw, 30vw"} />
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Roteiro ───────────────────────────────────────────────────────────── */

const lista = (id: string, nome: string, dados: (typeof LISTAS)[keyof typeof LISTAS], tema: Tema = "tinta"): Tela => ({
  id,
  secao: dados.secao,
  nome,
  tema,
  conteudo: () => <Lista dados={dados} />,
});

const TELAS: Tela[] = [
  {
    id: "abertura",
    secao: "Abertura",
    nome: "SOMMA Insider 2027",
    tema: "tinta",
    conteudo: () => (
      <div className={s.capa}>
        <div className={s.capaTexto}>
          <p className={`${s.rotulo} ${s.rv}`}>Confra 2026 · Alinhamento interno</p>
          <h1 className={`${s.capaTitulo} ${s.rv}`} style={{ "--d": 1 } as React.CSSProperties}>
            <span>Somma</span>
            <span>Insider</span>
            <span className={s.capaAno}>2027</span>
          </h1>
          <p className={`${s.capaLema} ${s.rv}`} style={{ "--d": 3 } as React.CSSProperties}>
            <span>Cultura.</span> <span>Compromisso.</span> <span>Experiência.</span>
          </p>
        </div>
        <div className={s.capaLado}>
          {/* Símbolo inteiro, sem recorte nem rotação, como pede o manual da marca. */}
          <div className={`${s.capaSimbolo} ${s.rvFoto}`} style={{ "--d": 2 } as React.CSSProperties}>
            <Image src="/ppt-confra-2026/simbolo-laranja.png" alt="" aria-hidden fill sizes="(max-width: 860px) 60vw, 40vw" priority />
          </div>
          <QrCapa />
        </div>
      </div>
    ),
  },
  {
    id: "retrospectiva",
    secao: "Retrospectiva 2026",
    nome: "O ano em que consolidamos a marca",
    tema: "papel",
    conteudo: () => (
      <div className={s.ano}>
        <div className={s.anoCabeca}>
          <Titulo>O ano em que consolidamos a marca.</Titulo>
          <Apoio>Marcos de 2026 relatados na reunião de 8 de dezembro.</Apoio>
        </div>
        <ol className={s.regua}>
          {LINHA_DO_ANO.map((m, i) => (
            <li
              key={m.mes}
              className={`${s.reguaMes} ${m.evento ? s.reguaCheio : ""} ${s.rv}`}
              style={{ "--d": 2 + i * 0.6, "--col": i + 1 } as React.CSSProperties}
              data-lado={i % 2 === 0 ? "cima" : "baixo"}
              data-fim={i === LINHA_DO_ANO.length - 1 ? "1" : undefined}
            >
              <span className={s.reguaRotulo}>{m.mes}</span>
              <span className={s.reguaPonto} aria-hidden />
              {m.evento ? <span className={s.reguaEvento}>{m.evento}</span> : null}
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  ...MOMENTOS.map(
    (m, i): Tela => ({
      id: `retro-${m.id}`,
      secao: "Retrospectiva 2026",
      nome: `${m.mes}: ${m.titulo}`,
      tema: "tinta",
      conteudo: () => <Retro m={m} primeira={i === 0} />,
    }),
  ),
  {
    id: "numeros",
    secao: "Retrospectiva 2026",
    nome: "2026 em números",
    tema: "laranja",
    conteudo: (visto) => (
      <div className={s.numeros}>
        <div className={s.anoCabeca}>
          <Titulo>2026 em números.</Titulo>
          <Apoio>Resultados relatados pela liderança na reunião de 8 de dezembro.</Apoio>
        </div>
        <dl className={s.numerosGrade}>
          {NUMEROS.map((n, i) => (
            <div key={n.rotulo} className={`${s.numero} ${s.rv}`} style={{ "--d": i + 2 } as React.CSSProperties}>
              <dd>
                <Contador valor={n.valor} ligado={visto} />
              </dd>
              <dt>{n.rotulo}</dt>
            </div>
          ))}
        </dl>
        <p className={`${s.nota} ${s.rv}`} style={{ "--d": 5 } as React.CSSProperties}>
          Julho: aniversário com Red Bull e Michelob. Novembro: Zerando a Praia com Red Bull e ações Michelob.
        </p>
      </div>
    ),
  },
  { id: "dados-checkins", secao: "", nome: "", tema: "tinta", conteudo: (visto) => <SlideCheckins visto={visto} /> },
  { id: "dados-base", secao: "", nome: "", tema: "papel", conteudo: (visto) => <SlideBase visto={visto} /> },
  { id: "dados-perfil", secao: "", nome: "", tema: "tinta", conteudo: (visto) => <SlidePerfil visto={visto} /> },
  { id: "dados-mapa", secao: "", nome: "", tema: "tinta", conteudo: (visto) => <SlideMapa visto={visto} /> },
  { id: "dados-encontros", secao: "", nome: "", tema: "papel", conteudo: () => <SlideEncontros /> },
  { id: "dados-frequencia", secao: "", nome: "", tema: "tinta", conteudo: (visto) => <SlideFrequencia visto={visto} /> },
  lista("direcao", "Uma nova fase do Somma", LISTAS.direcao),
  {
    id: "referencia",
    secao: "Cultura",
    nome: "Ser Insider é ser referência",
    tema: "papel",
    conteudo: () => (
      <div className={s.manifesto}>
        <Titulo grande>
          Ser Insider é
          <br className={s.quebra} />{" "}
          ser <em>referência.</em>
        </Titulo>
        <Apoio>Nossa postura diante dos membros define a experiência da comunidade.</Apoio>
      </div>
    ),
  },
  lista("presenca", "Presença e compromisso", LISTAS.presenca),
  lista("bora", "Insiders e a parceria BORA", LISTAS.bora),
  lista("postura", "Postura dentro da comunidade", LISTAS.postura),
  lista("presente", "O Insider precisa estar presente", LISTAS.presente),
  {
    id: "cracha",
    secao: CRACHA.secao,
    nome: "Crachá de STAFF obrigatório",
    tema: "papel",
    conteudo: () => (
      <div className={s.duas}>
        <div className={s.cabeca}>
          <Titulo>{CRACHA.titulo}</Titulo>
          <Apoio>{CRACHA.apoio}</Apoio>
          <ul className={s.onde}>
            {CRACHA.onde.map((o, i) => (
              <li key={o} className={s.rv} style={{ "--d": i + 2 } as React.CSSProperties}>
                {o}
              </li>
            ))}
          </ul>
        </div>
        <div className={`${s.crachaPalco} ${s.rvFoto}`} style={{ "--d": 2 } as React.CSSProperties} aria-hidden>
          <div className={s.cordao} />
          <div className={s.cracha}>
            <span className={s.crachaFuro} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-somma.svg" alt="" className={s.crachaLogo} />
            <span className={s.crachaStaff}>Staff</span>
            <span className={s.crachaInsider}>Insider</span>
          </div>
        </div>
      </div>
    ),
  },
  { id: "estrutura", secao: ESTRUTURA.secao, nome: "Uma estrutura clara para cada corre", tema: "tinta", conteudo: () => <Cartoes dados={ESTRUTURA} /> },
  lista("energia", "Mais energia. Mais conexão", LISTAS.energia),
  lista("regras", "Novas regras para os corres", LISTAS.regras),
  {
    id: "evento-pago",
    secao: EVENTO_PAGO.secao,
    nome: "Um evento pago por mês",
    tema: "papel",
    conteudo: () => (
      <div className={s.pago}>
        <div className={s.cabeca}>
          <Titulo>{EVENTO_PAGO.titulo}</Titulo>
          <Apoio>{EVENTO_PAGO.apoio}</Apoio>
          <dl className={s.pagoNumeros}>
            {EVENTO_PAGO.numeros.map((n, i) => (
              <div key={n.rotulo} className={s.rv} style={{ "--d": i + 2 } as React.CSSProperties}>
                <dd>{n.valor}</dd>
                <dt>{n.rotulo}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className={s.vagas}>
          {/* 100 vagas: 50 convidados (cheios) e 50 ingressos à venda (vazados). */}
          <div className={`${s.vagasGrade} ${s.rvFoto}`} style={{ "--d": 2 } as React.CSSProperties} aria-hidden>
            {Array.from({ length: 100 }, (_, i) => (
              <span key={i} className={i < 50 ? s.vagaCheia : s.vagaVazada} style={{ "--p": i } as React.CSSProperties} />
            ))}
          </div>
          <p className={`${s.vagasLegenda} ${s.rv}`} style={{ "--d": 4 } as React.CSSProperties}>
            <span>
              <i className={s.vagaCheia} /> 50 convidados
            </span>
            <span>
              <i className={s.vagaVazada} /> 50 ingressos à venda
            </span>
          </p>
          <p className={`${s.nota} ${s.rv}`} style={{ "--d": 5 } as React.CSSProperties}>
            {EVENTO_PAGO.nota}
          </p>
        </div>
      </div>
    ),
  },
  { id: "novas-experiencias", secao: NOVAS_EXPERIENCIAS.secao, nome: "Novas experiências", tema: "tinta", conteudo: () => <Cartoes dados={NOVAS_EXPERIENCIAS} /> },
  lista("noturno", "Corre noturno: operação enxuta", LISTAS.noturno),
  lista("seletivo", "Experiências com acesso seletivo", LISTAS.seletivo),
  {
    id: "loja",
    secao: LOJA.secao,
    nome: "Loja Somma: novo portfólio",
    tema: "papel",
    conteudo: () => (
      <div className={s.duas}>
        <div className={s.cabeca}>
          <Titulo>{LOJA.titulo}</Titulo>
          <Apoio>{LOJA.apoio}</Apoio>
          <ul className={s.notas}>
            {LOJA.notas.map((n, i) => (
              <li key={n} className={s.rv} style={{ "--d": i + 8 } as React.CSSProperties}>
                {n}
              </li>
            ))}
          </ul>
        </div>
        <ul className={s.produtos}>
          {LOJA.produtos.map((p, i) => (
            <li key={p} className={`${s.produto} ${s.rv}`} style={{ "--d": i + 2 } as React.CSSProperties}>
              <span className={s.itemNum}>{dois(i + 1)}</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  { id: "beneficio", secao: BENEFICIO.secao, nome: "Benefício exclusivo dos Insiders", tema: "tinta", conteudo: () => <Cartoes dados={BENEFICIO} /> },
  lista("parcerias", "Novas experiências com marcas", LISTAS.parcerias),
  lista("proximos", "O que ainda será definido", LISTAS.proximos, "papel"),
  {
    id: "encerramento",
    secao: "Encerramento",
    nome: "O Somma é feito por pessoas",
    tema: "foto",
    fundo: (
      <div className={s.fundo} aria-hidden>
        <Image src="/ppt-confra-2026/capa.jpg" alt="" fill sizes="100vw" quality={90} className={s.img} style={{ objectPosition: "50% 62%" }} />
      </div>
    ),
    conteudo: () => (
      <div className={s.manifesto}>
        <Titulo grande>
          O Somma é
          <br className={s.quebra} />{" "}
          feito por <em>pessoas.</em>
        </Titulo>
        <Apoio>O papel do Insider é fazer essa comunidade acontecer.</Apoio>
      </div>
    ),
  },
];


/* A ordem e os nomes vêm do roteiro (o mesmo que o controle lê); o visual, daqui. */
const VISUAL = new Map(TELAS.map((t) => [t.id, t]));
const SLIDES: Tela[] = ROTEIRO.map((p) => {
  const t = VISUAL.get(p.id);
  if (!t) throw new Error(`ppt-confra-2026: slide "${p.id}" está no roteiro e não tem visual.`);
  return { ...t, secao: p.secao, nome: p.nome };
});

/* ── Deck ──────────────────────────────────────────────────────────────── */

/** QR da capa para a plateia acompanhar pelo celular. Vazio na própria página de acompanhar. */
const QrDaPlateia = createContext<{ svg: string; url: string; linkControle?: string } | null>(null);

function QrCapa() {
  const q = useContext(QrDaPlateia);
  if (!q) return null;
  return (
    <aside className={`${s.qrCapa} ${s.rv}`} style={{ "--d": 4 } as React.CSSProperties} aria-label="Acompanhe pelo celular">
      <div className={s.qrCapaCodigo} dangerouslySetInnerHTML={{ __html: q.svg }} />
      <p>
        <strong>Acompanhe pelo celular</strong>
        Aponte a câmera para o QR e veja os slides no seu telefone.
      </p>
      {/* Só no celular de quem apresenta: atalho para o controle, que no computador fica na barra. */}
      {q.linkControle ? (
        <a className={s.capaControle} href={q.linkControle}>
          Abrir o controle da apresentação
        </a>
      ) : null}
    </aside>
  );
}

export interface DeckProps {
  /** Canal ao vivo. Com ele o deck é o telão e obedece ao controle do celular. */
  canal?: string | null;
  /** QR (SVG) e endereço do controle, mostrados na tela de início do telão. */
  qrControle?: string;
  urlControle?: string;
  /** Canal em que o telão repete o slide atual para quem acompanha pelo celular. */
  canalPlateia?: string | null;
  /** QR (SVG) e endereço da página de acompanhar, mostrados na capa. */
  qrPlateia?: string;
  urlPlateia?: string;
  /** Link direto do controle (com a chave): entra sem código. Só para copiar, nunca para mostrar na tela. */
  linkControle?: string;
  /** Começa na tela "Este computador é o telão" (rota /live). */
  preparo?: boolean;
}

/** Como esta tela aparece na lista de aparelhos do controle. */
function nomeDaTela(): string {
  if (typeof navigator === "undefined") return "Telão";
  return /Tizen|SMART-?TV|Web0S|webOS|BRAVIA|GoogleTV|Android TV|AFT/i.test(navigator.userAgent) ? "TV" : "Computador do telão";
}

export function Deck({ canal: canalDado = null, preparo = false, qrControle, urlControle, canalPlateia = null, qrPlateia, urlPlateia, linkControle }: DeckProps) {
  // Tela grande entra como telão sozinha. Celular só entra pela rota /live, para
  // quem folheia o deck no telefone não mexer na apresentação.
  const [canal, setCanal] = useState<string | null>(preparo ? canalDado : null);
  useEffect(() => {
    if (!window.matchMedia("(max-width: 860px), (max-aspect-ratio: 1 / 1)").matches) setCanal(canalDado);
  }, [canalDado]);
  const telao = Boolean(canal);
  const rolagem = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState(0);
  const [vistos, setVistos] = useState<ReadonlySet<number>>(() => new Set());
  const [pronto, setPronto] = useState(false);
  const [indice, setIndice] = useState(false);
  const [ocioso, setOcioso] = useState(false);
  const [iniciado, setIniciado] = useState(!preparo);
  /** Painel "Controle pelo celular", aberto pela barra no deck comum. */
  const [painelControle, setPainelControle] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const copiarLink = useCallback(async () => {
    if (!linkControle) return;
    try {
      await navigator.clipboard.writeText(linkControle);
    } catch {
      window.prompt("Copie o link do controle:", linkControle);
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2600);
  }, [linkControle]);
  /** Slide em que a apresentação está (ou para onde está indo). */
  const posRef = useRef(0);
  /** Destino de uma rolagem comandada; enquanto existe, a rolagem não vira comando. */
  const alvoRef = useRef<number | null>(null);
  const alvoRelogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const visivelRef = useRef(0);

  const vivo = useAoVivo({ canal, papel: "telao", nome: nomeDaTela(), total: TOTAL, canalPlateia: canal ? canalPlateia : null });
  const { estado, mudar, confirmar, espelhar } = vivo;
  const qrCapa = useMemo(
    () => (qrPlateia ? { svg: qrPlateia, url: urlPlateia ?? "", linkControle } : null),
    [qrPlateia, urlPlateia, linkControle],
  );

  /** Rola até o slide. `local` = pedido deste computador, que também avisa os outros aparelhos. */
  const irPara = useCallback(
    (i: number, o: { suave?: boolean; local?: boolean } = {}) => {
      const el = rolagem.current;
      if (!el) return;
      const alvo = Math.max(0, Math.min(TOTAL - 1, i));
      const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const vizinho = Math.abs(alvo - visivelRef.current) === 1;
      posRef.current = alvo;
      clearTimeout(alvoRelogio.current);
      if (alvo === visivelRef.current) {
        alvoRef.current = null;
      } else {
        alvoRef.current = alvo;
        alvoRelogio.current = setTimeout(() => (alvoRef.current = null), 1800);
        el.querySelector<HTMLElement>(`[data-i="${alvo}"]`)?.scrollIntoView({
          behavior: (o.suave ?? true) && vizinho && !semMovimento ? "smooth" : "auto",
          block: "start",
        });
      }
      if (o.local) mudar(() => ({ i: alvo }));
    },
    [mudar],
  );

  /* Slide visível: o que ocupa a maior parte da tela. Também volta ao slide do endereço (#12). */
  useEffect(() => {
    const el = rolagem.current;
    if (!el) return;

    const doEndereco = () => {
      const n = Number.parseInt(window.location.hash.slice(1), 10);
      if (n >= 1 && n <= TOTAL) irPara(n - 1, { suave: false, local: true });
    };
    doEndereco();
    window.addEventListener("hashchange", doEndereco);

    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.i);
          visivelRef.current = i;
          setAtivo(i);
          setVistos((antes) => (antes.has(i) ? antes : new Set(antes).add(i)));
          window.history.replaceState(null, "", `#${i + 1}`);
          if (alvoRef.current !== null) {
            // Rolagem comandada (teclado, controle): só interessa a chegada.
            if (i !== alvoRef.current) continue;
            alvoRef.current = null;
            clearTimeout(alvoRelogio.current);
            confirmar();
          } else if (i !== posRef.current) {
            // Rolagem feita à mão neste computador: vira comando para os outros.
            posRef.current = i;
            mudar(() => ({ i }));
          }
        }
      },
      { root: el, threshold: 0.55 },
    );
    el.querySelectorAll<HTMLElement>("[data-i]").forEach((sec) => obs.observe(sec));
    setPronto(true);
    return () => {
      obs.disconnect();
      window.removeEventListener("hashchange", doEndereco);
    };
  }, [irPara, mudar, confirmar]);

  /* Estado vindo do controle (ou de outro telão): vai ao slide e confirma o que desenhou. */
  useEffect(() => {
    // Quem acompanha pelo celular recebe a mudança na hora, venha ela do teclado ou do controle.
    espelhar();
    if (estado.i !== posRef.current) irPara(estado.i);
    else if (alvoRef.current === null) confirmar();
  }, [estado, irPara, confirmar, espelhar]);

  /* No telão as fotos carregam todas de uma vez, para não depender da rede no meio da fala. */
  useEffect(() => {
    if (!telao) return;
    rolagem.current?.querySelectorAll<HTMLImageElement>("img[loading='lazy']").forEach((img) => {
      img.loading = "eager";
    });
  }, [telao]);

  const telaCheia = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const alternarEspera = useCallback(
    (modo: "logo" | "preto" | "qr") => mudar((e) => ({ espera: e.espera === modo ? null : modo })),
    [mudar],
  );

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        setIndice(false);
        setPainelControle(false);
        mudar((x) => (x.espera ? { espera: null } : null));
        return;
      }
      if (e.key === "i" || e.key === "I") return setIndice((v) => !v);
      if (e.key === "f" || e.key === "F") return telaCheia();
      if (e.key === "b" || e.key === "B" || e.key === ".") return alternarEspera("preto");
      if (e.key === "l" || e.key === "L") return alternarEspera("logo");
      if ((e.key === "q" || e.key === "Q") && qrCapa) return alternarEspera("qr");
      if (indice) return;
      const i = posRef.current;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        irPara(i + 1, { local: true });
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        irPara(i - 1, { local: true });
      } else if (e.key === "Home") {
        e.preventDefault();
        irPara(0, { local: true });
      } else if (e.key === "End") {
        e.preventDefault();
        irPara(TOTAL - 1, { local: true });
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, irPara, telaCheia, alternarEspera, mudar, qrCapa]);

  /* Os controles somem depois de um tempo sem mexer o mouse, para não aparecer no telão. */
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    const acorda = () => {
      setOcioso(false);
      clearTimeout(relogio);
      relogio = setTimeout(() => setOcioso(true), 2600);
    };
    acorda();
    window.addEventListener("mousemove", acorda);
    return () => {
      clearTimeout(relogio);
      window.removeEventListener("mousemove", acorda);
    };
  }, []);

  const grupos = useMemo(() => {
    const g: { secao: string; telas: { i: number; nome: string }[] }[] = [];
    SLIDES.forEach((t, i) => {
      const ultimo = g[g.length - 1];
      if (ultimo && ultimo.secao === t.secao) ultimo.telas.push({ i, nome: t.nome });
      else g.push({ secao: t.secao, telas: [{ i, nome: t.nome }] });
    });
    return g;
  }, []);

  const controles = vivo.aparelhos.filter((a) => a.papel === "controle");
  const sinal =
    vivo.conexao === "ao-vivo" ? "Tempo real" : vivo.conexao === "conectando" ? "Conectando" : "Sem conexão";

  return (
    <QrDaPlateia.Provider value={qrCapa}>
    <div className={s.deck} data-pronto={pronto ? "1" : undefined}>
      <div ref={rolagem} className={s.rolagem}>
        {SLIDES.map((t, i) => (
          <section
            key={t.id}
            id={t.id}
            data-i={i}
            data-tema={t.tema}
            data-on={vistos.has(i) ? "1" : undefined}
            className={s.slide}
            aria-label={`${t.secao}: ${t.nome}`}
          >
            {t.fundo}
            <header className={s.topo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO[t.tema]} alt="SOMMA" className={s.logo} />
              <span className={s.topoSecao}>{t.secao}</span>
            </header>
            <div className={s.miolo}>{t.conteudo(vistos.has(i))}</div>
            <footer className={s.pe}>
              <span>Insider 2027 / Alinhamento interno</span>
              <span>
                {dois(i + 1)} <i>/ {dois(TOTAL)}</i>
              </span>
            </footer>
          </section>
        ))}
      </div>

      <div className={s.progresso} aria-hidden>
        <span style={{ transform: `scaleX(${(ativo + 1) / TOTAL})` }} />
      </div>

      {estado.espera === "qr" && qrCapa ? (
        <div className={s.espera} data-modo="qr" role="status" aria-label="QR para acompanhar pelo celular">
          <div className={s.qrGrande} dangerouslySetInnerHTML={{ __html: qrCapa.svg }} />
          <p className={s.qrGrandeTexto}>
            <strong>Acompanhe pelo celular</strong>
            Aponte a câmera para o QR. Você vê os slides no seu telefone, no ritmo da apresentação.
          </p>
        </div>
      ) : estado.espera && estado.espera !== "qr" ? (
        <div className={s.espera} data-modo={estado.espera} role="status" aria-label="Tela em espera">
          {estado.espera === "logo" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/logo-somma.svg" alt="SOMMA" />
          ) : null}
        </div>
      ) : null}

      <nav className={s.controles} data-ocioso={ocioso && !indice ? "1" : undefined} aria-label="Navegação da apresentação">
        <button type="button" onClick={() => irPara(posRef.current - 1, { local: true })} disabled={ativo === 0} aria-label="Slide anterior">
          ←
        </button>
        <button type="button" onClick={() => setIndice(true)} aria-label="Abrir índice">
          Índice
        </button>
        <button type="button" onClick={telaCheia} aria-label="Tela cheia">
          Tela cheia
        </button>
        {telao ? (
          <button type="button" onClick={() => setIniciado(false)} aria-label="Ver aparelhos e QR do controle" data-sinal={vivo.conexao}>
            <i className={s.sinal} /> {sinal} · {controles.length} {controles.length === 1 ? "controle" : "controles"}
          </button>
        ) : linkControle ? (
          <button type="button" onClick={() => setPainelControle(true)} aria-label="Controle pelo celular">
            Controle
          </button>
        ) : null}
        <button type="button" onClick={() => irPara(posRef.current + 1, { local: true })} disabled={ativo === TOTAL - 1} aria-label="Próximo slide">
          →
        </button>
      </nav>

      {indice ? (
        <div className={s.indice} role="dialog" aria-modal="true" aria-label="Índice da apresentação">
          <div className={s.indiceTopo}>
            <p className={s.rotulo}>Índice</p>
            <button type="button" onClick={() => setIndice(false)} autoFocus>
              Fechar
            </button>
          </div>
          <div className={s.indiceGrade}>
            {grupos.map((g) => (
              <section key={`${g.secao}-${g.telas[0].i}`}>
                <h3>{g.secao}</h3>
                <ul>
                  {g.telas.map((t) => (
                    <li key={t.i}>
                      <button
                        type="button"
                        aria-current={t.i === ativo ? "true" : undefined}
                        onClick={() => {
                          setIndice(false);
                          irPara(t.i, { suave: false, local: true });
                        }}
                      >
                        <span>{dois(t.i + 1)}</span>
                        {t.nome}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : null}

      {(telao && !iniciado) || painelControle ? (
        <div className={s.inicio} role="dialog" aria-modal="true" aria-label={telao ? "Preparar o telão" : "Controle pelo celular"}>
          <div className={s.inicioTexto}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-somma.svg" alt="SOMMA" className={s.inicioLogo} />
            {telao ? (
              <>
                <p className={s.rotulo}>Telão · SOMMA Insider 2027</p>
                <h2 className={s.inicioTitulo}>Esta tela é o telão.</h2>
                <p className={s.inicioApoio}>
                  Aponte a câmera do celular para o QR, digite o código de acesso e controle a apresentação pela mão. O teclado e
                  o passador de slides desta tela continuam funcionando, mesmo sem internet.
                </p>
                <ul className={s.inicioEstado}>
                  <li data-ok={vivo.conexao === "ao-vivo" ? "1" : undefined}>
                    <i className={s.sinal} /> {sinal}
                  </li>
                  <li data-ok={controles.length ? "1" : undefined}>
                    <i className={s.sinal} />{" "}
                    {controles.length
                      ? `${controles.length} ${controles.length === 1 ? "controle conectado" : "controles conectados"}`
                      : "Nenhum controle conectado"}
                  </li>
                </ul>
              </>
            ) : (
              <>
                <p className={s.rotulo}>Controle · SOMMA Insider 2027</p>
                <h2 className={s.inicioTitulo}>Controle pelo celular, de onde estiver.</h2>
                <p className={s.inicioApoio}>
                  Copie o link do controle e abra no seu celular: ele entra direto, sem código, e funciona em qualquer lugar com
                  internet. Para o celular comandar, esta tela precisa estar ligada como telão.
                </p>
              </>
            )}
            <div className={s.inicioAcoes}>
              {telao ? (
                <button
                  type="button"
                  className={s.inicioBotao}
                  autoFocus
                  onClick={() => {
                    setIniciado(true);
                    if (!document.fullscreenElement) telaCheia();
                  }}
                >
                  Iniciar telão em tela cheia
                </button>
              ) : (
                <button
                  type="button"
                  className={s.inicioBotao}
                  autoFocus
                  onClick={() => {
                    window.location.href = `/ppt-confra-2026/live#${posRef.current + 1}`;
                  }}
                >
                  Ligar o telão nesta tela
                </button>
              )}
              {linkControle ? (
                <button type="button" className={s.inicioSecundario} onClick={copiarLink}>
                  {copiado ? "Link copiado" : "Copiar link do controle"}
                </button>
              ) : null}
              {telao ? null : (
                <button type="button" className={s.inicioSecundario} onClick={() => setPainelControle(false)}>
                  Fechar
                </button>
              )}
            </div>
            <p className={s.inicioTeclas}>
              {linkControle ? "O link copiado entra sem código: guarde só com você. " : ""}
              {telao ? "→ avança · ← volta · Q QR da plateia · B tela preta · L logo · I índice · F tela cheia · Esc fecha" : ""}
            </p>
          </div>
          {qrControle ? (
            <div className={s.inicioQr}>
              <div className={s.qr} dangerouslySetInnerHTML={{ __html: qrControle }} />
              <p>{urlControle} · pede o código</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
    </QrDaPlateia.Provider>
  );
}

/* ── Plateia ───────────────────────────────────────────────────────────── */

/**
 * Página de quem acompanha pelo celular: só o slide em que o telão está.
 * Não há teclado, botão nem rolagem entre slides; dá para rolar dentro do
 * slide quando ele é mais alto que a tela, e mais nada.
 */
export function Plateia({ canal }: { canal: string }) {
  const { estado, conectado, aoVivo } = usePlateia(canal, TOTAL);
  const rolagem = useRef<HTMLDivElement>(null);
  const i = estado?.i ?? 0;
  const t = SLIDES[i];

  useEffect(() => {
    rolagem.current?.scrollTo({ top: 0 });
  }, [i]);

  return (
    <div className={`${s.deck} ${s.plateia}`} data-pronto="1">
      <div ref={rolagem} className={s.rolagem}>
        <section key={t.id} id={t.id} data-tema={t.tema} data-on="1" className={`${s.slide} ${s.plateiaSlide}`} aria-label={`${t.secao}: ${t.nome}`}>
          {t.fundo}
          <header className={s.topo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO[t.tema]} alt="SOMMA" className={s.logo} />
            <span className={s.topoSecao}>{t.secao}</span>
          </header>
          <div className={s.miolo}>{t.conteudo(true)}</div>
          <footer className={s.pe}>
            <span>Insider 2027 / Alinhamento interno</span>
            <span>
              {dois(i + 1)} <i>/ {dois(TOTAL)}</i>
            </span>
          </footer>
        </section>
      </div>

      {estado?.espera && estado.espera !== "qr" ? (
        <div className={s.espera} data-modo="logo" role="status" aria-label="Apresentação em pausa">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-somma.svg" alt="SOMMA" />
        </div>
      ) : null}

      <p className={s.plateiaAviso} data-ok={aoVivo ? "1" : undefined} role="status" aria-live="polite">
        <i /> {aoVivo ? "Ao vivo" : conectado ? "Aguardando a apresentação" : "Conectando"}
      </p>
    </div>
  );
}

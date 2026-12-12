"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import s from "./controle.module.css";
import { ROTEIRO, TOTAL } from "./_roteiro";
import { useAoVivo, type Estado } from "./_ao-vivo";

/* ══════════════════════════════════════════════════════════════════════════
   Controle da apresentação pelo celular (SOMMA Insider 2027).

   Três abas, como no controle da BORA Experience: Ao vivo (avançar, voltar,
   cola do slide, tempos), Slides (abrir qualquer slide no telão) e Mais
   (espera, cronômetro, aparelhos). O aviso no topo diz se o comando chegou:
   Enviando, No telão ou Não chegou.
   ══════════════════════════════════════════════════════════════════════════ */

type Aba = "ao-vivo" | "slides" | "mais";

const dois = (n: number) => String(n).padStart(2, "0");

function relogio(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h ? `${h}:` : ""}${h ? dois(m) : m}:${dois(t % 60)}`;
}

function nomeDoAparelho(): string {
  if (typeof navigator === "undefined") return "Controle";
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  return "Computador";
}

const vibra = (ms = 12) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

/** Botão que só age depois de segurar: para ações que não podem sair num esbarrão. */
function Segurar({
  onFeito,
  children,
  className = "",
  disabled,
  ms = 700,
}: {
  onFeito: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  ms?: number;
}) {
  const [segurando, setSegurando] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const solta = () => {
    clearTimeout(t.current);
    setSegurando(false);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button
      type="button"
      className={`${s.segurar} ${className}`}
      data-segurando={segurando ? "1" : undefined}
      style={{ "--ms": `${ms}ms` } as React.CSSProperties}
      disabled={disabled}
      onPointerDown={() => {
        setSegurando(true);
        t.current = setTimeout(() => {
          setSegurando(false);
          vibra(30);
          onFeito();
        }, ms);
      }}
      onPointerUp={solta}
      onPointerLeave={solta}
      onPointerCancel={solta}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onFeito();
        }
      }}
    >
      {children}
    </button>
  );
}

export function Controle({ canal }: { canal: string }) {
  const [nome, setNome] = useState("Controle");
  useEffect(() => setNome(nomeDoAparelho()), []);
  const { estado, mudar, conexao, aparelhos, envio, agora, telaoNoAr } = useAoVivo({
    canal,
    papel: "controle",
    nome,
    total: TOTAL,
  });

  const [aba, setAba] = useState<Aba>("ao-vivo");
  const [travado, setTravado] = useState(false);
  const [busca, setBusca] = useState("");
  const [telaLigada, setTelaLigada] = useState(false);

  /* Mantém a tela do celular acesa enquanto o controle está aberto. */
  useEffect(() => {
    type Trava = { release: () => Promise<void> };
    let trava: Trava | null = null;
    let vivo = true;
    const pede = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Trava> } }).wakeLock;
        if (!wl) return;
        trava = await wl.request("screen");
        if (vivo) setTelaLigada(true);
      } catch {
        if (vivo) setTelaLigada(false);
      }
    };
    void pede();
    document.addEventListener("visibilitychange", pede);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", pede);
      void trava?.release().catch(() => {});
    };
  }, []);

  const ir = useCallback(
    (para: (e: Estado) => number) => {
      vibra();
      mudar((e) => {
        const i = Math.max(0, Math.min(TOTAL - 1, para(e)));
        // Sair da espera ao navegar: quem avança quer mostrar o slide.
        return i === e.i && !e.espera ? null : { i, espera: null };
      });
    },
    [mudar],
  );
  const espera = useCallback(
    (modo: "logo" | "preto" | "qr") => {
      vibra();
      mudar((e) => ({ espera: e.espera === modo ? null : modo }));
    },
    [mudar],
  );

  const atual = ROTEIRO[estado.i];
  const proximo = ROTEIRO[estado.i + 1];
  const noSlide = agora - estado.desde;
  const total = estado.inicio ? agora - estado.inicio : null;

  const aviso =
    conexao !== "ao-vivo"
      ? { tom: "ruim", texto: conexao === "conectando" ? "Conectando…" : "Sem conexão. O telão segue pelo teclado." }
      : !telaoNoAr
        ? { tom: "alerta", texto: "Nenhuma tela ligada. Abra ou recarregue a apresentação na TV ou no computador." }
        : envio === "enviando"
          ? { tom: "neutro", texto: "Enviando…" }
          : envio === "falhou"
            ? { tom: "ruim", texto: "Não chegou. Toque de novo." }
            : envio === "no-telao"
              ? { tom: "bom", texto: "No telão" }
              : { tom: "bom", texto: "Telão em dia" };

  const grupos = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const g: { secao: string; itens: { i: number; nome: string }[] }[] = [];
    ROTEIRO.forEach((p, i) => {
      if (q && !`${p.nome} ${p.secao} ${p.pontos.join(" ")}`.toLowerCase().includes(q)) return;
      const ultimo = g[g.length - 1];
      if (ultimo && ultimo.secao === p.secao) ultimo.itens.push({ i, nome: p.nome });
      else g.push({ secao: p.secao, itens: [{ i, nome: p.nome }] });
    });
    return g;
  }, [busca]);

  const telaoes = aparelhos.filter((a) => a.papel === "telao");
  const controles = aparelhos.filter((a) => a.papel === "controle");

  return (
    <div className={s.app} data-travado={travado ? "1" : undefined}>
      <header className={s.topo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-somma.svg" alt="SOMMA" className={s.logo} />
        <span className={s.topoNome}>Controle</span>
        <button
          type="button"
          className={s.cadeado}
          aria-pressed={travado}
          onClick={() => {
            if (!travado) {
              vibra();
              setTravado(true);
              setAba("ao-vivo");
            }
          }}
          disabled={travado}
        >
          {travado ? "Travado" : "Travar"}
        </button>
      </header>

      <p className={s.aviso} data-tom={aviso.tom} role="status" aria-live="polite">
        <i /> {aviso.texto}
      </p>

      {travado ? (
        <Segurar className={s.faixaTrava} onFeito={() => setTravado(false)}>
          Controle travado: só Avançar e Voltar. Segure aqui para destravar.
        </Segurar>
      ) : null}

      <main className={s.miolo}>
        {aba === "ao-vivo" ? (
          <section className={s.aoVivo} aria-label="Ao vivo">
            {estado.espera ? (
              <button type="button" className={s.etiqueta} onClick={() => espera(estado.espera!)} disabled={travado}>
                {estado.espera === "logo" ? "Espera com a logo no telão" : estado.espera === "qr" ? "QR de acompanhar no telão" : "Tela preta no telão"} · toque
                para tirar
              </button>
            ) : null}

            <article className={s.slide}>
              <p className={s.slideNum}>
                <strong>{dois(estado.i + 1)}</strong> / {dois(TOTAL)} <span>{atual.secao}</span>
              </p>
              <h1 className={s.slideNome}>{atual.nome}</h1>
              {atual.apoio ? <p className={s.slideApoio}>{atual.apoio}</p> : null}
              <ul className={s.pontos}>
                {atual.pontos.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </article>

            <p className={s.aSeguir}>
              <span>A seguir</span> {proximo ? proximo.nome : "Fim da apresentação"}
            </p>

            <dl className={s.tempos}>
              <div>
                <dt>No slide</dt>
                <dd>{relogio(noSlide)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>
                  {total === null ? (
                    <button type="button" onClick={() => mudar(() => ({ inicio: Date.now() }))} disabled={travado}>
                      Iniciar
                    </button>
                  ) : (
                    relogio(total)
                  )}
                </dd>
              </div>
            </dl>

            <div className={s.atalhos}>
              <button type="button" aria-pressed={estado.espera === "logo"} onClick={() => espera("logo")} disabled={travado}>
                Espera
              </button>
              <button type="button" aria-pressed={estado.espera === "preto"} onClick={() => espera("preto")} disabled={travado}>
                Tela preta
              </button>
              <button type="button" aria-pressed={estado.espera === "qr"} onClick={() => espera("qr")} disabled={travado}>
                QR plateia
              </button>
              <Segurar onFeito={() => ir(() => 0)} disabled={travado}>
                Início
              </Segurar>
            </div>
          </section>
        ) : null}

        {aba === "slides" ? (
          <section className={s.slides} aria-label="Slides">
            <input
              type="search"
              className={s.busca}
              placeholder="Buscar slide ou assunto"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar slide"
            />
            {grupos.length === 0 ? <p className={s.vazio}>Nenhum slide com esse termo.</p> : null}
            {grupos.map((g) => (
              <div key={`${g.secao}-${g.itens[0].i}`} className={s.grupo}>
                <h2>{g.secao}</h2>
                <ul>
                  {g.itens.map((t) => (
                    <li key={t.i}>
                      <button
                        type="button"
                        aria-current={t.i === estado.i ? "true" : undefined}
                        onClick={() => {
                          ir(() => t.i);
                          setAba("ao-vivo");
                        }}
                      >
                        <span>{dois(t.i + 1)}</span>
                        {t.nome}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ) : null}

        {aba === "mais" ? (
          <section className={s.mais} aria-label="Mais">
            <div className={s.bloco}>
              <h2>Telão</h2>
              <div className={s.linhaBotoes}>
                <button type="button" aria-pressed={estado.espera === "logo"} onClick={() => espera("logo")}>
                  Espera com a logo
                </button>
                <button type="button" aria-pressed={estado.espera === "preto"} onClick={() => espera("preto")}>
                  Tela preta
                </button>
              </div>
              <p>
                Os slides continuam por baixo. Avançar ou voltar tira a espera. O atalho QR plateia mostra em tela cheia o QR para
                as pessoas acompanharem pelo celular.
              </p>
            </div>

            <div className={s.bloco}>
              <h2>Cronômetro</h2>
              <div className={s.linhaBotoes}>
                <button type="button" onClick={() => mudar(() => ({ inicio: Date.now() }))}>
                  {estado.inicio ? "Recomeçar do zero" : "Iniciar apresentação"}
                </button>
                <button type="button" onClick={() => mudar(() => ({ inicio: null }))} disabled={!estado.inicio}>
                  Parar
                </button>
              </div>
              <p>{total === null ? "Parado." : `Rodando há ${relogio(total)}.`} Só aparece nos controles, nunca no telão.</p>
            </div>

            <div className={s.bloco}>
              <h2>Aparelhos</h2>
              <ul className={s.aparelhos}>
                {telaoNoAr && telaoes.length ? (
                  telaoes.map((a) => (
                    <li key={a.id} data-ok="1">
                      <i /> {a.nome}
                    </li>
                  ))
                ) : (
                  <li data-ok={telaoNoAr ? "1" : undefined}>
                    <i /> {telaoNoAr ? "Telão" : "Telão desconectado"}
                  </li>
                )}
                {controles.map((a) => (
                  <li key={a.id} data-ok="1">
                    <i /> Controle · {a.nome}
                  </li>
                ))}
              </ul>
              <p>
                Controle reserva: abra este mesmo endereço em outro celular e digite o código de acesso. Os dois comandam por
                igual; se um cair, o outro continua.
              </p>
            </div>

            <div className={s.bloco}>
              <h2>Este celular</h2>
              <p>
                {telaLigada ? "A tela fica acesa enquanto o controle está aberto." : "Deixe o bloqueio automático desligado durante a apresentação."}{" "}
                No iPhone, use Compartilhar › Adicionar à Tela de Início para abrir como aplicativo.
              </p>
              <Segurar className={s.perigo} onFeito={() => mudar(() => ({ i: 0, espera: null, inicio: null }))}>
                Reiniciar a apresentação (segure)
              </Segurar>
            </div>
          </section>
        ) : null}
      </main>

      {aba === "ao-vivo" ? (
        <div className={s.passos}>
          <button type="button" className={s.voltar} onClick={() => ir((e) => e.i - 1)} disabled={estado.i === 0 && !estado.espera}>
            Voltar
          </button>
          <button type="button" className={s.avancar} onClick={() => ir((e) => e.i + 1)} disabled={estado.i === TOTAL - 1 && !estado.espera}>
            Avançar
          </button>
        </div>
      ) : null}

      <nav className={s.abas} aria-label="Seções do controle">
        {(
          [
            ["ao-vivo", "Ao vivo"],
            ["slides", "Slides"],
            ["mais", "Mais"],
          ] as const
        ).map(([id, rotulo]) => (
          <button key={id} type="button" aria-current={aba === id ? "page" : undefined} onClick={() => setAba(id)} disabled={travado && id !== "ao-vivo"}>
            {rotulo}
          </button>
        ))}
      </nav>
    </div>
  );
}

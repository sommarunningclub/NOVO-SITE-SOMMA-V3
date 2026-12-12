"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

/* ══════════════════════════════════════════════════════════════════════════
   Ligação ao vivo entre o telão e os controles (celulares).

   Mesmo desenho do controle da BORA Experience, sem banco: todos os aparelhos
   guardam o mesmo estado pequeno (slide, espera, cronômetro) e o trocam por um
   canal de tempo real do Supabase.

   • Cada mudança sobe a versão. Vale a versão mais alta; no empate, o aparelho
     de id maior. Assim dois toques simultâneos em "Avançar" avançam uma vez só
     e todos os aparelhos chegam ao mesmo estado.
   • Quem entra pergunta "quem tem o estado?" e os outros respondem. Telão
     recarregado volta ao slide certo enquanto houver um aparelho ligado.
   • O telão repete o estado a cada poucos segundos (batimento) e confirma o
     que desenhou. O controle só mostra "No telão" depois dessa confirmação.
   • O canal só carrega números (slide, versão). O nome do canal é um segredo
     entregue pelo servidor apenas a quem passou pelo código de acesso.
   ══════════════════════════════════════════════════════════════════════════ */

export type Papel = "telao" | "controle";
/** "qr" não é pausa: é o QR de acompanhar em tela cheia, por cima do slide. */
export type Espera = null | "logo" | "preto" | "qr";

export interface Estado {
  /** Versão: sobe a cada mudança. */
  v: number;
  /** Aparelho que fez a mudança (desempate). */
  por: string;
  /** Slide atual (índice). */
  i: number;
  espera: Espera;
  /** Início do cronômetro geral (ms) ou nulo se parado. */
  inicio: number | null;
  /** Quando o slide atual entrou (ms). */
  desde: number;
}

export type Conexao = "conectando" | "ao-vivo" | "offline";
export interface Aparelho {
  id: string;
  papel: Papel;
  nome: string;
}
export type Envio = "parado" | "enviando" | "no-telao" | "falhou";

type Mensagem =
  | { t: "e"; e: Estado; de: string; papel: Papel }
  | { t: "q"; de: string }
  | { t: "ok"; v: number; por: string; de: string };

const EVENTO = "c";
const BATIMENTO_MS = 2500;
const TELAO_SOME_MS = 7000;
const REENVIO_MS = 1100;
const TENTATIVAS = 4;

const maisNovo = (a: Estado, b: Estado) => a.v > b.v || (a.v === b.v && a.por > b.por);

function idDoAparelho(): string {
  try {
    const K = "ppt-confra-aparelho";
    let id = sessionStorage.getItem(K);
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(K, id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
}

function estadoValido(e: unknown, total: number): e is Estado {
  if (!e || typeof e !== "object") return false;
  const x = e as Record<string, unknown>;
  return (
    Number.isInteger(x.v) &&
    typeof x.por === "string" &&
    Number.isInteger(x.i) &&
    (x.i as number) >= 0 &&
    (x.i as number) < total &&
    (x.espera === null || x.espera === "logo" || x.espera === "preto" || x.espera === "qr") &&
    (x.inicio === null || typeof x.inicio === "number") &&
    typeof x.desde === "number"
  );
}

export function useAoVivo(opts: {
  canal: string | null;
  papel: Papel;
  nome: string;
  total: number;
  slideInicial?: number;
  /** Só no telão: canal em que ele repete o slide atual para quem acompanha pelo celular. */
  canalPlateia?: string | null;
}) {
  const { canal, papel, total } = opts;
  const canalPlateia = papel === "telao" ? (opts.canalPlateia ?? null) : null;
  const plateiaRef = useRef<{ ch: RealtimeChannel; pronto: boolean } | null>(null);
  // O nome pode chegar um instante depois (o celular descobre qual é); não vale reconectar por isso.
  const nomeRef = useRef(opts.nome);
  nomeRef.current = opts.nome;
  const meuId = useRef("");
  const [estado, setEstado] = useState<Estado>(() => ({
    v: 0,
    por: "",
    i: opts.slideInicial ?? 0,
    espera: null,
    inicio: null,
    desde: Date.now(),
  }));
  const estadoRef = useRef(estado);
  const [conexao, setConexao] = useState<Conexao>(canal ? "conectando" : "offline");
  const [aparelhos, setAparelhos] = useState<Aparelho[]>([]);
  const [telaoVisto, setTelaoVisto] = useState(0);
  const [envio, setEnvio] = useState<Envio>("parado");
  const [rodada, setRodada] = useState(0);
  const canalRef = useRef<RealtimeChannel | null>(null);
  const prontoRef = useRef(false);
  const pendente = useRef<{ v: number; por: string; relogio?: ReturnType<typeof setTimeout> } | null>(null);
  const vistos = useRef(new Set<string>());

  const enviar = useCallback((m: Mensagem) => {
    const ch = canalRef.current;
    if (!ch || !prontoRef.current) return false;
    void ch.send({ type: "broadcast", event: EVENTO, payload: m });
    return true;
  }, []);

  const anunciar = useCallback(
    () => enviar({ t: "e", e: estadoRef.current, de: meuId.current, papel }),
    [enviar, papel],
  );

  /** Repete o estado atual no canal da plateia (só o telão tem esse canal). */
  const espelhar = useCallback(() => {
    const p = plateiaRef.current;
    if (!p?.pronto) return;
    const m: Mensagem = { t: "e", e: estadoRef.current, de: meuId.current, papel: "telao" };
    void p.ch.send({ type: "broadcast", event: EVENTO, payload: m });
  }, []);

  /** Aplica um estado vindo de fora, se for mais novo que o meu. */
  const adotar = useCallback((novo: Estado) => {
    if (!maisNovo(novo, estadoRef.current)) return false;
    estadoRef.current = novo;
    setEstado(novo);
    return true;
  }, []);

  /** Mudança feita neste aparelho: aplica na hora e avisa os outros. */
  const mudar = useCallback(
    (fn: (e: Estado) => Partial<Pick<Estado, "i" | "espera" | "inicio">> | null) => {
      const atual = estadoRef.current;
      const parte = fn(atual);
      if (!parte) return;
      const agora = Date.now();
      const novo: Estado = {
        ...atual,
        ...parte,
        v: atual.v + 1,
        por: meuId.current,
        desde: parte.i !== undefined && parte.i !== atual.i ? agora : atual.desde,
      };
      if (novo.i === atual.i && novo.espera === atual.espera && novo.inicio === atual.inicio) return;
      estadoRef.current = novo;
      setEstado(novo);
      const foi = anunciar();
      if (papel !== "controle") return;

      // O controle espera a confirmação do telão e reenvia se ela não vier.
      clearTimeout(pendente.current?.relogio);
      if (!foi) {
        pendente.current = null;
        setEnvio("falhou");
        return;
      }
      const p = { v: novo.v, por: novo.por } as NonNullable<typeof pendente.current>;
      pendente.current = p;
      setEnvio("enviando");
      let tentativa = 1;
      const repetir = () => {
        if (pendente.current !== p) return;
        if (tentativa >= TENTATIVAS) {
          pendente.current = null;
          setEnvio("falhou");
          return;
        }
        tentativa += 1;
        anunciar();
        p.relogio = setTimeout(repetir, REENVIO_MS);
      };
      p.relogio = setTimeout(repetir, REENVIO_MS);
    },
    [anunciar, papel],
  );

  /** O telão chama depois de desenhar o estado: é o "No telão" do controle. */
  const confirmar = useCallback(() => {
    const e = estadoRef.current;
    const chave = `${e.v}:${e.por}`;
    if (papel !== "telao" || vistos.current.has(chave)) return;
    if (enviar({ t: "ok", v: e.v, por: e.por, de: meuId.current })) vistos.current.add(chave);
  }, [enviar, papel]);

  useEffect(() => {
    if (!canal) return;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !chave) {
      setConexao("offline");
      return;
    }
    meuId.current ||= idDoAparelho();
    let fechado = false;
    let limpar = () => {};

    void (async () => {
      const { createClient } = await import("@supabase/supabase-js");
      if (fechado) return;
      const cliente = createClient(url, chave, {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: { params: { eventsPerSecond: 20 } },
      });
      const ch = cliente.channel(canal, { config: { broadcast: { self: false }, presence: { key: meuId.current } } });
      canalRef.current = ch;

      // Canal da plateia: o telão só fala nele (e responde quando alguém acaba de chegar).
      let chPlateia: RealtimeChannel | null = null;
      if (canalPlateia) {
        const cp = cliente.channel(canalPlateia, { config: { broadcast: { self: false } } });
        chPlateia = cp;
        const ref = { ch: cp, pronto: false };
        plateiaRef.current = ref;
        cp.on("broadcast", { event: EVENTO }, ({ payload }) => {
          if ((payload as Mensagem | null)?.t === "q") espelhar();
        });
        cp.subscribe((status) => {
          ref.pronto = status === "SUBSCRIBED";
          if (ref.pronto) espelhar();
        });
      }

      const confirmou = (v: number, por: string) => {
        const p = pendente.current;
        if (!p || v < p.v || (v === p.v && por !== p.por)) return;
        clearTimeout(p.relogio);
        pendente.current = null;
        setEnvio("no-telao");
      };

      ch.on("broadcast", { event: EVENTO }, ({ payload }) => {
        const m = payload as Mensagem;
        if (!m || typeof m !== "object") return;
        if (m.t === "q") {
          anunciar();
        } else if (m.t === "e" && estadoValido(m.e, total)) {
          const era = estadoRef.current;
          const igual = era.v === m.e.v && era.por === m.e.por;
          if (m.papel === "telao") {
            setTelaoVisto(Date.now());
            // O batimento do telão também vale como confirmação, se o "ok" se perdeu.
            if (igual) confirmou(m.e.v, m.e.por);
          }
          if (adotar(m.e)) return;
          if (maisNovo(era, m.e) && m.papel === "telao") {
            // O telão ficou para trás (acabou de recarregar): devolve o estado atual.
            anunciar();
          } else if (igual && papel === "telao" && m.papel === "controle") {
            // O controle repetiu o comando porque não ouviu a confirmação: confirma de novo.
            enviar({ t: "ok", v: era.v, por: era.por, de: meuId.current });
          }
        } else if (m.t === "ok") {
          setTelaoVisto(Date.now());
          confirmou(m.v, m.por);
        }
      });

      ch.on("presence", { event: "sync" }, () => {
        const lista: Aparelho[] = [];
        for (const [id, metas] of Object.entries(ch.presenceState<{ papel: Papel; nome: string }>())) {
          const m = metas[0];
          if (m) lista.push({ id, papel: m.papel, nome: m.nome });
        }
        lista.sort((a, b) => (a.papel === b.papel ? a.nome.localeCompare(b.nome) : a.papel === "telao" ? -1 : 1));
        setAparelhos(lista);
      });

      ch.subscribe((status) => {
        if (fechado) return;
        if (status === "SUBSCRIBED") {
          prontoRef.current = true;
          setConexao("ao-vivo");
          void ch.track({ papel, nome: nomeRef.current });
          enviar({ t: "q", de: meuId.current });
          anunciar();
        } else {
          prontoRef.current = false;
          setConexao(status === "CLOSED" ? "offline" : "conectando");
        }
      });

      const batimento =
        papel === "telao"
          ? setInterval(() => {
              anunciar();
              espelhar();
            }, BATIMENTO_MS)
          : undefined;

      // Voltou a aba, a rede ou o celular foi desbloqueado: confere a ligação e pede o estado.
      let relogio: ReturnType<typeof setTimeout>;
      const acordar = () => {
        if (document.visibilityState !== "visible") return;
        if (prontoRef.current) enviar({ t: "q", de: meuId.current });
        clearTimeout(relogio);
        relogio = setTimeout(() => {
          if (!fechado && !prontoRef.current) setRodada((r) => r + 1);
        }, 4000);
      };
      const caiu = () => {
        prontoRef.current = false;
        setConexao("offline");
      };
      document.addEventListener("visibilitychange", acordar);
      window.addEventListener("online", acordar);
      window.addEventListener("offline", caiu);

      limpar = () => {
        clearInterval(batimento);
        clearTimeout(relogio);
        document.removeEventListener("visibilitychange", acordar);
        window.removeEventListener("online", acordar);
        window.removeEventListener("offline", caiu);
        prontoRef.current = false;
        canalRef.current = null;
        void cliente.removeChannel(ch);
        if (chPlateia) void cliente.removeChannel(chPlateia);
        plateiaRef.current = null;
      };
      if (fechado) limpar();
    })();

    return () => {
      fechado = true;
      limpar();
    };
  }, [canal, canalPlateia, papel, total, rodada, adotar, anunciar, enviar, espelhar]);

  // Relógio leve: o telão "some" quando para de dar sinal.
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return {
    estado,
    mudar,
    confirmar,
    espelhar,
    conexao,
    aparelhos,
    envio,
    agora,
    telaoNoAr: conexao === "ao-vivo" && telaoVisto > 0 && agora - telaoVisto < TELAO_SOME_MS,
  };
}

/* ── Plateia ───────────────────────────────────────────────────────────── */

/**
 * Quem acompanha pelo celular: só escuta o canal da plateia e mostra o slide
 * que o telão anunciou por último. Não manda estado nenhum; a única mensagem
 * que envia é "acabei de chegar", para o telão repetir onde está.
 */
export function usePlateia(canal: string, total: number) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [conectado, setConectado] = useState(false);
  const [visto, setVisto] = useState(0);
  const [agora, setAgora] = useState(() => Date.now());
  const [rodada, setRodada] = useState(0);
  const ultimo = useRef<{ e: Estado; t: number } | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !chave) return;
    let fechado = false;
    let limpar = () => {};

    void (async () => {
      const { createClient } = await import("@supabase/supabase-js");
      if (fechado) return;
      const cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
      const ch = cliente.channel(canal, { config: { broadcast: { self: false } } });
      let pronto = false;
      const cheguei = () => {
        if (pronto) void ch.send({ type: "broadcast", event: EVENTO, payload: { t: "q", de: "plateia" } });
      };
      ch.on("broadcast", { event: EVENTO }, ({ payload }) => {
        const m = payload as Mensagem;
        if (m?.t !== "e" || m.papel !== "telao" || !estadoValido(m.e, total)) return;
        const t = Date.now();
        setVisto(t);
        // Pode haver mais de uma tela ligada: vale o estado mais novo. Um mais velho só
        // entra se o que eu tinha parou de chegar (a apresentação recomeçou do zero).
        const u = ultimo.current;
        const igual = !!u && u.e.v === m.e.v && u.e.por === m.e.por;
        if (igual) {
          u.t = t;
        } else if (!u || maisNovo(m.e, u.e) || t - u.t > TELAO_SOME_MS) {
          ultimo.current = { e: m.e, t };
          setEstado(m.e);
        }
      });
      ch.subscribe((status) => {
        if (fechado) return;
        pronto = status === "SUBSCRIBED";
        setConectado(pronto);
        cheguei();
      });

      // Celular desbloqueado ou rede de volta: pede o slide atual e, se a ligação morreu, refaz.
      let relogio: ReturnType<typeof setTimeout>;
      const acordar = () => {
        if (document.visibilityState !== "visible") return;
        cheguei();
        clearTimeout(relogio);
        relogio = setTimeout(() => {
          if (!fechado && !pronto) setRodada((r) => r + 1);
        }, 4000);
      };
      document.addEventListener("visibilitychange", acordar);
      window.addEventListener("online", acordar);
      limpar = () => {
        clearTimeout(relogio);
        document.removeEventListener("visibilitychange", acordar);
        window.removeEventListener("online", acordar);
        void cliente.removeChannel(ch);
      };
      if (fechado) limpar();
    })();

    return () => {
      fechado = true;
      limpar();
      setConectado(false);
    };
  }, [canal, total, rodada]);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return { estado, conectado, aoVivo: conectado && visto > 0 && agora - visto < TELAO_SOME_MS };
}

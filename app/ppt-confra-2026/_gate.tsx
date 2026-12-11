"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LARANJA = "#FF2C03";
const DIGITOS = 6;
const DISPLAY = { fontFamily: "var(--font-cf-display), sans-serif", fontStretch: "125%" } as const;
const MONO = { fontFamily: "var(--font-cf-mono), ui-monospace, monospace" } as const;

/**
 * Tela de acesso da apresentação da Confra 2026.
 *
 * Mesma mecânica dos outros decks: 6 dígitos, verificação no servidor e
 * cookie assinado próprio desta rota. Os slides só são enviados ao navegador
 * depois do código certo.
 */
export function Gate() {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);

  const enviar = useCallback(
    async (valor: string) => {
      if (valor.length !== DIGITOS || enviando) return;
      setEnviando(true);
      setErro(false);
      try {
        const r = await fetch("/api/ppt-confra-2026/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codigo: valor }),
        });
        if (r.ok) {
          window.location.reload();
          return;
        }
        setErro(true);
        setCodigo("");
        input.current?.focus();
      } catch {
        setErro(true);
      } finally {
        setEnviando(false);
      }
    },
    [enviando],
  );

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, "").slice(0, DIGITOS);
    setCodigo(v);
    setErro(false);
    if (v.length === DIGITOS) void enviar(v);
  };

  const cells = Array.from({ length: DIGITOS }, (_, i) => codigo[i] ?? "");
  const ativo = Math.min(codigo.length, DIGITOS - 1);

  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-[#141414] px-5 py-16 text-[#F7F7F7]">
      <div className="w-full max-w-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-somma.svg" alt="SOMMA" className="h-7 w-auto" />

        <p className="mt-12 text-[11px] font-medium uppercase tracking-[0.18em]" style={{ ...MONO, color: LARANJA }}>
          Confra 2026 · Alinhamento interno
        </p>
        <h1 className="mt-4 text-5xl font-black lowercase leading-[0.86] tracking-[-0.04em] sm:text-6xl" style={DISPLAY}>
          somma
          <br />
          insider
          <br />
          <span style={{ color: LARANJA }}>2027</span>
        </h1>
        <p className="mt-7 text-[15px] leading-relaxed text-[#F7F7F7]/65">
          Material interno dos Insiders. Informe o código de acesso para abrir a apresentação.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void enviar(codigo);
          }}
          className="mt-9"
        >
          <label htmlFor="codigo" className="sr-only">
            Código de acesso de {DIGITOS} dígitos
          </label>
          <div className="relative">
            <input
              ref={input}
              id="codigo"
              name="codigo"
              value={codigo}
              onChange={onChange}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={DIGITOS}
              aria-invalid={erro}
              aria-describedby={erro ? "codigo-erro" : undefined}
              disabled={enviando}
              className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
            <div className="pointer-events-none flex gap-2 rounded-xl peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[#FF2C03] sm:gap-3">
              {cells.map((d, i) => {
                const focado = codigo.length < DIGITOS && i === ativo;
                return (
                  <span
                    key={i}
                    className="flex h-14 flex-1 items-center justify-center rounded-xl border text-2xl font-bold tabular-nums transition-colors sm:h-16 sm:text-3xl"
                    style={{
                      ...DISPLAY,
                      borderColor: erro ? LARANJA : d || focado ? "rgba(247,247,247,0.6)" : "rgba(247,247,247,0.18)",
                      backgroundColor: erro ? `${LARANJA}1F` : "rgba(247,247,247,0.04)",
                    }}
                  >
                    {d || (focado ? <span className="h-5 w-px animate-pulse bg-[#F7F7F7]/60" /> : "")}
                  </span>
                );
              })}
            </div>
          </div>

          <p
            id="codigo-erro"
            role="status"
            aria-live="polite"
            className="mt-4 h-5 text-sm"
            style={{ color: erro ? LARANJA : "transparent" }}
          >
            {erro ? "Código incorreto. Tente de novo." : "."}
          </p>

          <button
            type="submit"
            disabled={codigo.length !== DIGITOS || enviando}
            className="mt-2 w-full rounded-xl py-4 text-xs font-bold uppercase tracking-[0.18em] text-[#141414] transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-35"
            style={{ ...MONO, backgroundColor: LARANJA }}
          >
            {enviando ? "Verificando..." : "Abrir apresentação"}
          </button>
        </form>

        <p className="mt-10 text-[11px] uppercase tracking-[0.16em] text-[#F7F7F7]/30" style={MONO}>
          SOMMA Club · Brasília, DF
        </p>
      </div>
    </main>
  );
}

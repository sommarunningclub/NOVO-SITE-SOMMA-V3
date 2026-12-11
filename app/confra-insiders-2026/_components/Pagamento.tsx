"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { CONFRA, reais } from "@/lib/confra-insiders/config";

/** Espelho do ResumoPagamento do servidor (lib/confra-insiders/pagamento.ts). */
export type ResumoPagamento = {
  valorPorPessoa: number;
  valorOpen: number;
  pessoas: number;
  pagas: number;
  falta: number;
  open: number;
  openPagas: number;
  faltaOpen: number;
  valorFalta: number;
  valorPago: number;
  pix: {
    valor: number;
    pessoas: number;
    open: number;
    payload: string;
    imagem: string;
  } | null;
  recusa: string | null;
  formasPagas: ("PIX" | "CREDIT_CARD")[];
  pagoEm: string | null;
  cartaoEmAnalise: boolean;
};

const LARANJA = "#FF4800";
const so = (v: string) => v.replace(/\D/g, "");

const mascaraCartao = (v: string) =>
  so(v)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
const mascaraValidade = (v: string) => {
  const d = so(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const mascaraCpf = (v: string) =>
  so(v)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
const mascaraCep = (v: string) =>
  so(v)
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, "$1-$2");

const campo =
  "h-13 w-full rounded-[14px] border border-white/15 bg-black px-4 py-3 text-[17px] outline-none placeholder:text-white/25 focus:border-[#FF4800]";

export function Pagamento({
  cpf,
  nome,
  convidado,
  pagamento,
  emailMascarado,
  onAtualizar,
  onPular,
  onVoltar,
}: {
  cpf: string;
  nome: string;
  convidado: string | null;
  pagamento: ResumoPagamento;
  emailMascarado: string | null;
  onAtualizar: (p: ResumoPagamento) => void;
  /** Presença já está salva: pula a contribuição e volta ao resumo. */
  onPular: () => void;
  onVoltar: () => void;
}) {
  const [forma, setForma] = useState<"pix" | "cartao">("pix");
  const [email, setEmail] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(pagamento.recusa ?? "");
  const [copiado, setCopiado] = useState(false);
  const [cartao, setCartao] = useState({
    nome: "",
    numero: "",
    validade: "",
    cvv: "",
    cpf: mascaraCpf(cpf),
    cep: "",
    numeroEndereco: "",
  });

  const atualizar = useRef(onAtualizar);
  atualizar.current = onAtualizar;

  const chamar = useCallback(
    async (acao: string, extra: object = {}, silencioso = false) => {
      if (!silencioso) {
        setCarregando(true);
        setErro("");
      }
      try {
        const r = await fetch("/api/confra-insiders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cpf, acao, ...extra }),
        });
        const d = await r.json().catch(() => ({}));
        if (d?.pagamento) atualizar.current(d.pagamento);
        if (!r.ok && !silencioso)
          setErro(d.error || "Algo deu errado. Tente de novo.");
        return r.ok;
      } catch {
        if (!silencioso) setErro("Sem conexão. Tente de novo.");
        return false;
      } finally {
        if (!silencioso) setCarregando(false);
      }
    },
    [cpf],
  );

  // Com o Pix na tela (ou cartão em análise), confere o pagamento a cada 5
  // segundos e quando a pessoa volta para a aba.
  const temPix = !!pagamento.pix || pagamento.cartaoEmAnalise;
  useEffect(() => {
    if (!temPix) return;
    const conferir = () => {
      if (document.visibilityState === "visible") chamar("status", {}, true);
    };
    const t = setInterval(conferir, 5000);
    document.addEventListener("visibilitychange", conferir);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, [temPix, chamar]);

  const precisaEmail = !emailMascarado;
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function gerarPix() {
    if (precisaEmail && email && !emailValido)
      return setErro("Confira o e-mail.");
    await chamar("pix", { email });
  }

  async function pagarCartao(e: React.FormEvent) {
    e.preventDefault();
    if (precisaEmail && !emailValido)
      return setErro("Informe um e-mail para receber o comprovante.");
    if (cartao.nome.trim().split(/\s+/).length < 2)
      return setErro("Escreva o nome como está no cartão.");
    if (so(cartao.numero).length < 13)
      return setErro("Confira o número do cartão.");
    if (so(cartao.validade).length !== 4)
      return setErro("Confira a validade (MM/AA).");
    if (so(cartao.cvv).length < 3)
      return setErro("Confira o código de segurança.");
    if (so(cartao.cpf).length !== 11)
      return setErro("Confira o CPF do titular do cartão.");
    if (so(cartao.cep).length !== 8)
      return setErro("Confira o CEP do titular.");
    if (!cartao.numeroEndereco.trim())
      return setErro("Informe o número do endereço do titular.");
    await chamar("cartao", { email, cartao });
  }

  async function copiar() {
    if (!pagamento.pix) return;
    try {
      await navigator.clipboard.writeText(pagamento.pix.payload);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setErro("Não deu para copiar. Selecione o código e copie.");
    }
  }

  const jaPagou = pagamento.valorPago > 0;
  const itens = [
    pagamento.falta
      ? `${pagamento.falta} × entrada ${reais(pagamento.valorPorPessoa)}`
      : "",
    pagamento.faltaOpen
      ? `${pagamento.faltaOpen} × open ${reais(pagamento.valorOpen)}`
      : "",
  ]
    .filter(Boolean)
    .join(" + ");

  return (
    <div>
      <p
        className="text-[13px] font-bold uppercase tracking-[0.3em]"
        style={{ color: LARANJA }}
      >
        Contribuição opcional
      </p>
      <h2 className="mt-3 text-[32px] font-black leading-none tracking-[-0.04em]">
        {jaPagou ? `Quer completar, ${nome}?` : `Quer contribuir, ${nome}?`}
      </h2>
      <p className="mt-3 text-[15px] leading-snug text-white/65">
        Sua presença já está confirmada. O valor ajuda na alimentação do dia e
        é opcional.
      </p>

      <dl className="mt-6 divide-y divide-white/10 rounded-[18px] border border-white/10">
        <div className="flex items-start justify-between gap-4 px-5 py-4">
          <dt className="text-[13px] uppercase tracking-[0.12em] text-white/45">
            Quem vai
          </dt>
          <dd className="text-right text-[15px] font-semibold">
            {convidado ? `Você + ${convidado}` : "Só você"}
          </dd>
        </div>
        {pagamento.open > 0 ? (
          <div className="flex items-start justify-between gap-4 px-5 py-4">
            <dt className="text-[13px] uppercase tracking-[0.12em] text-white/45">
              Open de cerveja
            </dt>
            <dd className="text-right text-[15px] font-semibold">
              {pagamento.open > 1 ? "Para vocês dois" : "Para você"}
            </dd>
          </div>
        ) : null}
        {jaPagou ? (
          <div className="flex items-start justify-between gap-4 px-5 py-4">
            <dt className="text-[13px] uppercase tracking-[0.12em] text-white/45">
              Já pago
            </dt>
            <dd className="text-right text-[15px] font-semibold">
              {reais(pagamento.valorPago)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <dt className="text-[13px] uppercase tracking-[0.12em] text-white/45">
            A pagar
            <span className="mt-0.5 block normal-case tracking-normal text-white/40">
              {itens}
            </span>
          </dt>
          <dd className="text-[28px] font-black tabular-nums">
            {reais(pagamento.valorFalta)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 px-1 text-[14px] leading-snug text-white/60">
        {CONFRA.valorPara}
      </p>

      {pagamento.cartaoEmAnalise ? (
        <p className="mt-6 flex items-start gap-3 rounded-[16px] border border-white/10 bg-black/40 px-5 py-4 text-[15px] leading-snug text-white/75">
          <Loader2
            className="mt-0.5 h-5 w-5 shrink-0 animate-spin"
            style={{ color: LARANJA }}
          />
          Seu pagamento no cartão está em análise no banco. Assim que for
          aprovado, esta página atualiza e a confirmação chega por e-mail.
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2" role="tablist">
            {(
              [
                { id: "pix", rotulo: "Pix", Icone: QrCode },
                {
                  id: "cartao",
                  rotulo: "Cartão",
                  Icone: CreditCard,
                },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={forma === o.id}
                onClick={() => {
                  setForma(o.id);
                  setErro("");
                }}
                className={`flex min-h-14 items-center justify-center gap-2 rounded-[14px] border px-3 py-3 text-[15px] font-semibold transition-colors ${
                  forma === o.id
                    ? "border-[#FF4800] bg-[#FF4800] text-black"
                    : "border-white/15 text-white/80"
                }`}
              >
                <o.Icone className="h-5 w-5" /> {o.rotulo}
              </button>
            ))}
          </div>

          {precisaEmail && (
            <div className="mt-5">
              <label
                htmlFor="email"
                className="block text-[14px] text-white/60"
              >
                E-mail para receber o comprovante
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value.slice(0, 120))}
                placeholder="voce@email.com"
                className={`mt-2 ${campo}`}
              />
            </div>
          )}

          {forma === "pix" && (
            <motion.div
              key="pix"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              {pagamento.pix ? (
                <div className="flex flex-col items-center text-center">
                  {pagamento.pix.imagem ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`data:image/png;base64,${pagamento.pix.imagem}`}
                      alt="QR Code do Pix"
                      className="h-56 w-56 rounded-[18px] bg-white p-3"
                    />
                  ) : null}
                  <p className="mt-5 text-[15px] text-white/70">
                    Escaneie o QR Code ou use o Pix copia e cola.
                  </p>
                  <div className="mt-3 w-full break-all rounded-[14px] border border-white/10 bg-black px-4 py-3 text-left font-mono text-[12px] leading-relaxed text-white/60">
                    {pagamento.pix.payload}
                  </div>
                  <button
                    type="button"
                    onClick={copiar}
                    className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-[16px] text-[17px] font-bold text-black"
                    style={{ background: LARANJA }}
                  >
                    {copiado ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Copy className="h-5 w-5" />
                    )}
                    {copiado ? "Código copiado" : "Copiar código Pix"}
                  </button>
                  <p className="mt-5 flex items-center gap-2 text-[14px] text-white/60">
                    <Loader2 className="h-4 w-4 animate-spin" /> Aguardando o
                    pagamento. A página atualiza sozinha.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={gerarPix}
                  disabled={carregando}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-[16px] text-[17px] font-bold text-black disabled:opacity-60"
                  style={{ background: LARANJA }}
                >
                  {carregando ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>Gerar Pix de {reais(pagamento.valorFalta)}</>
                  )}
                </button>
              )}
            </motion.div>
          )}

          {forma === "cartao" && (
            <motion.form
              key="cartao"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={pagarCartao}
              className="mt-6 space-y-3"
            >
              <input
                aria-label="Número do cartão"
                inputMode="numeric"
                autoComplete="cc-number"
                value={mascaraCartao(cartao.numero)}
                onChange={(e) =>
                  setCartao((c) => ({
                    ...c,
                    numero: so(e.target.value).slice(0, 19),
                  }))
                }
                placeholder="Número do cartão"
                className={`${campo} tabular-nums tracking-[0.04em]`}
              />
              <input
                aria-label="Nome impresso no cartão"
                autoComplete="cc-name"
                value={cartao.nome}
                onChange={(e) =>
                  setCartao((c) => ({
                    ...c,
                    nome: e.target.value.toUpperCase().slice(0, 60),
                  }))
                }
                placeholder="Nome impresso no cartão"
                className={campo}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  aria-label="Validade"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  value={mascaraValidade(cartao.validade)}
                  onChange={(e) =>
                    setCartao((c) => ({
                      ...c,
                      validade: so(e.target.value).slice(0, 4),
                    }))
                  }
                  placeholder="Validade MM/AA"
                  className={`${campo} tabular-nums`}
                />
                <input
                  aria-label="Código de segurança"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  value={cartao.cvv}
                  onChange={(e) =>
                    setCartao((c) => ({
                      ...c,
                      cvv: so(e.target.value).slice(0, 4),
                    }))
                  }
                  placeholder="CVV"
                  className={`${campo} tabular-nums`}
                />
              </div>
              <p className="pt-2 text-[13px] uppercase tracking-[0.12em] text-white/45">
                Titular do cartão
              </p>
              <input
                aria-label="CPF do titular"
                inputMode="numeric"
                value={mascaraCpf(cartao.cpf)}
                onChange={(e) =>
                  setCartao((c) => ({
                    ...c,
                    cpf: so(e.target.value).slice(0, 11),
                  }))
                }
                placeholder="CPF do titular"
                className={`${campo} tabular-nums`}
              />
              <div className="grid grid-cols-[1fr_7rem] gap-3">
                <input
                  aria-label="CEP do titular"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={mascaraCep(cartao.cep)}
                  onChange={(e) =>
                    setCartao((c) => ({
                      ...c,
                      cep: so(e.target.value).slice(0, 8),
                    }))
                  }
                  placeholder="CEP"
                  className={`${campo} tabular-nums`}
                />
                <input
                  aria-label="Número do endereço"
                  value={cartao.numeroEndereco}
                  onChange={(e) =>
                    setCartao((c) => ({
                      ...c,
                      numeroEndereco: e.target.value.slice(0, 10),
                    }))
                  }
                  placeholder="Número"
                  className={campo}
                />
              </div>
              <button
                type="submit"
                disabled={carregando}
                className="!mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-[16px] text-[17px] font-bold text-black disabled:opacity-60"
                style={{ background: LARANJA }}
              >
                {carregando ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>Pagar {reais(pagamento.valorFalta)}</>
                )}
              </button>
            </motion.form>
          )}
        </>
      )}

      {erro ? (
        <p
          role="alert"
          className="mt-4 rounded-[12px] bg-[#FF453A]/15 px-4 py-3 text-[15px] text-[#FF8A80]"
        >
          {erro}
        </p>
      ) : null}

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-[13px] text-white/45">
        <ShieldCheck className="h-4 w-4" />
        {emailMascarado
          ? `Comprovante por e-mail em ${emailMascarado}`
          : "Pagamento seguro pelo Asaas"}
      </p>

      <button
        type="button"
        onClick={onPular}
        className="mt-6 h-12 w-full rounded-[14px] border border-white/20 text-[16px] font-semibold"
      >
        Continuar sem pagar
      </button>

      <button
        type="button"
        onClick={onVoltar}
        className="mt-4 w-full text-center text-[14px] font-semibold text-white/60 underline-offset-4 hover:underline"
      >
        Voltar e mudar minha resposta
      </button>
    </div>
  );
}

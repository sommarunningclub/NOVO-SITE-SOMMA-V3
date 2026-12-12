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
} from "./_dados";
import { PONTOS_DADOS } from "./_comunidade-pontos";

/**
 * Roteiro da apresentação: a ordem dos slides e o que cada um diz, sem nada
 * de visual. É a fonte única da ordem: o telão desenha nesta sequência e o
 * controle do celular mostra estes pontos como cola para quem apresenta.
 */
export interface Passo {
  id: string;
  /** Capítulo (canto superior do slide e agrupador do índice). */
  secao: string;
  /** Nome curto do slide. */
  nome: string;
  /** Frase de apoio do slide, quando há. */
  apoio?: string;
  /** O que está na tela, em tópicos, para ler no celular. */
  pontos: string[];
}

const lista = (id: string, nome: string, d: { secao: string; apoio: string; itens: readonly string[] }): Passo => ({
  id,
  secao: d.secao,
  nome,
  apoio: d.apoio,
  pontos: [...d.itens],
});

const cartoes = (
  id: string,
  nome: string,
  d: { secao: string; apoio: string; cartoes: { rotulo: string; numero?: string; valor: string; texto: string }[] },
): Passo => ({
  id,
  secao: d.secao,
  nome,
  apoio: d.apoio,
  pontos: d.cartoes.map((c) => `${c.rotulo}: ${c.numero ? `${c.numero} ` : ""}${c.valor}. ${c.texto}`),
});

export const ROTEIRO: Passo[] = [
  {
    id: "abertura",
    secao: "Abertura",
    nome: "SOMMA Insider 2027",
    apoio: "Confra 2026 · Alinhamento interno",
    pontos: ["Cultura.", "Compromisso.", "Experiência."],
  },
  {
    id: "retrospectiva",
    secao: "Retrospectiva 2026",
    nome: "O ano em que consolidamos a marca",
    apoio: "Marcos de 2026 relatados na reunião de 8 de dezembro.",
    pontos: LINHA_DO_ANO.filter((m) => m.evento).map((m) => `${m.mes}: ${m.evento}`),
  },
  ...MOMENTOS.map(
    (m): Passo => ({
      id: `retro-${m.id}`,
      secao: "Retrospectiva 2026",
      nome: `${m.mes}: ${m.titulo}`,
      pontos: [m.texto, ...(m.numero ? [`${m.numero.valor} ${m.numero.rotulo}`] : [])],
    }),
  ),
  {
    id: "numeros",
    secao: "Retrospectiva 2026",
    nome: "2026 em números",
    apoio: "Resultados relatados pela liderança na reunião de 8 de dezembro.",
    pontos: [
      ...NUMEROS.map((n) => `${n.valor} ${n.rotulo}`),
      "Julho: aniversário com Red Bull e Michelob.",
      "Novembro: Zerando a Praia com Red Bull e ações Michelob.",
    ],
  },
  ...(
    [
      ["dados-checkins", "Check-ins em 2026", "Feitos pelo site desde 7 de março.", PONTOS_DADOS.checkins],
      ["dados-base", "A base triplicou em 2026", "Pessoas com cadastro ou check-in pelo site.", PONTOS_DADOS.base],
      ["dados-perfil", "Quem corre com a gente", "Sexo e idade de quem está na base.", PONTOS_DADOS.perfil],
      ["dados-mapa", "Onde mora o nosso público", "Mapa do DF e do Entorno, por região.", PONTOS_DADOS.mapa],
      ["dados-encontros", "Os maiores encontros do ano", "Check-ins por encontro.", PONTOS_DADOS.encontros],
      ["dados-frequencia", "Um em cada três voltou", "Frequência e pelotões.", PONTOS_DADOS.frequencia],
    ] as const
  ).map(([id, nome, apoio, pontos]): Passo => ({ id, secao: "O clube em dados", nome, apoio, pontos: [...pontos] })),
  lista("direcao", "Uma nova fase do Somma", LISTAS.direcao),
  {
    id: "referencia",
    secao: "Cultura",
    nome: "Ser Insider é ser referência",
    pontos: ["Nossa postura diante dos membros define a experiência da comunidade."],
  },
  lista("presenca", "Presença e compromisso", LISTAS.presenca),
  lista("bora", "Insiders e a parceria BORA", LISTAS.bora),
  lista("postura", "Postura dentro da comunidade", LISTAS.postura),
  lista("presente", "O Insider precisa estar presente", LISTAS.presente),
  {
    id: "cracha",
    secao: CRACHA.secao,
    nome: "Crachá de STAFF obrigatório",
    apoio: CRACHA.apoio,
    pontos: [...CRACHA.onde],
  },
  cartoes("estrutura", "Uma estrutura clara para cada corre", ESTRUTURA),
  lista("energia", "Mais energia. Mais conexão", LISTAS.energia),
  lista("regras", "Novas regras para os corres", LISTAS.regras),
  {
    id: "evento-pago",
    secao: EVENTO_PAGO.secao,
    nome: "Um evento pago por mês",
    apoio: EVENTO_PAGO.apoio,
    pontos: [...EVENTO_PAGO.numeros.map((n) => `${n.valor} ${n.rotulo}`), EVENTO_PAGO.nota],
  },
  cartoes("novas-experiencias", "Novas experiências", NOVAS_EXPERIENCIAS),
  lista("noturno", "Corre noturno: operação enxuta", LISTAS.noturno),
  lista("seletivo", "Experiências com acesso seletivo", LISTAS.seletivo),
  {
    id: "loja",
    secao: LOJA.secao,
    nome: "Loja Somma: novo portfólio",
    apoio: LOJA.apoio,
    pontos: [...LOJA.produtos, ...LOJA.notas],
  },
  cartoes("beneficio", "Benefício exclusivo dos Insiders", BENEFICIO),
  lista("parcerias", "Novas experiências com marcas", LISTAS.parcerias),
  lista("proximos", "O que ainda será definido", LISTAS.proximos),
  {
    id: "encerramento",
    secao: "Encerramento",
    nome: "O Somma é feito por pessoas",
    pontos: ["O papel do Insider é fazer essa comunidade acontecer."],
  },
];

export const TOTAL = ROTEIRO.length;

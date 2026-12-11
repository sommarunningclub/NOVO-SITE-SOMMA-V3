/**
 * Conteúdo da apresentação SOMMA Insider 2027 (Confra 2026).
 *
 * Os textos vêm do arquivo "Somma_Insiders_2027_v2.pptx" (22 slides, reunião de
 * 8 de dezembro de 2026). A retrospectiva em fotos usa as capas de posts de
 * 2026 reunidas na pasta "Confra 2026/somma-eventos-2026"; as legendas só
 * afirmam o que está no PPT ou nas próprias artes dos posts.
 */

const F = "/ppt-confra-2026";

export interface Foto {
  src: string;
  alt: string;
  /** Proporção largura/altura do arquivo, para reservar o espaço certo. */
  ratio: number;
  /** Ponto de foco do recorte (object-position). */
  foco?: string;
}

export interface Momento {
  id: string;
  mes: string;
  titulo: string;
  texto: string;
  /** Número em destaque, quando o PPT traz um. */
  numero?: { valor: string; rotulo: string };
  layout: "heroi" | "trio" | "duo";
  fotos: Foto[];
}

/** Linha do ano. `evento` vazio = mês sem marco na apresentação. */
export const LINHA_DO_ANO: { mes: string; evento?: string }[] = [
  { mes: "Jan", evento: "Parceria com Big Box" },
  { mes: "Fev", evento: "Carnaval Somma" },
  { mes: "Mar", evento: "Dia das Mulheres" },
  { mes: "Abr", evento: "Maratona de Brasília" },
  { mes: "Mai", evento: "Wings for Life com Red Bull" },
  { mes: "Jun", evento: "Maratona do Rio e Shake Run com Centauro e DOPA" },
  { mes: "Jul", evento: "Aniversário com Red Bull e Michelob" },
  { mes: "Ago" },
  { mes: "Set", evento: "Corrida na Praia" },
  { mes: "Out" },
  { mes: "Nov", evento: "Zerando a Praia com Red Bull e ações Michelob" },
  { mes: "Dez", evento: "Confra dos Insiders" },
];

export const MOMENTOS: Momento[] = [
  {
    id: "jan",
    mes: "Jan",
    titulo: "Parceria com Big Box",
    texto: "O ano abriu em 17 de janeiro, no Parque da Cidade, com o primeiro Somma de 2026.",
    layout: "heroi",
    fotos: [
      { src: `${F}/jan-grupo.jpg`, alt: "Foto de grupo do primeiro Somma de 2026, no Parque da Cidade", ratio: 1440 / 960 },
      { src: `${F}/jan-camiseta.jpg`, alt: "Membro mostra as costas da camiseta Somma Running Club", ratio: 3 / 4 },
    ],
  },
  {
    id: "fev-mar",
    mes: "Fev · Mar",
    titulo: "Carnaval Somma e Dia das Mulheres",
    texto: "Bloco do Somma no sábado, 14 de fevereiro, e a homenagem do Dia das Mulheres em 8 de março.",
    layout: "trio",
    fotos: [
      { src: `${F}/fev-aereo.jpg`, alt: "Vista aérea da comunidade reunida no Carnaval Somma", ratio: 3 / 4 },
      { src: `${F}/fev-selfie.jpg`, alt: "Membro faz selfie de óculos laranja no Carnaval Somma", ratio: 3 / 4, foco: "60% 30%" },
      { src: `${F}/mar-mulheres.jpg`, alt: "Arte de Dia das Mulheres com as corredoras do Somma de rosa", ratio: 9 / 16 },
    ],
  },
  {
    id: "abr-mai",
    mes: "Abr · Mai",
    titulo: "Maratona de Brasília e Wings for Life",
    texto:
      "Abril teve a Maratona de Brasília e o Somma Day de simulação da Wings for Life World Run, com a Red Bull. A corrida foi em 10 de maio.",
    layout: "trio",
    fotos: [
      { src: `${F}/abr-wings-pista.jpg`, alt: "Três corredores na pista molhada durante a simulação da Wings for Life", ratio: 9 / 16 },
      { src: `${F}/abr-wings-tenda.jpg`, alt: "Corredora do Somma em frente à tenda da Red Bull", ratio: 9 / 16, foco: "50% 30%" },
      { src: `${F}/abr-wings-bandeira.jpg`, alt: "Pelotão corre com a bandeira laranja do Somma", ratio: 9 / 16 },
    ],
  },
  {
    id: "mai-jun",
    mes: "Mai · Jun",
    titulo: "Maratona do Rio e Shake Run",
    texto:
      "A tropa do Somma invadiu o Rio. Antes da prova, Shake Out Run com Centauro e DOPA. Em maio, teve também o corre da Centauro Desbrava.",
    numero: { valor: "80", rotulo: "pessoas no Rio" },
    layout: "trio",
    fotos: [
      { src: `${F}/jun-rio.jpg`, alt: "Dois corredores do Somma na orla do Rio de Janeiro", ratio: 3 / 4, foco: "40% 50%" },
      { src: `${F}/jun-shakeout.jpg`, alt: "Pelotão do Shake Out Run com bandeiras do Somma no Rio", ratio: 9 / 16 },
      { src: `${F}/jun-bandeiras.jpg`, alt: "Corredor leva as bandeiras do Somma pelas ruas do Rio", ratio: 9 / 16 },
    ],
  },
  {
    id: "jul",
    mes: "Jul",
    titulo: "Aniversário do Somma",
    texto: "Somma Special Day, o especial de 1 ano, com Red Bull e Michelob.",
    numero: { valor: "400", rotulo: "no aniversário" },
    layout: "heroi",
    fotos: [
      { src: `${F}/jul-arco.jpg`, alt: "Largada do Somma Special Day sob o arco da Red Bull", ratio: 1440 / 959 },
      { src: `${F}/jul-festa.jpg`, alt: "Corredora fantasiada comemora no aniversário do Somma", ratio: 3 / 4 },
    ],
  },
  {
    id: "set",
    mes: "Set",
    titulo: "Somma na Praia",
    texto: "O Somma na Corrida na Praia, em 6 de setembro, no Na Praia Parque.",
    layout: "duo",
    fotos: [
      { src: `${F}/set-praia-1.jpg`, alt: "Corredores do Somma reunidos na largada da Corrida na Praia", ratio: 3 / 4 },
      { src: `${F}/set-praia-2.jpg`, alt: "Corredoras em movimento na Corrida na Praia", ratio: 9 / 16 },
    ],
  },
  {
    id: "nov",
    mes: "Nov",
    titulo: "BORA e Michelob Ultra",
    texto:
      "BORA com SOMMA em 14 de novembro e a experiência com Michelob Ultra em 21 de novembro, no Parque da Cidade. O mês teve ainda o Zerando a Praia com Red Bull.",
    layout: "trio",
    fotos: [
      { src: `${F}/nov-bora.jpg`, alt: "Aquecimento com megafone ao lado da bandeira da BORA", ratio: 4 / 5, foco: "62% 50%" },
      { src: `${F}/nov-bora-grupo.jpg`, alt: "Foto de grupo do corre Somma + BORA", ratio: 9 / 16 },
      { src: `${F}/nov-michelob.jpg`, alt: "Comunidade reunida na tenda do Somma na experiência Michelob Ultra", ratio: 4 / 5, foco: "50% 100%" },
    ],
  },
];

export const NUMEROS = [
  { valor: 80, rotulo: "pessoas no Rio" },
  { valor: 400, rotulo: "no aniversário" },
  { valor: 114, rotulo: "inscrições na Praia" },
];

/** Slides de lista: título, apoio e itens numerados. */
export const LISTAS = {
  direcao: {
    secao: "Direção",
    titulo: "Uma nova fase do Somma.",
    apoio: "O que muda na forma de conduzir a comunidade e os eventos.",
    itens: [
      "Priorizar corredores já ativos, sem foco em iniciantes e caminhadas.",
      "Valorizar a experiência, a proximidade e a qualidade da comunidade.",
      "Elevar o padrão de organização, imagem e atuação dos Insiders.",
      "Criar novos formatos de eventos e oportunidades de receita.",
    ],
  },
  presenca: {
    secao: "Código de conduta",
    titulo: "Presença e compromisso.",
    apoio: "O compromisso com o corre oficial vem antes da conveniência individual.",
    itens: [
      "Participar dos corres oficiais, mesmo treinando por uma assessoria.",
      "Realizar o longão antes do corre do Somma, quando coincidir com o sábado.",
      "Justificar ausências; controle de presença com Cássia e João.",
      "Participar da escala de plantão dos Insiders.",
      "Publicar o termo de voluntariado antes do fim de 2026 (Alex).",
    ],
  },
  bora: {
    secao: "Compromisso",
    titulo: "Insiders e a parceria BORA.",
    apoio: "A parceria envolve benefícios e responsabilidades.",
    itens: [
      "Frequência obrigatória nos treinos da assessoria para os beneficiários.",
      "Justificar ausências conforme o controle de presença.",
      "Cássia e João: estruturar o sistema de justificativas.",
      "Alexandre e Somma: organizar o revezamento semanal de plantão.",
    ],
  },
  postura: {
    secao: "Código de conduta",
    titulo: "Postura dentro da comunidade.",
    apoio: "Uma convivência respeitosa, organizada e coerente com o papel de Insider.",
    itens: [
      "Ser exemplo de postura, comportamento e acolhimento.",
      "Evitar conversas sobre política e religião, respeitando todas as posições.",
      "O Somma não será responsável por aniversários individuais.",
      "Parabéns aos aniversariantes do mês no último sábado, durante o corre.",
    ],
  },
  presente: {
    secao: "Cultura",
    titulo: "O Insider precisa estar presente.",
    apoio: "Presença ativa durante a operação, não apenas participação no evento.",
    itens: [
      "Evitar permanecer passivo ou no fundo da tenda.",
      "Apoiar os membros e contribuir para a energia dos pelotões.",
      "Participar da cobertura de stories e da experiência do corre.",
      "Testar membros externos em papéis de destaque, quando fizer sentido.",
    ],
  },
  energia: {
    secao: "Experiência",
    titulo: "Mais energia. Mais conexão.",
    apoio: "Referências HYPC discutidas para a experiência dos encontros.",
    itens: [
      "Dinâmicas em duplas no aquecimento para quebrar o gelo.",
      "Caixas de som com funk e música eletrônica.",
      "Bandeiras durante os percursos.",
      "Gritos de torcida e interação com grupos na rua.",
    ],
  },
  regras: {
    secao: "Operação",
    titulo: "Novas regras para os corres.",
    apoio: "Padronização da inscrição, dos percursos e dos insumos.",
    itens: [
      "Check-in abre somente às sextas, às 12h.",
      "Não realizar novos eventos na localidade do Barro Vermelho.",
      "Fim da água em copos; cada membro deverá levar sua garrafa.",
      "Disponibilizar galões de água e reabastecer quando necessário.",
      "Sem café padrão; patrocínio ou formato colaborativo a validar.",
    ],
  },
  noturno: {
    secao: "Eventos",
    titulo: "Corre noturno: operação enxuta.",
    apoio: "Formato piloto em desenvolvimento, com até 50 participantes.",
    itens: [
      "Ponto de encontro em shopping, bar ou local iluminado e movimentado.",
      "Avaliar ponto de apoio para guarda de volumes.",
      "Sem tenda ou distribuição de água no formato discutido.",
      "Encerramento rápido e experiência mais próxima entre os participantes.",
    ],
  },
  seletivo: {
    secao: "Eventos",
    titulo: "Experiências com acesso seletivo.",
    apoio: "Proposta em desenvolvimento para eventos exclusivos.",
    itens: [
      "Pré-inscrição em lista VIP e avaliação do perfil no Instagram.",
      "Confirmação por e-mail para mensurar a adesão real.",
      "Convites a influenciadores e participantes selecionados.",
      "Convites adicionais para estimular indicações qualificadas.",
    ],
  },
  parcerias: {
    secao: "Parcerias",
    titulo: "Novas experiências com marcas.",
    apoio: "Projetos em negociação ou desenvolvimento, não contratos confirmados.",
    itens: [
      "Michelob: proposta de experiência premium para cerca de 200 pessoas.",
      "Primo Pobre: avaliar viabilidade como ponto de encerramento.",
      "State Grid: negociação de parceria para todo o ano de 2027.",
      "Evolve: desenvolver experiências e conteúdo envolvendo HYROX.",
    ],
  },
  proximos: {
    secao: "Próximos passos",
    titulo: "O que ainda será definido.",
    apoio: "Estas frentes estão em planejamento, sem detalhamento aprovado.",
    itens: [
      "Validar a nova proposta Michelob e os projetos com outras marcas.",
      "Novo organograma e distribuição de responsabilidades.",
      "Calendário, precificação e detalhes de execução dos eventos.",
      "Formalizar termo, escala, justificativas e distribuição de animadores.",
    ],
  },
} as const;

export const CRACHA = {
  secao: "Identificação",
  titulo: "Crachá de STAFF obrigatório.",
  apoio: "Todos os Insiders deverão estar identificados em todos os eventos oficiais.",
  onde: ["Corres semanais", "Eventos pagos", "Ativações e experiências especiais"],
};

export const ESTRUTURA = {
  secao: "Operação",
  titulo: "Uma estrutura clara para cada corre.",
  apoio: "Liderança de pelotão e energia da comunidade.",
  cartoes: [
    {
      rotulo: "Pelotão",
      numero: "2",
      valor: "líderes",
      texto: "Cada pelotão terá dois líderes. Os participantes não devem ultrapassar o pacer ou líder.",
    },
    {
      rotulo: "Animação",
      numero: "2",
      valor: "animadores",
      texto: "Animadores de torcida na operação. Distribuição por pelotão a validar.",
    },
  ],
};

export const EVENTO_PAGO = {
  secao: "Eventos",
  titulo: "Um evento pago por mês.",
  apoio: "Um novo formato de experiência com vagas limitadas.",
  numeros: [
    { valor: "1", rotulo: "evento por mês" },
    { valor: "50", rotulo: "convidados" },
    { valor: "50", rotulo: "ingressos à venda" },
  ],
  nota: "100 vagas por edição. Item exclusivo no ingresso; água e alimentação inclusas. Possível parceria com Balena.",
};

export const NOVAS_EXPERIENCIAS = {
  secao: "Eventos",
  titulo: "Novas experiências.",
  apoio: "Formatos em desenvolvimento para 2027.",
  cartoes: [
    {
      rotulo: "Ideia em desenvolvimento",
      valor: "RP Day",
      texto: "Faça o seu melhor. Uma experiência voltada à superação de recordes pessoais.",
    },
    {
      rotulo: "Piloto noturno",
      valor: "Até 50 pessoas",
      texto: "Primeiro evento noturno, com encontro em shopping ou local iluminado e movimentado.",
    },
  ],
};

export const LOJA = {
  secao: "Loja",
  titulo: "Loja Somma: novo portfólio.",
  apoio: "Produtos previstos e uma nova experiência de compra.",
  produtos: [
    "Camiseta de treino",
    "Camiseta de algodão",
    "Cropped de algodão oversized",
    "Cropped de poliamida",
    "Lenço",
    "Soft flask",
  ],
  notas: ["Teste previsto: corta-vento.", "Estoque, custos e preços: Diogo."],
};

export const BENEFICIO = {
  secao: "Loja",
  titulo: "Benefício exclusivo dos Insiders.",
  apoio: "Compra a preço de custo somente no Insider Connect.",
  cartoes: [
    {
      rotulo: "Insider Connect",
      valor: "Preço de custo",
      texto: "Condição exclusiva de compra no Insider Connect.",
    },
    {
      rotulo: "E-commerce",
      valor: "Outfit",
      texto: "Experiência de composição de looks completos de corrida.",
    },
  ],
};

/**
 * Extras de um evento no /check-in: corre solidário, café compartilhado e o
 * que vai ter no dia. A gestão cria o evento (tabela `eventos`); o que não
 * cabe lá fica aqui, preso ao id do evento.
 *
 * Sem travessão na copy.
 */

export type ItemCafe = {
  id: string
  rotulo: string
  /** Exemplo curto do que conta neste item. */
  exemplo?: string
}

export type ExtrasEvento = {
  /** Selo e frase do topo do passo 1. */
  chamada?: {
    selo: string
    titulo: string
    texto: string
    /** Ícone do selo: coração (padrão, corre solidário) ou halter (treino). */
    icone?: 'coracao' | 'treino'
  }
  solidario?: {
    instituicao: string
    /** Perfil no Instagram, sem @. */
    instagram?: string
    /** Logo da instituição (fundo branco). */
    logo?: string
    /** Ícone do brinquedo. */
    icone?: string
    /** Campanha de apadrinhamento de cartinhas da instituição. */
    apadrinhar?: { url: string; titulo: string; texto: string; botao: string }
    titulo: string
    texto: string
    /** Pergunta do passo do café: a pessoa marca se vai levar. */
    pergunta: string
  }
  cafe?: {
    nome: string
    texto: string
    itens: ItemCafe[]
  }
  /** O que vai ter no dia, em linhas curtas. */
  destaques?: { rotulo: string; detalhe?: string; logo?: string }[]
  /** Marcas do evento, mostradas no fim do bloco "Vai ter". */
  marcas?: { nome: string; logo: string; /** Logo empilhado ou vertical, mostrado mais alto. */ alta?: boolean }[]
}

/** id do item "Outros" (texto livre). */
export const ITEM_OUTROS = 'outros'

const ASSETS = '/check-in/somma-day-1205'

const SOMMA_DAY_2026_12_05: ExtrasEvento = {
  chamada: {
    selo: 'Corre solidário',
    titulo: 'O último do ano é solidário',
    texto:
      'Vamos fechar 2026 correndo juntos e fazer o Natal de outras crianças ser melhor. Traga um brinquedo e um item para o nosso café.',
  },
  solidario: {
    instituicao: 'Amor Aquém',
    instagram: 'amor.aquem',
    logo: `${ASSETS}/amor-aquem.png`,
    icone: `${ASSETS}/brinquedo.svg`,
    apadrinhar: {
      url: 'https://cartinhas-amor-aquem.netlify.app/?utm_source=sommaclub&utm_medium=check-in&utm_campaign=somma-day-0512',
      titulo: 'Apadrinhe uma criança',
      texto:
        'As crianças da Amor Aquém escreveram cartinhas para o Papai Noel. Escolha uma, veja o pedido e o tamanho, e seja o padrinho ou a madrinha desse presente de Natal.',
      botao: 'Ver as cartinhas e apadrinhar',
    },
    titulo: 'Traga um brinquedo',
    texto:
      'Vamos arrecadar brinquedos para a Amor Aquém, que transforma a vida da Comunidade Santa Luzia, na Estrutural. Pode ser usado, só precisa estar em bom estado. A própria instituição recolhe tudo no sábado, durante o evento.',
    pergunta: 'Vou levar um brinquedo',
  },
  cafe: {
    nome: 'Café da Comunidade',
    texto: 'Cada pessoa leva um item e a mesa fica cheia para todo mundo. Escolha o seu.',
    itens: [
      { id: 'frutas', rotulo: 'Frutas', exemplo: 'banana, uva, tangerina' },
      { id: 'pao-de-queijo', rotulo: 'Pão de queijo' },
      { id: 'bolo', rotulo: 'Bolo' },
      { id: 'paes', rotulo: 'Pães', exemplo: 'de forma, bisnaguinha, francês' },
      { id: 'frios', rotulo: 'Frios', exemplo: 'queijo e presunto fatiados' },
      { id: 'pastas', rotulo: 'Manteiga, requeijão ou geleia' },
      { id: 'biscoitos', rotulo: 'Biscoitos ou cookies' },
      { id: 'iogurte-granola', rotulo: 'Iogurte ou granola' },
      { id: 'suco', rotulo: 'Suco', exemplo: '1 litro ou mais' },
      { id: 'cafe', rotulo: 'Café', exemplo: 'na garrafa térmica' },
      { id: 'agua-de-coco', rotulo: 'Água de coco' },
      { id: 'descartaveis', rotulo: 'Descartáveis', exemplo: 'copos, pratos ou guardanapos' },
    ],
  },
  destaques: [
    { rotulo: 'Red Bull para todo mundo', logo: `${ASSETS}/redbull.png` },
    { rotulo: 'Eletrólitos da Dobro', logo: `${ASSETS}/dobro.png` },
    { rotulo: 'Fit Dance com a Evolve', logo: `${ASSETS}/evolve-simbolo.svg` },
    { rotulo: 'Café da Comunidade', detalhe: 'cada um leva um item' },
  ],
  marcas: [
    { nome: 'Evolve', logo: `${ASSETS}/evolve.svg` },
    { nome: 'Red Bull', logo: `${ASSETS}/redbull.png`, alta: true },
    { nome: 'Dobro', logo: `${ASSETS}/dobro.png` },
    { nome: 'Estamina Recovery', logo: `${ASSETS}/estamina.png`, alta: true },
  ],
}

/** Link do Instagram a partir do usuário (só letras, números, ponto e _). */
export function linkInstagram(usuario: string | null | undefined): string | null {
  return usuario && /^[a-z0-9._]{1,30}$/i.test(usuario) ? `https://www.instagram.com/${usuario}/` : null
}

/**
 * Treino de HYROX: vale para todo evento com "HYROX" no título, criado na
 * gestão como "personalizado" (sem pelotão) e com `capacidade` (vagas).
 */
const TREINO_HYROX: ExtrasEvento = {
  chamada: {
    selo: 'Treino HYROX',
    icone: 'treino',
    titulo: 'Treinão de HYROX',
    texto:
      'Corrida e estações funcionais num treino de HYROX com a equipe da Evolve. As vagas são limitadas: garanta a sua.',
  },
  destaques: [
    { rotulo: 'Aula de HYROX com a Evolve', detalhe: 'corrida + estações funcionais', logo: `${ASSETS}/evolve-simbolo.svg` },
    { rotulo: 'Vagas limitadas', detalhe: 'o check-in fecha quando lotar' },
    { rotulo: 'Leve sua garrafa de água' },
  ],
}

export function ehTreinoHyrox(titulo: string | null | undefined): boolean {
  return !!titulo && /hyrox/i.test(titulo)
}

const POR_EVENTO: Record<string, ExtrasEvento> = {
  // Somma Day [ÚLTIMO DO ANO], sábado 05/12/2026 (criado na gestão em 03/12).
  '559d0204-7437-42e1-b94e-09c48a222987': SOMMA_DAY_2026_12_05,
}

export function extrasDoEvento(
  eventoId: string | null | undefined,
  titulo?: string | null,
): ExtrasEvento | null {
  if (eventoId && POR_EVENTO[eventoId]) return POR_EVENTO[eventoId]
  if (ehTreinoHyrox(titulo)) return TREINO_HYROX
  return null
}

export function rotuloItemCafe(extras: ExtrasEvento | null, item: string, outro?: string | null): string {
  if (item === ITEM_OUTROS) return (outro || '').trim() || 'Outros'
  return extras?.cafe?.itens.find(i => i.id === item)?.rotulo ?? item
}

/** Normaliza o texto livre de "Outros": uma linha, sem espaços duplos, até 80 caracteres. */
export function limparItemOutro(v: unknown): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
}

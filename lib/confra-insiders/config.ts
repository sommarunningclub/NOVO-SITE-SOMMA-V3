/**
 * Confra Insiders 2026: a confraternização de fim de ano dos Insiders do SOMMA.
 * Sem travessão na copy. Local ainda não divulgado: entra aqui quando o Alex passar.
 */
export const CONFRA = {
  titulo: 'Confra Insiders',
  ano: '2026',
  data: '2026-12-12',
  dataTexto: 'Sábado, 12/12',
  horario: 'A partir das 11h',
  local: null as string | null,
  localPendente: 'Local revelado em breve, só para quem confirmar',
  chamada: 'O fim de ano é dos Insiders.',
  texto:
    'Uma tarde para fechar 2026 com quem fez o SOMMA acontecer. Tem desafio surpresa, dinâmica de corrida pelas redondezas e muita coisa boa no pós.',
  atracoes: [
    { titulo: 'Desafio surpresa', texto: 'Só vamos revelar no dia. Vem preparado.' },
    { titulo: 'Corrida pelas redondezas', texto: 'Uma dinâmica de corrida em volta do espaço, em equipe.' },
    { titulo: 'Esteiras Evolve', texto: 'Esteiras da Evolve para os desafios.' },
    { titulo: 'Red Bull', texto: 'Red Bull Zero e tradicional durante o desafio, e a edição especial de Carnaval no pós.' },
    { titulo: 'Michelob Ultra', texto: 'Para brindar o ano. Só para maiores de 18.' },
    { titulo: 'Recovery', texto: 'Banheira de gelo e botas de compressão para recuperar depois.' },
  ],
  aviso: 'Evento para maiores de 18 anos. Beba com moderação.',
} as const

export function primeiroNome(nome: string | null | undefined): string {
  const p = (nome || '').trim().split(/\s+/)[0] || ''
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : ''
}

/** Nome do convidado: uma linha, sem espaços duplos, até 80 caracteres. */
export function limparNome(v: unknown): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
}

export function nomeCompletoValido(nome: string): boolean {
  return nome.length >= 3 && nome.split(' ').filter(Boolean).length >= 2
}

/**
 * Confra Insiders 2026: a confraternização de fim de ano dos Insiders do SOMMA.
 * Sem travessão na copy. O local aparece só depois da confirmação (tela de confirmado e e-mail).
 */
export const CONFRA = {
  titulo: 'Confra Insiders',
  ano: '2026',
  data: '2026-12-12',
  dataTexto: 'Sábado e domingo, 12 e 13/12',
  horario: 'Começa sábado às 11h',
  local: 'Rancho Moniz · BR-060, km 23, Gama (DF)' as string | null,
  /** Busca no Google Maps (o rancho não tem endereço com número). */
  localMapa: 'https://www.google.com/maps/search/?api=1&query=Rancho+Moniz+BR-060+km+23+Gama+DF',
  localPendente: 'Local revelado em breve, só para quem confirmar',
  chamada: 'Você ralou o ano inteiro. Agora é a sua vez.',
  texto:
    'Um fim de semana inteiro só para quem fez 2026 acontecer, com lugar para dormir no rancho: desafios em equipe, atividades, surpresas e, em primeira mão, o que o SOMMA Club prepara para 2027. Um novo conceito de SOMMA, apresentado primeiro para os Insiders.',
  atracoes: [
    { titulo: 'SOMMA 2027 em primeira mão', texto: 'O novo conceito do SOMMA Club e as novidades do ano que vem, antes de todo mundo.' },
    { titulo: 'Desafio surpresa', texto: 'Só vamos revelar no dia. Vem preparado.' },
    { titulo: 'Corrida pelas redondezas', texto: 'Uma dinâmica de corrida em volta do espaço, em equipe.' },
    { titulo: 'Esteiras Evolve', texto: 'Esteiras da Evolve para os desafios.' },
    { titulo: 'Red Bull', texto: 'Red Bull Zero e tradicional durante o desafio, e a edição especial de Carnaval no pós.' },
    { titulo: 'Michelob Ultra', texto: 'Para brindar o ano. Só para maiores de 18.' },
    { titulo: 'Recovery', texto: 'Banheira de gelo e botas de compressão para recuperar depois.' },
    { titulo: 'Comida boa o dia todo', texto: 'Almoço para recarregar e pizza artesanal à noite.' },
    { titulo: 'Lugar para dormir', texto: 'Tem onde passar a noite no rancho. Sábado vira domingo com a turma toda.' },
  ],
  aviso: 'Evento para maiores de 18 anos. Beba com moderação.',
  /** Valor sugerido por pessoa (Insider e convidado). Opcional: presença confirma sem pagar. */
  valorPorPessoa: 35,
  /** Para que serve o valor (pedido do Alex em 05/12). */
  valorPara: 'O valor ajuda na alimentação do dia: almoço e pizza artesanal à noite. É opcional.',
  /** Open de cerveja opcional, por pessoa, para quem bebe. */
  valorOpen: 35,
  openTexto:
    'Além das caixinhas de Michelob que sobraram, o open garante que a cerveja não acabe até o fim do rolê.',
} as const

/** Quantos opens de cerveja a confirmação pede (nunca mais que as pessoas). */
export function openDaConfirmacao(
  c: { vai: boolean; leva_convidado: boolean; bebe?: boolean | null; open_pessoas?: number | null } | null | undefined
): number {
  if (!c || !c.vai || !c.bebe) return 0
  return Math.max(0, Math.min(Number(c.open_pessoas ?? 0), pessoasDaConfirmacao(c)))
}

/** Quantas pessoas a confirmação leva: 0 se não vai, 1 sozinho, 2 com convidado. */
export function pessoasDaConfirmacao(c: { vai: boolean; leva_convidado: boolean } | null | undefined): number {
  if (!c || !c.vai) return 0
  return c.leva_convidado ? 2 : 1
}

export function reais(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: valor % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })
}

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

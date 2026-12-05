import type { Metadata } from 'next'
import { Confra } from './_components/Confra'

export const metadata: Metadata = {
  title: 'Confra Insiders 2026 | SOMMA Club',
  description: 'Sábado, 12/12, a partir das 11h. Um dia inteiro só para Insiders: desafios em equipe, surpresas e o SOMMA 2027 em primeira mão. Confirme com o CPF.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Confra Insiders 2026 | SOMMA Club',
    description: 'Você ralou o ano inteiro. Agora é a sua vez. Sábado, 12/12, só para Insiders.',
    url: 'https://sommaclub.com.br/confra-insiders-2026',
    type: 'website',
    locale: 'pt_BR',
  },
}

export default function Page() {
  return <Confra />
}

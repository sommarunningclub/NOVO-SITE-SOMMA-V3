import type { Metadata } from 'next'
import { Confra } from './_components/Confra'

export const metadata: Metadata = {
  title: 'Confra Insiders 2026 | SOMMA Club',
  description: 'Sábado, 12/12, a partir das 11h. A confra de fim de ano dos Insiders do SOMMA. Confirme sua presença com o CPF.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Confra Insiders 2026 | SOMMA Club',
    description: 'Sábado, 12/12, a partir das 11h. Só para Insiders. Confirme sua presença.',
    url: 'https://sommaclub.com.br/confra-insiders-2026',
    type: 'website',
    locale: 'pt_BR',
  },
}

export default function Page() {
  return <Confra />
}

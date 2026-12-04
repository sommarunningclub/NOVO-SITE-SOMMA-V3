import type { Metadata } from 'next'
import { Lista } from './Lista'

export const metadata: Metadata = {
  title: 'Lista | Confra Insiders 2026',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <Lista />
}

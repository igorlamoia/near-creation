import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Providers from './providers'
import '@/styles/app.css'

export const metadata: Metadata = {
  title: 'NEAR Creation 3D',
  icons: {
    icon: '/img/near_creation_3d.svg',
    shortcut: '/img/near_creation_3d.svg',
  },
  description: 'Gestão de materiais, custos e precificação de impressão 3D.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body><Providers>{children}</Providers></body>
    </html>
  )
}

import type { Metadata } from 'next'
import { Inter, Noto_Sans_JP } from 'next/font/google'
import '../globals.css'
import AppLayoutClient from '@/components/AppLayoutClient'
import Providers from '@/components/Providers'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const notoSansJp = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto-sans-jp',
})

export const metadata: Metadata = {
  title: 'Speak60 - アプリケーション',
  description: 'Speak60で英語発音を練習しましょう。',
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Providers>
      <AppLayoutClient>{children}</AppLayoutClient>
    </Providers>
  )
}

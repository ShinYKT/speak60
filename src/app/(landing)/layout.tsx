import type { Metadata } from 'next'
import { Inter, Noto_Sans_JP } from 'next/font/google'
import '../globals.css' // Go up one level to get globals.css
import LandingHeader from '@/components/LandingHeader'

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
  title: 'Speak60 - 1日60秒で、自信がつく英語発音。',
  description: 'Speak60は、毎日1つのフレーズを練習するだけで、あなたの英語発音を劇的に改善するウェブアプリです。',
  keywords: '英語, 発音, 練習, 学習, オンライン, 習慣化',
  authors: [{ name: 'Speak60 Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#FBBF24', // amber-400
}

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className={`${inter.variable} ${notoSansJp.variable} lp-body`}>
        <LandingHeader />
        <main>{children}</main>
      </body>
    </html>
  )
}
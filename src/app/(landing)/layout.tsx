import type { Metadata } from 'next'
import '../globals.css'
import LandingHeader from '@/components/LandingHeader'
import Providers from '@/components/Providers'

export const metadata: Metadata = {
  title: 'Speak60 - 1日60秒で、自信がつく英語発音。',
  description: 'Speak60は、毎日1つのフレーズを練習するだけで、あなたの英語発音を劇的に改善するウェブアプリです。',
  keywords: '英語, 発音, 練習, 学習, オンライン, 習慣化',
  authors: [{ name: 'Speak60 Team' }],
}

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <LandingHeader />
      <main className="lp-body">{children}</main>
    </Providers>
  )
}

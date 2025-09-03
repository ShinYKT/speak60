import type { Metadata } from 'next'
import '../globals.css'
import Providers from '@/components/Providers'
import { SessionProvider } from 'next-auth/react'
import LandingHeader from '@/components/LandingHeader'

export const metadata: Metadata = {
  title: 'Speak60 - 認証',
  description: 'Speak60のアカウント認証ページです。',
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // 注意: <html> / <body> は root layout でのみ定義します
  return (
    <Providers>
      <LandingHeader />
      <main className="lp-body">
        {children}
      </main>
    </Providers>
  )
}

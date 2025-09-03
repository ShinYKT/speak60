import type { Metadata } from 'next'
import '../globals.css'
import { AppProvider } from '@/contexts/AppContext'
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
    <AppProvider>
      <LandingHeader />
      <main className="lp-body">
        {children}
      </main>
    </AppProvider>
  )
}

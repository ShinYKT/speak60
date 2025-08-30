import type { Metadata } from 'next'
import './globals.css'
import HeaderAuthButtons from '@/components/HeaderAuthButtons'

export const metadata: Metadata = {
  title: 'Speak60 - 毎日60秒の英語発音練習',
  description: '1日1フレーズ×約60秒で英語発音を習慣化。色付き字幕で即採点、小さな成功体験を積み重ねよう。',
  keywords: '英語, 発音, 練習, 学習, オンライン, 習慣化',
  authors: [{ name: 'Speak60 Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#f39c12',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className="app-page">
        <div className="min-h-screen flex flex-col">
          {/* App header */}
          <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 sticky top-0 z-50 shadow-md">
            <div className="flex items-center justify-between">
              {/* Logo */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-amber-300 to-orange-400 rounded-full shadow-lg flex items-center justify-center border-2 border-orange-300" style={{transform: 'rotate(-3deg)'}}>
                  <span className="text-white font-bold text-lg">S</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold leading-tight" style={{color: '#8B4513', transform: 'rotate(-0.5deg)'}}>
                    Speak60
                  </h1>
                  <p className="text-amber-700 text-xs font-medium -mt-1">
                    英語発音練習
                  </p>
                </div>
              </div>

              {/* Auth Buttons */}
              <HeaderAuthButtons />
            </div>
          </header>

          {/* Main content */}
          <main className="flex-1 px-4 py-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { HomeIcon, BookOpenIcon, ChartBarIcon, UserIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline'
import MobileFooterNav from '@/components/MobileFooterNav'
import dynamic from 'next/dynamic'
import { useAppContext } from '@/contexts/AppContext' // Use the new context

const HeaderAuthButtons = dynamic(() => import('@/components/HeaderAuthButtons'), { ssr: false })

interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { label: 'ホーム', path: '/practice', icon: HomeIcon },
  { label: '単語帳', path: '/vocabulary', icon: BookOpenIcon },
  { label: 'フレーズ', path: '/phrases', icon: ChatBubbleLeftRightIcon },
  { label: '履歴', path: '/history', icon: ChartBarIcon },
  { label: 'アカウント', path: '/account', icon: UserIcon },
]

export default function AppLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isLoading } = useAppContext()

  if (pathname.startsWith('/admin')) {
    return <>{children}</>
  }

  // While the context is loading, we can show a simplified or skeleton layout
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 sticky top-0 z-50 shadow-md">
          <div className="max-w-6xl mx-auto flex items-center justify-between animate-pulse">
             <div className="h-10 w-40 bg-amber-200 rounded"></div>
             <div className="h-10 w-24 bg-amber-200 rounded"></div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">
           {children}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 sticky top-0 z-50 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/practice" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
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
          </Link>

          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.path
              
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-amber-200 text-amber-900 shadow-sm'
                      : 'text-amber-700 hover:bg-amber-100 hover:text-amber-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <HeaderAuthButtons />
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 mb-20 md:mb-0">
        {children}
      </main>

      <MobileFooterNav />
    </div>
  )
}
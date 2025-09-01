'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import HeaderAuthButtons from '@/components/HeaderAuthButtons'
import MobileFooterNav from '@/components/MobileFooterNav'

interface RootLayoutClientProps {
  children: React.ReactNode
}

export default function RootLayoutClient({ children }: RootLayoutClientProps) {
  const pathname = usePathname()
  
  // Check if current page is admin
  const isAdminPage = pathname.startsWith('/admin')
  
  // For admin pages, return children only (no app layout)
  if (isAdminPage) {
    return <>{children}</>
  }
  
  // For non-admin pages, return full app layout
  return (
    <div className="min-h-screen flex flex-col">
      {/* App header */}
      <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 sticky top-0 z-50 shadow-md">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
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

          {/* Auth Buttons */}
          <HeaderAuthButtons />
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-4 py-6 mb-20 md:mb-0">
        {children}
      </main>

      {/* Mobile Footer Navigation */}
      <MobileFooterNav />
    </div>
  )
}
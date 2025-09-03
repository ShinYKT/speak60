'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'

// Dynamically import the new, context-free auth buttons for the landing page
const LandingHeaderAuthButtons = dynamic(() => import('@/components/LandingHeaderAuthButtons'), { ssr: false })

export default function LandingHeader() {
  return (
    <header className="bg-gradient-to-r from-amber-100 to-orange-100 border-b-2 border-amber-200 p-4 sticky top-0 z-50 shadow-md h-[var(--header-height)]">
      <div className="max-w-6xl mx-auto flex items-center justify-between h-full">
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

        <LandingHeaderAuthButtons />
      </div>
    </header>
  )
}

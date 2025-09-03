'use client'

import { usePathname, useRouter } from 'next/navigation'
import { HomeIcon, BookOpenIcon, ChartBarIcon, UserIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline'
import { HomeIcon as HomeIconSolid, BookOpenIcon as BookOpenIconSolid, ChartBarIcon as ChartBarIconSolid, UserIcon as UserIconSolid, ChatBubbleLeftRightIcon as ChatBubbleLeftRightIconSolid } from '@heroicons/react/24/solid'

interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  activeIcon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  {
    label: 'ホーム',
    path: '/',
    icon: HomeIcon,
    activeIcon: HomeIconSolid,
  },
  {
    label: '単語帳',
    path: '/vocabulary',
    icon: BookOpenIcon,
    activeIcon: BookOpenIconSolid,
  },
  {
    label: 'フレーズ',
    path: '/phrases',
    icon: ChatBubbleLeftRightIcon,
    activeIcon: ChatBubbleLeftRightIconSolid,
  },
  {
    label: '履歴',
    path: '/history',
    icon: ChartBarIcon,
    activeIcon: ChartBarIconSolid,
  },
  {
    label: 'アカウント',
    path: '/account',
    icon: UserIcon,
    activeIcon: UserIconSolid,
  },
]

export default function MobileFooterNav() {
  const pathname = usePathname()
  const router = useRouter()

  // Don't show on admin pages
  if (pathname.startsWith('/admin')) {
    return null
  }

  const handleNavClick = (path: string) => {
    router.push(path)
  }

  return (
    <>
      {/* Spacer to prevent content from being hidden behind fixed footer */}
      <div className="h-20 md:hidden" aria-hidden="true" />
      
      {/* Mobile Footer Navigation - Only visible on mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t-2 border-amber-200 md:hidden">
        <div className="flex">
          {navItems.map((item) => {
            const isActive = pathname === item.path
            const IconComponent = isActive ? item.activeIcon : item.icon
            
            return (
              <button
                key={item.path}
                onClick={() => handleNavClick(item.path)}
                className={`flex-1 flex flex-col items-center justify-center py-2 px-1 transition-colors duration-200 ${
                  isActive 
                    ? 'text-amber-600 bg-amber-50' 
                    : 'text-gray-500 hover:text-amber-600 hover:bg-amber-25'
                }`}
              >
                <IconComponent className="w-6 h-6 mb-1" />
                <span className="text-xs font-medium leading-tight">
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
        
        {/* Visual enhancement - gradient top border */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-300 via-orange-300 to-amber-300"></div>
      </nav>
    </>
  )
}
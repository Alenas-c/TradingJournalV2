import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses } from '@/lib/theme'
import { Button } from '@/components/ui/button'
import { CompactThemeSwitch } from '@/components/ui/ThemeSwitch'
import { 
  TrendingUp, 
  FileText, 
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { GiGoldBar } from "react-icons/gi"
import { motion } from 'framer-motion'
import { BackgroundEffects } from '@/components/ui/BackgroundEffects'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const { theme } = useTheme()
  const location = useLocation()
  const themeClasses = getThemeClasses(theme)

  const navigation = [
    { name: 'Overview', href: '/', icon: GiGoldBar },
    { name: 'Statistics', href: '/statistics', icon: TrendingUp },
    { name: 'Trades', href: '/trades', icon: FileText },
  ]

  const handleLogout = async () => {
    await logout()
  }

  return (
    <div className={`min-h-screen ${themeClasses.background} flex relative overflow-hidden`}>
      <BackgroundEffects />

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 ${themeClasses.card} backdrop-blur-xl border-r ${themeClasses.border} transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col`}>
        {/* Sidebar Header */}
        <div className={`flex items-center justify-between h-16 px-6 border-b ${themeClasses.border}`}>
          <div className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="text-amber-500"
            >
              <GiGoldBar className="h-6 w-6" />
            </motion.div>
            <h1 className={`text-xl font-bold ${themeClasses.textPrimary}`}>Trading Journal</h1>
          </div>
          <div className="flex items-center space-x-2">
            <CompactThemeSwitch />
            <button
              className={`lg:hidden p-1 rounded-md ${themeClasses.buttonSecondary} ${themeClasses.textMuted} hover:${themeClasses.textPrimary}`}
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.href
              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-150 ${
                      isActive
                        ? `bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 shadow-lg shadow-emerald-500/10`
                        : `${themeClasses.textSecondary} ${themeClasses.buttonSecondary} hover:${themeClasses.textPrimary}`
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className={`mr-3 h-5 w-5 flex-shrink-0 ${
                      isActive ? 'text-emerald-300' : `${themeClasses.textMuted} group-hover:${themeClasses.textSecondary}`
                    }`} />
                    {item.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* User section */}
        <div className={`flex-shrink-0 border-t ${themeClasses.border} p-4`}>
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${themeClasses.textPrimary} truncate`}>
                {user?.email}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className={`ml-3 ${themeClasses.textMuted} hover:${themeClasses.textPrimary} ${themeClasses.buttonSecondary}`}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top bar - only show on mobile */}
        <div className={`sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 ${themeClasses.card} backdrop-blur-xl border-b ${themeClasses.border} px-6 lg:hidden`}>
          <button
            type="button"
            className={`-m-2.5 p-2.5 ${themeClasses.textSecondary} hover:${themeClasses.textPrimary}`}
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        {/* Page content */}
        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  )
}

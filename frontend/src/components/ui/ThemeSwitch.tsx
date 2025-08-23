import React from 'react'
import { useTheme } from '@/contexts/ThemeContext'
import { Sun, Moon } from 'lucide-react'
import { motion } from 'framer-motion'

export const ThemeSwitch: React.FC = () => {
  const { theme, toggleTheme } = useTheme()

  return (
    <motion.button
      onClick={toggleTheme}
      className={`
        relative flex items-center justify-center w-12 h-6 rounded-full transition-all duration-300 ease-in-out
        ${theme === 'dark' 
          ? 'bg-zinc-700 hover:bg-zinc-600' 
          : 'bg-slate-200 hover:bg-slate-300'
        }
        focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:ring-offset-2
        ${theme === 'dark' ? 'focus:ring-offset-slate-900' : 'focus:ring-offset-slate-50'}
      `}
      whileTap={{ scale: 0.95 }}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      {/* Track background */}
      <div className={`
        absolute inset-0 rounded-full transition-all duration-300
        ${theme === 'dark' 
          ? 'bg-gradient-to-r from-slate-800 to-zinc-800' 
          : 'bg-gradient-to-r from-slate-100 to-slate-200'
        }
      `} />
      
      {/* Sliding toggle */}
      <motion.div
        className={`
          relative z-10 flex items-center justify-center w-5 h-5 rounded-full transition-all duration-300 shadow-lg
          ${theme === 'dark' 
            ? 'bg-emerald-500 text-white shadow-emerald-500/25' 
            : 'bg-white text-slate-700 shadow-slate-300/50'
          }
        `}
        animate={{
          x: theme === 'dark' ? 14 : -14,
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        <motion.div
          key={theme}
          initial={{ rotate: -180, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          exit={{ rotate: 180, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center justify-center"
        >
          {theme === 'dark' ? (
            <Moon className="w-3 h-3" />
          ) : (
            <Sun className="w-3 h-3" />
          )}
        </motion.div>
      </motion.div>
      
      {/* Background icons */}
      <div className="absolute inset-0 flex items-center justify-between px-1">
        <Sun className={`
          w-3 h-3 transition-all duration-300
          ${theme === 'light' 
            ? 'text-slate-400 opacity-40' 
            : 'text-zinc-500 opacity-30'
          }
        `} />
        <Moon className={`
          w-3 h-3 transition-all duration-300
          ${theme === 'dark' 
            ? 'text-zinc-400 opacity-40' 
            : 'text-slate-500 opacity-30'
          }
        `} />
      </div>
    </motion.button>
  )
}

// Alternative compact version for mobile/smaller spaces
export const CompactThemeSwitch: React.FC = () => {
  const { theme, toggleTheme } = useTheme()

  return (
    <motion.button
      onClick={toggleTheme}
      className={`
        flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300
        ${theme === 'dark' 
          ? 'bg-zinc-800/50 hover:bg-zinc-700/70 text-zinc-300 hover:text-white border border-white/10' 
          : 'bg-white/80 hover:bg-white/95 text-slate-600 hover:text-slate-900 border border-black/8'
        }
        backdrop-blur-sm shadow-lg
        ${theme === 'dark' ? 'shadow-black/25' : 'shadow-black/10'}
      `}
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.05 }}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      <motion.div
        key={theme}
        initial={{ rotate: -90, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        exit={{ rotate: 90, opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        {theme === 'dark' ? (
          <Sun className="w-4 h-4" />
        ) : (
          <Moon className="w-4 h-4" />
        )}
      </motion.div>
    </motion.button>
  )
}

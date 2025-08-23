import React from 'react'
import { useTheme } from '@/contexts/ThemeContext'

export function BackgroundEffects() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Grid Pattern */}
      <div className={`absolute inset-0 ${
        isDark 
          ? 'bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]'
          : 'bg-[linear-gradient(rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.03)_1px,transparent_1px)]'
      } bg-[size:36px_36px]`} />
      
      {/* Aurora Glow Blobs */}
      <div className={`absolute top-1/4 left-1/4 w-96 h-96 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-500/5'} rounded-full blur-3xl animate-pulse`} />
      <div className={`absolute top-1/3 right-1/4 w-80 h-80 ${isDark ? 'bg-cyan-500/10' : 'bg-cyan-500/5'} rounded-full blur-3xl animate-pulse delay-1000`} />
      <div className={`absolute bottom-1/4 left-1/3 w-72 h-72 ${isDark ? 'bg-fuchsia-500/10' : 'bg-fuchsia-500/5'} rounded-full blur-3xl animate-pulse delay-2000`} />
      
      {/* Animated Candlestick Charts - MASSIVE SIZE with Blur */}
      <div className="absolute top-4 right-4 w-[60rem] h-[32rem] opacity-50 blur-sm">
        <svg viewBox="0 0 800 400" className="w-full h-full">
          {Array.from({ length: 30 }).map((_, i) => {
            const x = i * 25 + 40
            const open = 120 + Math.sin(i * 0.4) * 80
            const close = open + (Math.random() - 0.5) * 100
            const high = Math.max(open, close) + Math.random() * 40
            const low = Math.min(open, close) - Math.random() * 40
            const isBullish = close > open
            
            return (
              <g key={i}>
                {/* Wick */}
                <line 
                  x1={x} y1={low} x2={x} y2={high} 
                  stroke={isBullish ? "#10b981" : "#ef4444"} 
                  strokeWidth="5" 
                  opacity="1"
                />
                {/* Body */}
                <rect 
                  x={x - 8} y={Math.min(open, close)} 
                  width="16" height={Math.abs(close - open) || 4}
                  fill={isBullish ? "#10b981" : "#ef4444"}
                  opacity="1"
                />
              </g>
            )
          })}
        </svg>
      </div>
      
      <div className="absolute bottom-4 left-4 w-[70rem] h-[40rem] opacity-45 blur-sm">
        <svg viewBox="0 0 900 500" className="w-full h-full">
          {Array.from({ length: 40 }).map((_, i) => {
            const x = i * 20 + 50
            const basePrice = 150 + Math.sin(i * 0.3) * 100
            const open = basePrice + (Math.random() - 0.5) * 60
            const close = open + (Math.random() - 0.5) * 80
            const high = Math.max(open, close) + Math.random() * 50
            const low = Math.min(open, close) - Math.random() * 50
            const isBullish = close > open
            
            return (
              <g key={i}>
                {/* Wick */}
                <line 
                  x1={x} y1={low} x2={x} y2={high} 
                  stroke={isBullish ? "#10b981" : "#ef4444"} 
                  strokeWidth="6" 
                  opacity="1"
                />
                {/* Body */}
                <rect 
                  x={x - 10} y={Math.min(open, close)} 
                  width="20" height={Math.abs(close - open) || 5}
                  fill={isBullish ? "#10b981" : "#ef4444"}
                  opacity="1"
                />
              </g>
            )
          })}
        </svg>
      </div>
      
      {/* Floating Price Indicators */}
      <div className="absolute top-32 left-1/4 text-sm text-emerald-400/50 font-mono animate-pulse font-bold">
        +2.45%
      </div>
      <div className="absolute bottom-32 right-1/4 text-sm text-rose-400/50 font-mono animate-pulse delay-1000 font-bold">
        -1.23%
      </div>
    </div>
  )
}

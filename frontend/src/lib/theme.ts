import { Theme } from '@/contexts/ThemeContext'

export interface ThemeColors {
  // Background colors
  background: string
  backgroundSecondary: string
  backgroundTertiary: string
  
  // Card backgrounds
  cardBackground: string
  cardBackgroundHover: string
  cardBorder: string
  
  // Text colors
  textPrimary: string
  textSecondary: string
  textMuted: string
  
  // Accent colors
  accent: string
  accentHover: string
  
  // Status colors
  success: string
  successBg: string
  error: string
  errorBg: string
  warning: string
  warningBg: string
  info: string
  infoBg: string
  
  // Interactive elements
  buttonPrimary: string
  buttonPrimaryHover: string
  buttonSecondary: string
  buttonSecondaryHover: string
  
  // Borders and dividers
  border: string
  borderHover: string
  
  // Shadows
  shadow: string
  shadowLg: string
  
  // Special effects
  glow: string
  glowSubtle: string
}

export const darkTheme: ThemeColors = {
  background: 'rgb(2, 6, 23)', // slate-950
  backgroundSecondary: 'rgb(15, 23, 42)', // slate-900
  backgroundTertiary: 'rgb(30, 41, 59)', // slate-800
  
  cardBackground: 'rgba(39, 39, 42, 0.7)', // zinc-900/70
  cardBackgroundHover: 'rgba(39, 39, 42, 0.9)', // zinc-900/90
  cardBorder: 'rgba(255, 255, 255, 0.1)', // white/10
  
  textPrimary: 'rgb(255, 255, 255)', // white
  textSecondary: 'rgb(228, 228, 231)', // zinc-200
  textMuted: 'rgb(161, 161, 170)', // zinc-400
  
  accent: 'rgb(16, 185, 129)', // emerald-500
  accentHover: 'rgb(5, 150, 105)', // emerald-600
  
  success: 'rgb(34, 197, 94)', // green-500
  successBg: 'rgba(34, 197, 94, 0.2)', // green-500/20
  error: 'rgb(239, 68, 68)', // red-500
  errorBg: 'rgba(239, 68, 68, 0.2)', // red-500/20
  warning: 'rgb(245, 158, 11)', // amber-500
  warningBg: 'rgba(245, 158, 11, 0.2)', // amber-500/20
  info: 'rgb(59, 130, 246)', // blue-500
  infoBg: 'rgba(59, 130, 246, 0.2)', // blue-500/20
  
  buttonPrimary: 'rgb(16, 185, 129)', // emerald-500
  buttonPrimaryHover: 'rgb(5, 150, 105)', // emerald-600
  buttonSecondary: 'rgba(255, 255, 255, 0.05)', // white/5
  buttonSecondaryHover: 'rgba(255, 255, 255, 0.1)', // white/10
  
  border: 'rgba(255, 255, 255, 0.1)', // white/10
  borderHover: 'rgba(255, 255, 255, 0.2)', // white/20
  
  shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', // shadow-md
  shadowLg: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', // shadow-2xl
  
  glow: 'rgba(16, 185, 129, 0.3)', // emerald-500/30
  glowSubtle: 'rgba(16, 185, 129, 0.1)', // emerald-500/10
}

export const lightTheme: ThemeColors = {
  background: 'rgb(248, 250, 252)', // slate-50
  backgroundSecondary: 'rgb(241, 245, 249)', // slate-100
  backgroundTertiary: 'rgb(226, 232, 240)', // slate-200
  
  cardBackground: 'rgba(255, 255, 255, 0.9)', // white/90
  cardBackgroundHover: 'rgba(255, 255, 255, 0.95)', // white/95
  cardBorder: 'rgba(0, 0, 0, 0.08)', // black/8
  
  textPrimary: 'rgb(15, 23, 42)', // slate-900
  textSecondary: 'rgb(51, 65, 85)', // slate-700
  textMuted: 'rgb(100, 116, 139)', // slate-500
  
  accent: 'rgb(16, 185, 129)', // emerald-500
  accentHover: 'rgb(5, 150, 105)', // emerald-600
  
  success: 'rgb(34, 197, 94)', // green-500
  successBg: 'rgba(34, 197, 94, 0.1)', // green-500/10
  error: 'rgb(239, 68, 68)', // red-500
  errorBg: 'rgba(239, 68, 68, 0.1)', // red-500/10
  warning: 'rgb(245, 158, 11)', // amber-500
  warningBg: 'rgba(245, 158, 11, 0.1)', // amber-500/10
  info: 'rgb(59, 130, 246)', // blue-500
  infoBg: 'rgba(59, 130, 246, 0.1)', // blue-500/10
  
  buttonPrimary: 'rgb(16, 185, 129)', // emerald-500
  buttonPrimaryHover: 'rgb(5, 150, 105)', // emerald-600
  buttonSecondary: 'rgba(0, 0, 0, 0.05)', // black/5
  buttonSecondaryHover: 'rgba(0, 0, 0, 0.1)', // black/10
  
  border: 'rgba(0, 0, 0, 0.08)', // black/8
  borderHover: 'rgba(0, 0, 0, 0.15)', // black/15
  
  shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', // shadow-md
  shadowLg: '0 25px 50px -12px rgba(0, 0, 0, 0.1)', // shadow-2xl but lighter
  
  glow: 'rgba(16, 185, 129, 0.2)', // emerald-500/20
  glowSubtle: 'rgba(16, 185, 129, 0.05)', // emerald-500/5
}

export const getThemeColors = (theme: Theme): ThemeColors => {
  return theme === 'dark' ? darkTheme : lightTheme
}

// Dynamic color system for charts and UI elements
export const getChartColors = (theme: Theme) => {
  const isDark = theme === 'dark'
  
  return {
    // Chart colors
    axis: isDark ? '#71717a' : '#64748b',
    grid: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
    gridSubtle: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    
    // Tooltip colors
    tooltipBg: isDark ? 'rgba(39, 39, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
    tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
    tooltipText: isDark ? '#fff' : '#1e293b',
    tooltipTextSecondary: isDark ? '#e4e4e7' : '#475569',
    
    // Shadow colors
    shadowColor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.1)',
    shadowBorder: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
  }
}

// CSS class utilities for theme-aware styling
export const getThemeClasses = (theme: Theme) => {
  const isDark = theme === 'dark'
  
  return {
    // Background classes
    background: isDark ? 'bg-slate-950' : 'bg-slate-50',
    backgroundSecondary: isDark ? 'bg-slate-900' : 'bg-slate-100',
    backgroundTertiary: isDark ? 'bg-slate-800' : 'bg-slate-200',
    
    // Card classes
    card: isDark ? 'bg-zinc-900/70 border-white/10' : 'bg-white/90 border-black/8',
    cardHover: isDark ? 'hover:bg-zinc-900/90' : 'hover:bg-white/95',
    
    // Text classes
    textPrimary: isDark ? 'text-white' : 'text-slate-900',
    textSecondary: isDark ? 'text-zinc-200' : 'text-slate-700',
    textMuted: isDark ? 'text-zinc-400' : 'text-slate-500',
    
    // Button classes
    buttonPrimary: isDark 
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
      : 'bg-emerald-500 hover:bg-emerald-600 text-white',
    buttonSecondary: isDark 
      ? 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-300' 
      : 'bg-black/5 hover:bg-black/10 border-black/8 text-slate-700',
    
    // Border classes
    border: isDark ? 'border-white/10' : 'border-black/8',
    borderHover: isDark ? 'hover:border-white/20' : 'hover:border-black/15',
    
    // Shadow classes
    shadow: 'shadow-md',
    shadowLg: isDark ? 'shadow-2xl shadow-black/25' : 'shadow-2xl shadow-black/10',
    
    // Input classes
    input: isDark 
      ? 'bg-zinc-800/50 border-white/10 text-zinc-300 placeholder-zinc-500' 
      : 'bg-white/80 border-black/8 text-slate-900 placeholder-slate-400',
    
    // Select classes
    select: isDark 
      ? 'bg-zinc-900/80 border-white/10 text-zinc-300' 
      : 'bg-white/90 border-black/8 text-slate-900',
  }
}

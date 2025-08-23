import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { accountsApi, statsApi, tradesApi } from '@/lib/api'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses, getChartColors } from '@/lib/theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { exportOverviewToCSV } from '@/lib/exportUtils'
import { 
  TrendingUp, TrendingDown, DollarSign, Target, RefreshCw, ChevronLeft, ChevronRight,
  Activity, Brain, ArrowUpRight, ArrowDownRight, Wallet, Filter, Download
} from 'lucide-react'
import { GiGoldBar } from "react-icons/gi"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, ComposedChart } from 'recharts'
import { motion } from 'framer-motion'
import { BackgroundEffects } from '@/components/ui/BackgroundEffects'

export function Overview() {
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [timePeriod, setTimePeriod] = useState(180) // Default to 6 months
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)
  const chartColors = getChartColors(theme)

  const { data: accounts, isLoading: accountsLoading, refetch: refetchAccounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await accountsApi.getAccounts()
      return response.data
    },
  })

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['trading-stats', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getTradingStats(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: equityCurveData, isLoading: equityLoading } = useQuery({
    queryKey: ['equity-curve', selectedAccount, timePeriod],
    queryFn: async () => {
      if (!selectedAccount) return []
      console.log('Fetching equity curve for account:', selectedAccount, 'days:', timePeriod)
      const response = await statsApi.getEquityCurve(selectedAccount, timePeriod)
      console.log('Equity curve response:', response.data)
      
      // Debug: Log each data point to see the exact format
      if (response.data && response.data.length > 0) {
        console.log('Equity curve data points:')
        response.data.forEach((point: any, index: number) => {
          console.log(`  Point ${index + 1}: date="${point.date}", value=${point.value}, type=${typeof point.date}`)
        })
      }
      
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: tradingEquityCurveData, isLoading: tradingEquityLoading } = useQuery({
    queryKey: ['trading-equity-curve', selectedAccount, timePeriod],
    queryFn: async () => {
      if (!selectedAccount) return []
      console.log('Fetching trading equity curve for account:', selectedAccount, 'days:', timePeriod)
      const response = await statsApi.getTradingEquityCurve(selectedAccount, timePeriod)
      console.log('Trading equity curve response:', response.data)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  // Merge both equity curves into one dataset
  const combinedEquityData = React.useMemo(() => {
    if (!equityCurveData || !tradingEquityCurveData) return equityCurveData || []
    
    // Create a map of trading data by date
    const tradingMap = new Map()
    tradingEquityCurveData.forEach((item: any) => {
      tradingMap.set(item.date, item.value)
    })
    
    // Merge the data
    return equityCurveData.map((item: any) => ({
      ...item,
      trading_value: tradingMap.get(item.date) || null
    }))
  }, [equityCurveData, tradingEquityCurveData])

  const { data: calendar } = useQuery({
    queryKey: ['trading-calendar', selectedAccount, currentDate.getFullYear(), currentDate.getMonth() + 1],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getTradingCalendar(
        selectedAccount,
        currentDate.getFullYear(),
        currentDate.getMonth() + 1
      )
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: dailyPnlData, isLoading: dailyPnlLoading } = useQuery({
    queryKey: ['daily-pnl', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return []
      
      // Use the SAME endpoint as Statistics page for day-of-week data
      const response = await statsApi.getDayOfWeekStats(selectedAccount)
      const dayOfWeekData = response.data || []
      
      // Use day-of-week data directly (same as Statistics page)
      const dailyData = dayOfWeekData.map((dayData: any) => ({
        day: dayData.day, // Keep the day name
        profit: dayData.profit || 0
      }))
      
      console.log('Real Daily P&L Data from day-of-week:', dailyData)
      return dailyData
    },
    enabled: !!selectedAccount,
  })

  // REAL DATA: Recent trades for Recent Activity section
  const { data: recentTradesData, isLoading: recentTradesLoading } = useQuery({
    queryKey: ['recent-trades', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return []
      const response = await tradesApi.getTrades(selectedAccount, { limit: 10 })
      return response.data
    },
    enabled: !!selectedAccount,
  })

  // DEDICATED ENDPOINTS for Overview KPIs
  const { data: monthlyReturnData } = useQuery({
    queryKey: ['monthly-return', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getMonthlyReturn(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: bestStreakData } = useQuery({
    queryKey: ['best-streak', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getBestStreak(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: allTimeReturnData } = useQuery({
    queryKey: ['all-time-return', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getAllTimeReturn(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  useEffect(() => {
    if (accounts && accounts.length > 0 && !selectedAccount) {
      setSelectedAccount(accounts[0].id)
    }
  }, [accounts, selectedAccount])

  const handleSync = async () => {
    console.log('FRONTEND DEBUG: Sync button clicked!')
    try {
      console.log('FRONTEND DEBUG: Calling accountsApi.syncAccounts()...')
      const result = await accountsApi.syncAccounts()
      console.log('FRONTEND DEBUG: Sync result:', result)
      console.log('FRONTEND DEBUG: Calling refetchAccounts()...')
      await refetchAccounts()
      console.log('FRONTEND DEBUG: Sync completed successfully!')
    } catch (error) {
      console.error('FRONTEND DEBUG: Failed to sync accounts:', error)
      alert('Sync failed: ' + (error as Error).message)
    }
  }

  const handleExport = () => {
    if (!currentAccount) {
      alert('Please select an account to export data')
      return
    }

    exportOverviewToCSV(
      stats || {
        win_rate: 0,
        avg_r_trade: 0,
        total_trades: 0,
        profit_factor: 0,
        largest_win: 0,
        largest_loss: 0
      },
      monthlyReturnData || { monthly_return: 0, month: 'Current Month' },
      bestStreakData || { consecutive_wins: 0, current_streak: 0, current_streak_type: 'None' },
      allTimeReturnData || { all_time_return: 0, total_profit: 0 },
      equityCurveData || [],
      dailyPnlData || [],
      calendar?.days || [],
      currentAccount.name
    )
  }

  // Calendar helpers
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()
    
    const days = []
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day)
    }
    
    // Pad to 42 cells (6 weeks) to prevent layout shifts
    while (days.length < 42) {
      days.push(null)
    }
    
    return days
  }

  const getCalendarData = (day: number | null) => {
    if (!day || !calendar) return null
    
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return calendar.days?.find((d: any) => d.date === dateStr)
  }

     if (accountsLoading) {
     return (
       <div className={`min-h-screen ${themeClasses.background} flex items-center justify-center`}>
         <div className={themeClasses.textMuted}>Loading...</div>
       </div>
     )
   }

   if (!accounts || accounts.length === 0) {
     return (
       <div className={`min-h-screen ${themeClasses.background} flex items-center justify-center`}>
         <div className="text-center">
           <h3 className={`mt-2 text-sm font-semibold ${themeClasses.textPrimary}`}>No accounts found</h3>
           <p className={`mt-1 text-sm ${themeClasses.textMuted}`}>
             Sync your MyFxBook accounts to get started.
           </p>
          <div className="mt-6">
            <Button onClick={handleSync} className="bg-emerald-600 hover:bg-emerald-700">
              <RefreshCw className="mr-2 h-4 w-4" />
              Sync Accounts
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const currentAccount = accounts.find((acc: any) => acc.id === selectedAccount)

    return (
    <div className={`min-h-screen ${themeClasses.background} relative overflow-hidden`}>
      <BackgroundEffects />

      <div className="relative z-10 space-y-8 p-8">
        {/* Top Navbar */}
                 <motion.div 
           initial={{ opacity: 0, y: -20 }}
           animate={{ opacity: 1, y: 0 }}
           className={`sticky top-0 z-50 backdrop-blur-xl ${themeClasses.card} ${themeClasses.border} rounded-2xl p-4`}
         >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="text-amber-500"
              >
                <GiGoldBar className="h-6 w-6" />
              </motion.div>
                             <div>
                 <h1 className={`text-xl font-bold ${themeClasses.textPrimary}`}>Trading Journal</h1>
                 <p className={`text-sm ${themeClasses.textMuted}`}>Overview</p>
               </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Timeframe Filter */}
                             <Select value={timePeriod.toString()} onValueChange={(value: string) => setTimePeriod(Number(value))}>
                 <SelectTrigger className={`w-32 ${themeClasses.select}`}>
                   <SelectValue />
                 </SelectTrigger>
                 <SelectContent className={`${themeClasses.backgroundSecondary} ${themeClasses.border}`}>
                  <SelectItem value="30">30 Days</SelectItem>
                  <SelectItem value="90">90 Days</SelectItem>
                  <SelectItem value="180">6 Months</SelectItem>
                  <SelectItem value="365">1 Year</SelectItem>
                  <SelectItem value="730">2 Years</SelectItem>
                  <SelectItem value="9999">All Time</SelectItem>
                </SelectContent>
              </Select>

              {/* Account Selection */}
                             <select
                 value={selectedAccount || ''}
                 onChange={(e) => setSelectedAccount(Number(e.target.value))}
                 className={`rounded-xl ${themeClasses.input} px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50`}
               >
                 {accounts.map((account: any) => (
                   <option key={account.id} value={account.id} className={`${themeClasses.backgroundSecondary} ${themeClasses.textSecondary}`}>
                     {account.name}
                   </option>
                 ))}
               </select>

              {/* Export Button */}
              <Button 
                onClick={handleExport}
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25"
              >
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>

              {/* Sync Button */}
              <Button onClick={handleSync} variant="outline" className="border-white/10 text-zinc-300 hover:bg-white/5">
                <RefreshCw className="mr-2 h-4 w-4" />
                Sync
              </Button>
            </div>
          </div>
        </motion.div>

        {/* KPI Row - 5 Stat Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6"
        >
          {/* Win Rate Card */}
                     <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
             <div className="absolute top-2 right-2 w-16 h-16 bg-emerald-500/20 rounded-full blur-xl" />
             <CardContent className="p-6 relative">
               <div className="flex items-center justify-between">
                 <div>
                   <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>WIN RATE</p>
                   <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                     {stats ? formatPercentage(stats.win_rate) : '0%'}
                   </p>
                   <div className="flex items-center mt-2 text-sm">
                     {stats && stats.win_rate > 50 ? (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                         <span className="text-emerald-400">Above 50%</span>
                       </>
                     ) : (
                       <>
                         <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                         <span className="text-rose-400">Below 50%</span>
                       </>
                     )}
                   </div>
                 </div>
                 <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                   <Activity className="h-6 w-6 text-emerald-400" />
                 </div>
               </div>
             </CardContent>
           </Card>

                     {/* Avg R/Trade Card */}
           <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
             <div className="absolute top-2 right-2 w-16 h-16 bg-cyan-500/20 rounded-full blur-xl" />
             <CardContent className="p-6 relative">
               <div className="flex items-center justify-between">
                 <div>
                   <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>AVG R/TRADE</p>
                   <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                     {stats ? `${(stats.avg_r_trade || 0).toFixed(2)}R` : '0.00R'}
                   </p>
                   <div className="flex items-center mt-2 text-sm">
                     {stats && stats.avg_r_trade > 0 ? (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                         <span className="text-emerald-400">Positive</span>
                       </>
                     ) : (
                       <>
                         <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                         <span className="text-rose-400">Negative</span>
                       </>
                     )}
                   </div>
                 </div>
                 <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                   <Brain className="h-6 w-6 text-cyan-400" />
                 </div>
               </div>
             </CardContent>
           </Card>

           {/* Monthly Return Card */}
           <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
             <div className="absolute top-2 right-2 w-16 h-16 bg-fuchsia-500/20 rounded-full blur-xl" />
             <CardContent className="p-6 relative">
               <div className="flex items-center justify-between">
                 <div>
                   <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>MONTHLY RETURN</p>
                   <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                     {monthlyReturnData ? formatPercentage(monthlyReturnData.monthly_return || 0) : '0%'}
                   </p>
                   <div className="flex items-center mt-2 text-sm">
                     {monthlyReturnData && monthlyReturnData.monthly_return > 0 ? (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                         <span className="text-emerald-400">
                           {monthlyReturnData.month || 'This Month'}
                         </span>
                       </>
                     ) : (
                       <>
                         <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                         <span className="text-rose-400">
                           {monthlyReturnData?.month || 'This Month'}
                         </span>
                       </>
                     )}
                   </div>
                 </div>
                 <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                   <TrendingUp className="h-6 w-6 text-fuchsia-400" />
                 </div>
               </div>
             </CardContent>
           </Card>

           {/* Best Streak Card */}
           <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
             <div className="absolute top-2 right-2 w-16 h-16 bg-emerald-500/20 rounded-full blur-xl" />
             <CardContent className="p-6 relative">
               <div className="flex items-center justify-between">
                 <div>
                   <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>BEST STREAK</p>
                   <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                     {bestStreakData ? `${bestStreakData.consecutive_wins || 0}W` : '0W'}
                   </p>
                   <div className="flex items-center mt-2 text-sm">
                     {bestStreakData && bestStreakData.current_streak_type === 'wins' ? (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                         <span className="text-emerald-400">
                           {bestStreakData.current_streak}W Current
                         </span>
                       </>
                     ) : bestStreakData && bestStreakData.current_streak_type === 'losses' ? (
                       <>
                         <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                         <span className="text-rose-400">
                           {bestStreakData.current_streak}L Current
                         </span>
                       </>
                     ) : (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-zinc-400 mr-1" />
                         <span className="text-zinc-400">No Active Streak</span>
                       </>
                     )}
                   </div>
                 </div>
                 <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                   <Target className="h-6 w-6 text-emerald-400" />
                 </div>
               </div>
             </CardContent>
           </Card>

           {/* All Time Return Card */}
           <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
             <div className="absolute top-2 right-2 w-16 h-16 bg-blue-500/20 rounded-full blur-xl" />
             <CardContent className="p-6 relative">
               <div className="flex items-center justify-between">
                 <div>
                   <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>ALL TIME RETURN</p>
                   <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                     {allTimeReturnData ? formatPercentage(allTimeReturnData.all_time_return || 0) : '0%'}
                   </p>
                   <div className="flex items-center mt-2 text-sm">
                     {allTimeReturnData && allTimeReturnData.all_time_return > 0 ? (
                       <>
                         <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                         <span className="text-emerald-400">
                           ${allTimeReturnData.total_profit || 0} Total Profit
                         </span>
                       </>
                     ) : (
                       <>
                         <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                         <span className="text-rose-400">
                           ${allTimeReturnData?.total_profit || 0} Total Profit
                         </span>
                       </>
                     )}
                   </div>
                 </div>
                 <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                   <TrendingUp className="h-6 w-6 text-blue-400" />
                 </div>
               </div>
             </CardContent>
           </Card>
        </motion.div>

        {/* Charts Row */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          {/* Equity Curve - 2/3 width */}
                     <div className="lg:col-span-2">
             <Card className={`${themeClasses.card} backdrop-blur-sm`}>
               <CardHeader>
                 <CardTitle className={themeClasses.textPrimary}>Equity Curve</CardTitle>
                 <CardDescription className={themeClasses.textMuted}>Account balance vs trading performance over time</CardDescription>
               </CardHeader>
              <CardContent>
                <div className="h-[32rem]">
                                                       {equityLoading || tradingEquityLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className={themeClasses.textMuted}>Loading equity curves...</div>
                    </div>
                  ) : combinedEquityData && combinedEquityData.length > 0 ? (
                   <ResponsiveContainer width="100%" height="100%">
                     <ComposedChart data={combinedEquityData}>
                       <defs>
                         <linearGradient id="accountGradient" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                           <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                         </linearGradient>
                         <linearGradient id="tradingGradient" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                           <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                         </linearGradient>
                       </defs>
                       <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                        <XAxis 
                          dataKey="date" 
                          stroke={chartColors.axis}
                          fontSize={12}
                          tickFormatter={(value) => {
                            const date = new Date(value)
                            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          }}
                        />
                        <YAxis 
                          stroke={chartColors.axis}
                          fontSize={12}
                          tickFormatter={(value) => `$${value.toFixed(0)}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: chartColors.tooltipBg,
                            border: `1px solid ${chartColors.tooltipBorder}`,
                            borderRadius: '12px',
                            color: chartColors.tooltipText
                          }}
                          labelFormatter={(value) => new Date(value).toLocaleDateString()}
                          formatter={(value: any, name: string, props: any) => {
                            if (name === 'Account Balance') {
                              return [formatCurrency(value), 'Account Balance']
                            } else if (name === 'Trading Only') {
                              return [formatCurrency(value), 'Trading Only']
                            }
                            return [formatCurrency(value), name]
                          }}
                        />
                       <Area
                         type="monotone"
                         dataKey="value"
                         stroke="#3b82f6"
                         strokeWidth={2}
                         fill="url(#accountGradient)"
                         name="Account Balance"
                         dot={false}
                       />
                       <Area
                         type="monotone"
                         dataKey="trading_value"
                         stroke="#10b981"
                         strokeWidth={2}
                         fill="url(#tradingGradient)"
                         name="Trading Only"
                         connectNulls={false}
                         dot={false}
                       />
                     </ComposedChart>
                   </ResponsiveContainer>
                                     ) : (
                     <div className="flex items-center justify-center h-full">
                       <div className={themeClasses.textMuted}>No equity data available</div>
                     </div>
                   )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Key Performance Metrics - 1/3 width */}
          <div className="space-y-6">
            {/* Daily P&L Card */}
                         <Card className={`${themeClasses.card} backdrop-blur-sm`}>
               <CardHeader>
                 <CardTitle className={`${themeClasses.textPrimary} text-lg`}>Daily P&L</CardTitle>
                 <CardDescription className={themeClasses.textMuted}>Today's performance</CardDescription>
               </CardHeader>
              <CardContent>
                <div className="h-40">
                                     {dailyPnlLoading ? (
                     <div className="flex items-center justify-center h-full">
                       <div className={themeClasses.textMuted}>Loading...</div>
                     </div>
                   ) : dailyPnlData && dailyPnlData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyPnlData}>
                        <defs>
                          <linearGradient id="positiveBarGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#34d399" stopOpacity={0.9}/>
                            <stop offset="100%" stopColor="#10b981" stopOpacity={1}/>
                          </linearGradient>
                          <linearGradient id="negativeBarGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f87171" stopOpacity={0.9}/>
                            <stop offset="100%" stopColor="#dc2626" stopOpacity={1}/>
                          </linearGradient>
                        </defs>
                                                                          <CartesianGrid strokeDasharray="1 3" stroke={chartColors.gridSubtle} horizontal={true} vertical={false} />
                         <XAxis 
                           dataKey="day" 
                           stroke={chartColors.axis}
                           fontSize={10}
                           axisLine={false}
                           tickLine={false}
                           tick={{ fill: chartColors.axis }}
                         />
                         <YAxis 
                           tickFormatter={(value) => `$${value.toFixed(0)}`}
                           stroke={chartColors.axis}
                           fontSize={10}
                           axisLine={false}
                           tickLine={false}
                           tick={{ fill: chartColors.axis }}
                           width={50}
                         />
                         <Tooltip 
                           contentStyle={{
                             backgroundColor: chartColors.tooltipBg,
                             border: `1px solid ${chartColors.tooltipBorder}`,
                             borderRadius: '12px',
                             color: chartColors.tooltipText,
                             fontSize: '12px',
                             boxShadow: `0 25px 50px -12px ${chartColors.shadowColor}, 0 0 0 1px ${chartColors.shadowBorder}`,
                             backdropFilter: 'blur(16px)'
                           }}
                           cursor={{ fill: chartColors.shadowBorder }}
                           formatter={(value: any) => [
                             <span style={{ color: chartColors.tooltipText, fontWeight: 'bold' }}>{`$${value.toFixed(2)}`}</span>, 
                             <span style={{ color: chartColors.tooltipTextSecondary }}>{value >= 0 ? 'Profit' : 'Loss'}</span>
                           ]}
                           labelStyle={{ color: chartColors.tooltipTextSecondary, fontWeight: 600 }}
                         />
                        <Bar 
                          dataKey="profit" 
                          radius={[4, 4, 0, 0]}
                          maxBarSize={25}
                        >
                          {dailyPnlData.map((entry: any, index: number) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.profit >= 0 ? 'url(#positiveBarGradient)' : 'url(#negativeBarGradient)'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                                     ) : (
                     <div className="flex items-center justify-center h-full">
                       <div className={themeClasses.textMuted}>No daily P&L data</div>
                     </div>
                   )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
                         <Card className={`${themeClasses.card} backdrop-blur-sm`}>
               <CardHeader>
                 <CardTitle className={`${themeClasses.textPrimary} text-lg`}>Quick Stats</CardTitle>
               </CardHeader>
               <CardContent>
                 <div className="space-y-4">
                   <div className={`flex justify-between items-center p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                     <span className={`text-sm ${themeClasses.textSecondary}`}>Total Trades</span>
                     <span className={`text-sm font-semibold ${themeClasses.textPrimary}`}>
                       {stats?.total_trades || 0}
                     </span>
                   </div>
                   <div className={`flex justify-between items-center p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                     <span className={`text-sm ${themeClasses.textSecondary}`}>Profit Factor</span>
                     <span className={`text-sm font-semibold ${
                       stats?.profit_factor > 1 ? 'text-emerald-400' : 'text-rose-400'
                     }`}>
                       {stats?.profit_factor?.toFixed(2) || '0.00'}
                     </span>
                   </div>
                   <div className={`flex justify-between items-center p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                     <span className={`text-sm ${themeClasses.textSecondary}`}>Best Win</span>
                     <span className="text-sm font-semibold text-emerald-400">
                       {formatCurrency(stats?.largest_win || 0)}
                     </span>
                   </div>
                   <div className={`flex justify-between items-center p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                     <span className={`text-sm ${themeClasses.textSecondary}`}>Worst Loss</span>
                     <span className="text-sm font-semibold text-rose-400">
                       {formatCurrency(stats?.largest_loss || 0)}
                     </span>
                   </div>
                 </div>
               </CardContent>
             </Card>
          </div>
        </motion.div>

        

        {/* Trading Calendar - Bottom Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
                     <Card className={`${themeClasses.card} backdrop-blur-sm`}>
             <CardHeader>
               <div className="flex items-center justify-between">
                 <div>
                   <CardTitle className={themeClasses.textPrimary}>Trading Calendar</CardTitle>
                   <CardDescription className={themeClasses.textMuted}>Daily performance overview</CardDescription>
                 </div>
                 <div className="flex items-center space-x-4">
                   <div className={`text-sm font-medium ${themeClasses.textPrimary}`}>
                     {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                   </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigateMonth('prev')}
                      className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigateMonth('next')}
                      className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[32rem] overflow-hidden">
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-2 h-8 mb-3">
                                   {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                   <div key={day} className={`text-xs font-semibold ${themeClasses.textMuted} flex items-center justify-center uppercase tracking-wider`}>
                     {day}
                   </div>
                 ))}
                </div>

                {/* Calendar Grid */}
                <div 
                  className="grid grid-cols-7 gap-2"
                  style={{ gridTemplateRows: 'repeat(6, 4.5rem)', height: 'calc(100% - 3rem)' }}
                >
                  {getDaysInMonth(currentDate).map((day, index) => {
                    if (day === null) {
                      return <div key={`empty-${currentDate.getMonth()}-${currentDate.getFullYear()}-${index}`} />
                    }

                    const dayData = getCalendarData(day)
                    const profit = dayData ? (dayData.daily_pnl || 0) : 0
                    const trades = dayData ? dayData.trades_count : 0

                    return (
                      <div
                        key={`day-${currentDate.getMonth()}-${currentDate.getFullYear()}-${day}`}
                                                 className={`
                           relative flex flex-col items-center justify-center rounded-lg border text-xs transition-all duration-200 hover:scale-105 cursor-pointer
                           ${profit > 0 
                             ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300 shadow-lg shadow-emerald-500/10' 
                             : profit < 0 
                             ? 'bg-rose-500/20 border-rose-500/30 text-rose-300 shadow-lg shadow-rose-500/10' 
                             : `${themeClasses.backgroundTertiary} ${themeClasses.border} ${themeClasses.textMuted} hover:${themeClasses.backgroundSecondary}`
                           }
                         `}
                      >
                        <div className="font-semibold">{day}</div>
                        {trades > 0 && (
                          <div className="flex items-center space-x-1 mt-1">
                            <div className="text-xs opacity-80">{trades}T</div>
                            <div className="text-xs font-semibold">
                              ${Math.abs(profit).toFixed(0)}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Bottom Candlestick Motif */}
        <div className="flex justify-center space-x-1 opacity-20">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className={`w-1 ${Math.random() > 0.5 ? 'bg-emerald-500 h-8' : 'bg-rose-500 h-12'}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
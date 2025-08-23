import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { accountsApi, statsApi, tradesApi } from '@/lib/api'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses, getChartColors } from '@/lib/theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatPercentage, formatNumber } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'
import { SpiderChart } from '@/components/ui/SpiderChart'
import { motion } from 'framer-motion'
import { TrendingUp, Target, Activity, Brain, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { GiGoldBar } from "react-icons/gi"
import { BackgroundEffects } from '@/components/ui/BackgroundEffects'

export function Statistics() {
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null)
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)
  const chartColors = getChartColors(theme)

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await accountsApi.getAccounts()
      return response.data
    },
  })

  const { data: stats, isLoading } = useQuery({
    queryKey: ['trading-stats', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return null
      const response = await statsApi.getTradingStats(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: dayOfWeekData, isLoading: dayOfWeekLoading } = useQuery({
    queryKey: ['day-of-week-stats', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return []
      const response = await statsApi.getDayOfWeekStats(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: instrumentData, isLoading: instrumentLoading } = useQuery({
    queryKey: ['instrument-stats', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return []
      const response = await statsApi.getInstrumentStats(selectedAccount)
      return response.data
    },
    enabled: !!selectedAccount,
  })

  const { data: recentTradesData, isLoading: recentTradesLoading } = useQuery({
    queryKey: ['recent-trades', selectedAccount],
    queryFn: async () => {
      if (!selectedAccount) return []
      const response = await tradesApi.getTrades(selectedAccount, { limit: 10 })
      return response.data
    },
    enabled: !!selectedAccount,
  })

  // Set default account
  if (accounts && accounts.length > 0 && !selectedAccount) {
    setSelectedAccount(accounts[0].id)
  }

  const COLORS = ['#34d399', '#06b6d4', '#d946ef', '#f59e0b', '#8b5cf6']

  return (
    <div className={`min-h-screen ${themeClasses.background} relative overflow-hidden`}>
      <BackgroundEffects />

      <div className="relative z-10 space-y-8 p-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between pb-6"
        >
          <div className="flex items-center space-x-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="text-amber-500"
            >
              <GiGoldBar className="h-8 w-8" />
            </motion.div>
            <div>
              <h1 className={`text-3xl font-bold ${themeClasses.textPrimary}`}>Trading Statistics</h1>
              <p className={`mt-2 text-sm ${themeClasses.textMuted}`}>
                Detailed performance analysis and trading metrics
              </p>
            </div>
          </div>
          <select
            value={selectedAccount || ''}
            onChange={(e) => setSelectedAccount(Number(e.target.value))}
            className={`rounded-xl ${themeClasses.input} px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50`}
          >
            {accounts?.map((account: any) => (
              <option key={account.id} value={account.id} className={`${themeClasses.backgroundSecondary} ${themeClasses.textSecondary}`}>
                {account.name}
              </option>
            ))}
          </select>
        </motion.div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className={themeClasses.textMuted}>Loading statistics...</div>
          </div>
        ) : stats ? (
          <>
            {/* Key Statistics */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
                <div className="absolute top-2 right-2 w-16 h-16 bg-emerald-500/20 rounded-full blur-xl" />
                <CardContent className="p-6 relative">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>WIN RATE</p>
                      <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                        {formatPercentage(stats.win_rate)}
                      </p>
                      <div className="flex items-center mt-2 text-sm">
                        {stats.win_rate > 50 ? (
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

              <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
                <div className="absolute top-2 right-2 w-16 h-16 bg-cyan-500/20 rounded-full blur-xl" />
                <CardContent className="p-6 relative">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>PROFIT FACTOR</p>
                      <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                        {formatNumber(stats.profit_factor)}
                      </p>
                      <div className="flex items-center mt-2 text-sm">
                        {stats.profit_factor > 1 ? (
                          <>
                            <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                            <span className="text-emerald-400">Profitable</span>
                          </>
                        ) : (
                          <>
                            <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                            <span className="text-rose-400">Loss</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                      <TrendingUp className="h-6 w-6 text-cyan-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
                <div className="absolute top-2 right-2 w-16 h-16 bg-fuchsia-500/20 rounded-full blur-xl" />
                <CardContent className="p-6 relative">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>RISK/REWARD</p>
                      <p className={`text-2xl font-bold ${themeClasses.textPrimary} mt-1`}>
                        1:{formatNumber(stats.risk_reward_ratio)}
                      </p>
                      <div className="flex items-center mt-2 text-sm">
                        {stats.risk_reward_ratio > 1 ? (
                          <>
                            <ArrowUpRight className="h-4 w-4 text-emerald-400 mr-1" />
                            <span className="text-emerald-400">Good Ratio</span>
                          </>
                        ) : (
                          <>
                            <ArrowDownRight className="h-4 w-4 text-rose-400 mr-1" />
                            <span className="text-rose-400">Poor Ratio</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className={`p-3 ${themeClasses.backgroundTertiary} rounded-xl`}>
                      <Target className="h-6 w-6 text-fuchsia-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={`${themeClasses.card} backdrop-blur-sm relative overflow-hidden`}>
                <div className="absolute top-2 right-2 w-16 h-16 bg-emerald-500/20 rounded-full blur-xl" />
                <CardContent className="p-6 relative">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-xs font-medium ${themeClasses.textMuted} uppercase tracking-wider`}>EXPECTANCY</p>
                      <p className={`text-2xl font-bold mt-1 ${
                        stats.expectancy >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {formatCurrency(stats.expectancy)}
                      </p>
                      <div className="flex items-center mt-2 text-sm">
                        {stats.expectancy >= 0 ? (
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
                      <Brain className="h-6 w-6 text-emerald-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

        {/* Middle Section - Recent Activity & Trading Insights */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        >
          {/* Spider Chart */}
          <Card className={`${themeClasses.card} backdrop-blur-sm`}>
            <CardHeader>
              <CardTitle className={themeClasses.textPrimary}>Trading Strengths & Weaknesses</CardTitle>
              <CardDescription className={themeClasses.textMuted}>Comprehensive performance analysis across key metrics</CardDescription>
            </CardHeader>
            <CardContent>
              {stats?.spider_chart ? (
                <SpiderChart data={stats.spider_chart} />
              ) : (
                <div className="flex items-center justify-center h-80">
                  <div className="text-center">
                    <p className={`${themeClasses.textMuted} mb-2`}>Loading performance analysis...</p>
                    <p className={`text-sm ${themeClasses.textMuted}`}>
                      Chart will appear when statistics are calculated
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Trading Insights */}
          <Card className={`${themeClasses.card} backdrop-blur-sm`}>
            <CardHeader>
              <CardTitle className={themeClasses.textPrimary}>Trading Insights</CardTitle>
              <CardDescription className={themeClasses.textMuted}>Performance analysis</CardDescription>
            </CardHeader>
            <CardContent>
              {stats ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-emerald-300 mb-1">Win Rate</p>
                        <p className={`text-xs ${themeClasses.textMuted}`}>
                          {stats.win_rate >= 50 
                            ? `Strong ${stats.win_rate.toFixed(1)}% win rate` 
                            : `${stats.win_rate.toFixed(1)}% win rate - focus on quality trades`
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-500/10 to-fuchsia-500/10 border border-cyan-500/20">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 rounded-full bg-cyan-500/20 flex items-center justify-center mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-cyan-400"></div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-cyan-300 mb-1">Risk Reward</p>
                        <p className={`text-xs ${themeClasses.textMuted}`}>
                          {stats.profit_factor >= 1.5 
                            ? `Excellent risk management (PF: ${stats.profit_factor.toFixed(2)})` 
                            : `Consider improving risk management (PF: ${stats.profit_factor.toFixed(2)})`
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-32">
                  <div className={themeClasses.textMuted}>Loading insights...</div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

          {/* Detailed Statistics */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardHeader>
                <CardTitle className={themeClasses.textPrimary}>Performance Breakdown</CardTitle>
                <CardDescription className={themeClasses.textMuted}>Detailed trading metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} ${themeClasses.cardHover} transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Total Trades</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                        <span className={`text-sm font-semibold ${themeClasses.textPrimary}`}>{stats.total_trades}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} hover:border-emerald-500/20 transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Average Win</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30"></div>
                        <span className="text-sm font-semibold text-emerald-400">
                          {formatCurrency(stats.avg_win)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} hover:border-rose-500/20 transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Average Loss</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500 shadow-lg shadow-rose-500/30"></div>
                        <span className="text-sm font-semibold text-rose-400">
                          -{formatCurrency(stats.avg_loss)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} hover:border-emerald-500/20 transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Largest Win</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30"></div>
                        <span className="text-sm font-semibold text-emerald-400">
                          {formatCurrency(stats.largest_win)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} hover:border-rose-500/20 transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Largest Loss</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500 shadow-lg shadow-rose-500/30"></div>
                        <span className="text-sm font-semibold text-rose-400">
                          {formatCurrency(stats.largest_loss)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} ${themeClasses.cardHover} transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Consecutive Wins</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></div>
                        <span className={`text-sm font-semibold ${themeClasses.textPrimary}`}>{stats.consecutive_wins}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`group p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} ${themeClasses.cardHover} transition-all duration-200`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>Consecutive Losses</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-fuchsia-500 animate-pulse"></div>
                        <span className={`text-sm font-semibold ${themeClasses.textPrimary}`}>{stats.consecutive_losses}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardHeader>
                <CardTitle className={themeClasses.textPrimary}>Trading by Day of Week</CardTitle>
                <CardDescription className={themeClasses.textMuted}>Performance across different days</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {dayOfWeekLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className={themeClasses.textMuted}>Loading day of week data...</div>
                    </div>
                  ) : dayOfWeekData && dayOfWeekData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dayOfWeekData}>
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
                        <CartesianGrid 
                          strokeDasharray="1 3" 
                          stroke={chartColors.gridSubtle} 
                          horizontal={true}
                          vertical={false}
                        />
                        <XAxis 
                          dataKey="day" 
                          stroke={chartColors.axis}
                          fontSize={11}
                          fontWeight={500}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: chartColors.axis }}
                        />
                        <YAxis 
                          tickFormatter={(value) => `$${value.toFixed(0)}`}
                          stroke={chartColors.axis}
                          fontSize={11}
                          fontWeight={500}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: chartColors.axis }}
                          width={60}
                        />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: chartColors.tooltipBg,
                            border: `1px solid ${chartColors.tooltipBorder}`,
                            borderRadius: '16px',
                            color: chartColors.tooltipText,
                            fontSize: '13px',
                            boxShadow: `0 25px 50px -12px ${chartColors.shadowColor}, 0 0 0 1px ${chartColors.shadowBorder}`,
                            backdropFilter: 'blur(16px)'
                          }}
                          cursor={{ fill: chartColors.shadowBorder }}
                          formatter={(value: any, name: string) => [
                            <span style={{ color: chartColors.tooltipText, fontWeight: 'bold' }}>{`$${value.toFixed(2)}`}</span>, 
                            <span style={{ color: chartColors.tooltipTextSecondary }}>{value >= 0 ? 'Profit' : 'Loss'}</span>
                          ]}
                          labelStyle={{ color: chartColors.tooltipTextSecondary, fontWeight: 600 }}
                        />
                        <Bar 
                          dataKey="profit" 
                          radius={[6, 6, 0, 0]}
                          maxBarSize={40}
                        >
                          {dayOfWeekData.map((entry: any, index: number) => (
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
                      <div className="text-center">
                        <p className={`${themeClasses.textMuted} mb-2`}>No day of week data available</p>
                        <p className={`text-sm ${themeClasses.textMuted}`}>
                          Data will appear as you complete trades
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Charts Section */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3"
          >
            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardHeader>
                <CardTitle className={themeClasses.textPrimary}>Trades by Instrument</CardTitle>
                <CardDescription className={themeClasses.textMuted}>Distribution of trades across currency pairs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {instrumentLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className={themeClasses.textMuted}>Loading instrument data...</div>
                    </div>
                  ) : instrumentData && instrumentData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <defs>
                          {COLORS.map((color, index) => (
                            <linearGradient key={`gradient-${index}`} id={`pieGradient${index}`} x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor={color} stopOpacity={0.9}/>
                              <stop offset="100%" stopColor={color} stopOpacity={0.6}/>
                            </linearGradient>
                          ))}
                        </defs>
                        <Pie
                          data={instrumentData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, value }) => `${name}\n${value.toFixed(1)}%`}
                          outerRadius={90}
                          innerRadius={30}
                          fill="#8884d8"
                          dataKey="value"
                          stroke={chartColors.grid}
                          strokeWidth={2}
                        >
                          {instrumentData.map((_: any, index: number) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={`url(#pieGradient${index})`}
                            />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: chartColors.tooltipBg,
                            border: `1px solid ${chartColors.tooltipBorder}`,
                            borderRadius: '16px',
                            color: chartColors.tooltipText,
                            boxShadow: `0 25px 50px -12px ${chartColors.shadowColor}, 0 0 0 1px ${chartColors.shadowBorder}`,
                            backdropFilter: 'blur(16px)'
                          }}
                          formatter={(value: any, name: string) => [`${value.toFixed(1)}%`, 'Distribution']}
                          labelStyle={{ color: '#34d399', fontWeight: 600 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <p className={`${themeClasses.textMuted} mb-2`}>No instrument data available</p>
                        <p className={`text-sm ${themeClasses.textMuted}`}>
                          Data will appear as you trade different instruments
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardHeader>
                <CardTitle className={themeClasses.textPrimary}>Instrument Details</CardTitle>
                <CardDescription className={themeClasses.textMuted}>Trade count by currency pair</CardDescription>
              </CardHeader>
              <CardContent>
                {instrumentLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className={themeClasses.textMuted}>Loading...</div>
                  </div>
                ) : instrumentData && instrumentData.length > 0 ? (
                  <div className="space-y-3">
                    {instrumentData.map((instrument: any, index: number) => (
                      <div key={instrument.name} className="group">
                        <div className={`flex items-center justify-between p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border} ${themeClasses.cardHover} transition-all duration-200`}>
                          <div className="flex items-center space-x-3">
                            <div className="relative">
                              <div 
                                className="w-3 h-3 rounded-full shadow-lg"
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                              <div 
                                className="absolute inset-0 w-3 h-3 rounded-full animate-pulse opacity-75"
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                            </div>
                            <span className={`text-sm font-medium ${themeClasses.textSecondary} group-hover:${themeClasses.textPrimary} transition-colors`}>
                              {instrument.name}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className={`text-sm font-semibold ${themeClasses.textPrimary}`}>
                              {instrument.trades} trades
                            </div>
                            <div className="text-xs font-medium" style={{ color: COLORS[index % COLORS.length] }}>
                              {instrument.value.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className={`${themeClasses.textMuted} mb-2`}>No instrument data available</p>
                    <p className={`text-sm ${themeClasses.textMuted}`}>
                      Start trading to see instrument breakdown
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardHeader>
                <CardTitle className={themeClasses.textPrimary}>Recent Activity</CardTitle>
                <CardDescription className={themeClasses.textMuted}>Latest trading activity</CardDescription>
              </CardHeader>
              <CardContent>
                {recentTradesLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className={themeClasses.textMuted}>Loading recent trades...</div>
                  </div>
                ) : recentTradesData && recentTradesData.length > 0 ? (
                  <div className="space-y-3">
                    {recentTradesData.slice(0, 3).map((trade: any, index: number) => (
                      <div key={index} className={`flex items-center justify-between p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                        <div className="flex items-center space-x-3">
                          <div className={`w-2 h-2 rounded-full animate-pulse ${
                            trade.profit >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}></div>
                          <div>
                            <span className={`text-sm ${themeClasses.textSecondary}`}>{trade.symbol}</span>
                            <span className={`text-xs ${themeClasses.textMuted} ml-2`}>{trade.action}</span>
                          </div>
                        </div>
                        <span className={`text-sm font-semibold ${
                          trade.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {formatCurrency(trade.profit)}
                        </span>
                      </div>
                    ))}
                    {stats && (
                      <div className={`flex items-center justify-between p-3 rounded-xl ${themeClasses.backgroundTertiary} border ${themeClasses.border}`}>
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></div>
                          <span className={`text-sm ${themeClasses.textSecondary}`}>Total Trades</span>
                        </div>
                        <span className={`text-sm ${themeClasses.textMuted}`}>{stats.total_trades}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <p className={`${themeClasses.textMuted} mb-2`}>No recent trades</p>
                      <p className={`text-sm ${themeClasses.textMuted}`}>
                        Sync your account to see recent activity
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Bottom Candlestick Motif */}
          <div className="flex justify-center space-x-1 opacity-20 mt-8">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className={`w-1 ${Math.random() > 0.5 ? 'bg-emerald-500 h-8' : 'bg-rose-500 h-12'}`}
              />
            ))}
          </div>
        </>
      ) : (
          <div className="text-center py-12">
            <h3 className={`mt-2 text-sm font-semibold ${themeClasses.textPrimary}`}>No statistics available</h3>
            <p className={`mt-1 text-sm ${themeClasses.textMuted}`}>
              Sync your account to see trading statistics.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
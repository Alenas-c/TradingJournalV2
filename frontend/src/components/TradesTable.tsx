import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { accountsApi, tradesApi } from '@/lib/api'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses, getChartColors } from '@/lib/theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScreenshotUpload } from '@/components/ui/ScreenshotUpload'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { exportTradesToCSV } from '@/lib/exportUtils'
import { Search, Download, RefreshCw, Bug, TrendingUp, TrendingDown, Clock, Target } from 'lucide-react'
import { GiGoldBar } from "react-icons/gi"
import { motion } from 'framer-motion'
import { BackgroundEffects } from '@/components/ui/BackgroundEffects'

export function TradesTable() {
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(0)
  const pageSize = 50
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)
  const chartColors = getChartColors(theme)
  const queryClient = useQueryClient()

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await accountsApi.getAccounts()
      return response.data
    },
  })

  const { data: trades, isLoading, refetch } = useQuery({
    queryKey: ['trades', selectedAccount, searchTerm, currentPage],
    queryFn: async () => {
      if (!selectedAccount) return []
      const response = await tradesApi.getTrades(selectedAccount, {
        limit: pageSize,
        offset: currentPage * pageSize,
        symbol: searchTerm || undefined,
      })
      return response.data
    },
    enabled: !!selectedAccount,
  })

  // Set default account
  if (accounts && accounts.length > 0 && !selectedAccount) {
    setSelectedAccount(accounts[0].id)
  }

  const handleSync = async () => {
    if (selectedAccount) {
      await tradesApi.syncTrades(selectedAccount)
      refetch()
    }
  }

  const handleDebug = async () => {
    if (selectedAccount) {
      try {
        const response = await tradesApi.debugMyFxBook(selectedAccount)
        console.log('Debug MyFxBook Data:', response.data)
        alert('Debug data logged to console. Check browser dev tools.')
      } catch (error) {
        console.error('Debug error:', error)
        alert('Debug failed. Check console for errors.')
      }
    }
  }

  const handleExport = () => {
    if (!selectedAccount || !trades || trades.length === 0) {
      alert('Please select an account and ensure there are trades to export')
      return
    }
    const currentAccount = accounts?.find((acc: any) => acc.id === selectedAccount)
    if (!currentAccount) {
      alert('Account not found')
      return
    }
    exportTradesToCSV(trades, currentAccount.name)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDuration = (openTime: string, closeTime: string) => {
    if (!openTime || !closeTime) return 'N/A'
    
    const open = new Date(openTime)
    const close = new Date(closeTime)
    const durationMs = close.getTime() - open.getTime()
    
    if (isNaN(durationMs)) return 'N/A'
    
    const days = Math.floor(durationMs / (1000 * 60 * 60 * 24))
    const hours = Math.floor((durationMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60))
    
    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const handleScreenshotChange = (tradeId: number, screenshotPath: string | null) => {
    // Update the local cache to reflect the change
    queryClient.setQueryData(['trades', selectedAccount, searchTerm, currentPage], (oldData: any) => {
      if (!oldData) return oldData
      return oldData.map((trade: any) => 
        trade.id === tradeId 
          ? { ...trade, screenshot_path: screenshotPath }
          : trade
      )
    })
  }



  const totalPages = Math.ceil((trades?.length || 0) / pageSize)

  return (
    <div className={`min-h-screen ${themeClasses.background} relative overflow-hidden`}>
      <BackgroundEffects />

      <div className="relative z-10 space-y-8 p-8">
        {/* Top Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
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
              <h1 className={`text-3xl font-bold ${themeClasses.textPrimary}`}>Trading Journal</h1>
              <p className={`mt-2 text-sm ${themeClasses.textMuted}`}>
                Complete history of all your trades
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="relative">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${themeClasses.textMuted}`} />
              <Input
                type="text"
                placeholder="Search by symbol..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-64 pl-10 ${themeClasses.input}`}
              />
            </div>

            {/* Account Selection */}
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

            {/* Debug API Button */}
            <Button
              onClick={handleDebug}
              disabled={!selectedAccount}
              className={`${themeClasses.buttonSecondary} ${themeClasses.textSecondary} hover:${themeClasses.textPrimary}`}
              variant="outline"
            >
              <Bug className="mr-2 h-4 w-4" />
              Debug API
            </Button>

            {/* Sync Button */}
            <Button
              onClick={handleSync}
              disabled={!selectedAccount}
              className={`${themeClasses.buttonSecondary} ${themeClasses.textSecondary} hover:${themeClasses.textPrimary}`}
              variant="outline"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Sync
            </Button>

            {/* Export Button */}
            <Button
              onClick={handleExport}
              className="bg-fuchsia-600/20 hover:bg-fuchsia-600/30 border-fuchsia-500/30 text-fuchsia-300 hover:text-fuchsia-200"
              variant="outline"
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </motion.div>

        {/* Trades Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className={`${themeClasses.card} backdrop-blur-sm`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className={`${themeClasses.textPrimary} text-2xl`}>Trade History</CardTitle>
                  <CardDescription className={themeClasses.textMuted}>
                    {trades ? `${trades.length} trades found` : 'Loading trades...'}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30"></div>
                    <span className={`text-xs ${themeClasses.textMuted}`}>Win</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-rose-500 shadow-lg shadow-rose-500/30"></div>
                    <span className={`text-xs ${themeClasses.textMuted}`}>Loss</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-zinc-500 shadow-lg shadow-zinc-500/30"></div>
                    <span className={`text-xs ${themeClasses.textMuted}`}>Break Even</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className={themeClasses.textMuted}>Loading trades...</div>
                </div>
              ) : !trades || trades.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Bug className={`h-12 w-12 ${themeClasses.textMuted} mb-4`} />
                  <h3 className={`text-lg font-semibold ${themeClasses.textPrimary} mb-2`}>No trades found</h3>
                  <p className={`text-sm ${themeClasses.textMuted} text-center max-w-md`}>
                    {searchTerm 
                      ? `No trades found matching "${searchTerm}". Try a different search term.`
                      : 'No trades available for this account. Sync your account to import trades.'
                    }
                  </p>
                </div>
              ) : (
                <>
                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className={`border-b ${themeClasses.border}`}>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Symbol</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Action</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Volume</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Open Price</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Close Price</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Profit/Loss</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Duration</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Open Time</th>
                          <th className={`text-left py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider`}>Close Time</th>
                          <th className={`text-center py-4 px-6 text-xs font-semibold ${themeClasses.textMuted} uppercase tracking-wider w-32`}>Screenshot</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trades.map((trade: any, index: number) => (
                          <motion.tr
                            key={trade.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className={`border-b ${themeClasses.border} hover:${themeClasses.backgroundSecondary} transition-colors duration-150 group`}
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-3">
                                <div className={`w-2 h-2 rounded-full ${
                                  (trade.profit || 0) > 0 
                                    ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30' 
                                    : (trade.profit || 0) < 0 
                                    ? 'bg-rose-500 shadow-lg shadow-rose-500/30' 
                                    : 'bg-zinc-500 shadow-lg shadow-zinc-500/30'
                                }`}></div>
                                <span className={`font-medium ${themeClasses.textPrimary} group-hover:text-emerald-400 transition-colors`}>
                                  {trade.symbol}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-2">
                                {trade.action === 'buy' ? (
                                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                                ) : (
                                  <TrendingDown className="h-4 w-4 text-rose-400" />
                                )}
                                <span className={`text-sm font-medium ${
                                  trade.action === 'buy' ? 'text-emerald-400' : 'text-rose-400'
                                } uppercase`}>
                                  {trade.action}
                                </span>
                              </div>
                            </td>
                            <td className={`py-4 px-6 text-sm ${themeClasses.textSecondary} font-mono`}>
                              {trade.volume != null ? formatNumber(trade.volume) : '0.00'}
                            </td>
                            <td className={`py-4 px-6 text-sm ${themeClasses.textSecondary} font-mono`}>
                              {trade.opening_price != null ? formatNumber(trade.opening_price) : '0.00'}
                            </td>
                            <td className={`py-4 px-6 text-sm ${themeClasses.textSecondary} font-mono`}>
                              {trade.closing_price != null ? formatNumber(trade.closing_price) : '0.00'}
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-2">
                                {trade.profit != null && trade.profit !== 0 && (
                                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    trade.profit > 0 
                                      ? 'bg-emerald-500/20 text-emerald-300' 
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}>
                                    {trade.profit > 0 ? '+' : ''}{formatNumber(Math.abs(trade.profit))}$
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-2">
                                <Clock className={`h-4 w-4 ${themeClasses.textMuted}`} />
                                <span className={`text-sm ${themeClasses.textSecondary} font-mono`}>
                                  {formatDuration(trade.open_time, trade.close_time)}
                                </span>
                              </div>
                            </td>
                            <td className={`py-4 px-6 text-sm ${themeClasses.textSecondary} font-mono`}>
                              {trade.open_time ? formatDate(trade.open_time) : 'N/A'}
                            </td>
                            <td className={`py-4 px-6 text-sm ${themeClasses.textSecondary} font-mono`}>
                              {trade.close_time ? formatDate(trade.close_time) : 'N/A'}
                            </td>
                            <td className="py-4 px-6 text-center">
                              <ScreenshotUpload
                                tradeId={trade.id}
                                currentScreenshot={trade.screenshot_path}
                                onScreenshotChange={(screenshotPath) => handleScreenshotChange(trade.id, screenshotPath)}
                                className="justify-center"
                              />
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className={`flex items-center justify-between px-6 py-4 border-t ${themeClasses.border}`}>
                      <div className={`text-sm ${themeClasses.textMuted}`}>
                        Page {currentPage + 1} of {totalPages}
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                          disabled={currentPage === 0}
                          variant="outline"
                          size="sm"
                          className={`${themeClasses.buttonSecondary} ${themeClasses.textSecondary}`}
                        >
                          Previous
                        </Button>
                        <Button
                          onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                          disabled={currentPage === totalPages - 1}
                          variant="outline"
                          size="sm"
                          className={`${themeClasses.buttonSecondary} ${themeClasses.textSecondary}`}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Bottom Stats */}
        {trades && trades.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <Target className="h-8 w-8 text-emerald-400" />
                  <div>
                    <p className={`text-sm font-medium ${themeClasses.textMuted}`}>Total Trades</p>
                    <p className={`text-2xl font-bold ${themeClasses.textPrimary}`}>{trades.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <TrendingUp className="h-8 w-8 text-emerald-400" />
                  <div>
                    <p className={`text-sm font-medium ${themeClasses.textMuted}`}>Winning Trades</p>
                    <p className={`text-2xl font-bold ${themeClasses.textPrimary}`}>
                      {trades.filter((t: any) => (t.profit || 0) > 0).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <TrendingDown className="h-8 w-8 text-rose-400" />
                  <div>
                    <p className={`text-sm font-medium ${themeClasses.textMuted}`}>Losing Trades</p>
                    <p className={`text-2xl font-bold ${themeClasses.textPrimary}`}>
                      {trades.filter((t: any) => (t.profit || 0) < 0).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`${themeClasses.card} backdrop-blur-sm`}>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center">
                    <span className="text-white text-sm font-bold">%</span>
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${themeClasses.textMuted}`}>Win Rate</p>
                    <p className={`text-2xl font-bold ${themeClasses.textPrimary}`}>
                      {trades.length > 0 
                        ? `${((trades.filter((t: any) => (t.profit || 0) > 0).length / trades.length) * 100).toFixed(1)}%`
                        : '0%'
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
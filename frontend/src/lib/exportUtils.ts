// Export utility functions for trading journal data

export interface TradeData {
  id: number
  symbol: string
  action: string
  volume: number
  opening_price: number
  closing_price?: number
  open_time: string
  close_time?: string
  profit: number
  pips?: number
}

export interface OverviewStats {
  win_rate: number
  avg_r_trade: number
  total_trades: number
  profit_factor: number
  largest_win: number
  largest_loss: number
  risk_reward_ratio?: number
  expectancy?: number
  avg_win?: number
  avg_loss?: number
  consecutive_wins?: number
  consecutive_losses?: number
}

export interface MonthlyReturnData {
  monthly_return: number
  month: string
}

export interface BestStreakData {
  consecutive_wins: number
  current_streak: number
  current_streak_type: string
}

export interface AllTimeReturnData {
  all_time_return: number
  total_profit: number
}

export interface EquityCurveData {
  date: string
  value: number
}

export interface DayOfWeekData {
  day: string
  profit: number
}

export interface CalendarData {
  date: string
  daily_pnl: number
  trades_count: number
}

// Export trades to CSV
export const exportTradesToCSV = (trades: TradeData[], accountName: string): void => {
  if (!trades || trades.length === 0) {
    alert('No trades to export')
    return
  }

  const headers = [
    'Symbol',
    'Action',
    'Volume (Lots)',
    'Open Price',
    'Close Price',
    'Open Time',
    'Close Time',
    'Duration (Hours)',
    'Pips',
    'Profit/Loss ($)',
    'Profit/Loss (%)'
  ]

  const csvData = trades.map(trade => {
    const openTime = new Date(trade.open_time)
    const closeTime = trade.close_time ? new Date(trade.close_time) : null
    const duration = closeTime 
      ? ((closeTime.getTime() - openTime.getTime()) / (1000 * 60 * 60)).toFixed(2)
      : 'Open'
    
    const profitPercent = trade.profit !== 0 
      ? ((trade.profit / Math.abs(trade.profit)) * 100).toFixed(2)
      : '0.00'

    return [
      trade.symbol,
      trade.action.toUpperCase(),
      trade.volume.toFixed(2),
      trade.opening_price.toFixed(5),
      trade.closing_price ? trade.closing_price.toFixed(5) : '--',
      openTime.toLocaleString(),
      closeTime ? closeTime.toLocaleString() : '--',
      duration,
      trade.pips ? trade.pips.toFixed(1) : '--',
      trade.profit.toFixed(2),
      profitPercent
    ]
  })

  const csvContent = [
    headers.join(','),
    ...csvData.map(row => row.join(','))
  ].join('\n')

  downloadCSV(csvContent, `trades_${accountName}_${new Date().toISOString().split('T')[0]}.csv`)
}

// Export overview data to CSV
export const exportOverviewToCSV = (
  stats: OverviewStats,
  monthlyReturn: MonthlyReturnData,
  bestStreak: BestStreakData,
  allTimeReturn: AllTimeReturnData,
  equityCurve: EquityCurveData[],
  dailyPnl: DayOfWeekData[],
  calendar: CalendarData[],
  accountName: string
): void => {
  const csvContent = [
    'Trading Journal Overview Report',
    `Account: ${accountName}`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
    'Key Performance Indicators',
    `Win Rate,${stats?.win_rate?.toFixed(2)}%`,
    `Average R/Trade,${stats?.avg_r_trade?.toFixed(2)}R`,
    `Total Trades,${stats?.total_trades || 0}`,
    `Profit Factor,${stats?.profit_factor?.toFixed(2) || '0.00'}`,
    `Largest Win,$${stats?.largest_win?.toFixed(2) || '0.00'}`,
    `Largest Loss,$${stats?.largest_loss?.toFixed(2) || '0.00'}`,
    '',
    'Monthly Performance',
    `Monthly Return,${monthlyReturn?.monthly_return?.toFixed(2)}%`,
    `Month,${monthlyReturn?.month || 'Current Month'}`,
    '',
    'Streak Information',
    `Best Consecutive Wins,${bestStreak?.consecutive_wins || 0}`,
    `Current Streak,${bestStreak?.current_streak || 0}`,
    `Current Streak Type,${bestStreak?.current_streak_type || 'None'}`,
    '',
    'All Time Performance',
    `All Time Return,${allTimeReturn?.all_time_return?.toFixed(2)}%`,
    `Total Profit,$${allTimeReturn?.total_profit?.toFixed(2) || '0.00'}`,
    '',
    'Daily P&L by Day of Week',
    'Day,Profit/Loss ($)',
    ...(dailyPnl?.map(day => `${day.day},${day.profit.toFixed(2)}`) || []),
    '',
    'Equity Curve Data',
    'Date,Equity Value ($)',
    ...(equityCurve?.map(point => `${point.date},${point.value.toFixed(2)}`) || []),
    '',
    'Trading Calendar Data',
    'Date,Daily P&L ($),Trades Count',
    ...(calendar?.map(day => `${day.date},${day.daily_pnl.toFixed(2)},${day.trades_count}`) || [])
  ].join('\n')

  downloadCSV(csvContent, `overview_${accountName}_${new Date().toISOString().split('T')[0]}.csv`)
}

// Export statistics to CSV
export const exportStatisticsToCSV = (
  stats: OverviewStats,
  dayOfWeekData: DayOfWeekData[],
  instrumentData: any[],
  accountName: string
): void => {
  const csvContent = [
    'Trading Statistics Report',
    `Account: ${accountName}`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
    'Performance Metrics',
    `Win Rate,${stats?.win_rate?.toFixed(2)}%`,
    `Profit Factor,${stats?.profit_factor?.toFixed(2) || '0.00'}`,
    `Risk/Reward Ratio,${stats?.risk_reward_ratio?.toFixed(2) || '0.00'}`,
    `Expectancy,$${stats?.expectancy?.toFixed(2) || '0.00'}`,
    `Total Trades,${stats?.total_trades || 0}`,
    `Average Win,$${stats?.avg_win?.toFixed(2) || '0.00'}`,
    `Average Loss,$${stats?.avg_loss?.toFixed(2) || '0.00'}`,
    `Largest Win,$${stats?.largest_win?.toFixed(2) || '0.00'}`,
    `Largest Loss,$${stats?.largest_loss?.toFixed(2) || '0.00'}`,
    `Consecutive Wins,${stats?.consecutive_wins || 0}`,
    `Consecutive Losses,${stats?.consecutive_losses || 0}`,
    '',
    'Performance by Day of Week',
    'Day,Profit/Loss ($)',
    ...(dayOfWeekData?.map(day => `${day.day},${day.profit.toFixed(2)}`) || []),
    '',
    'Trades by Instrument',
    'Instrument,Trades Count,Percentage',
    ...(instrumentData?.map(instrument => `${instrument.name},${instrument.trades},${instrument.value.toFixed(1)}%`) || [])
  ].join('\n')

  downloadCSV(csvContent, `statistics_${accountName}_${new Date().toISOString().split('T')[0]}.csv`)
}

// Helper function to download CSV
const downloadCSV = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  } else {
    // Fallback for older browsers
    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(content)
    window.open(csvContent)
  }
}

// Export to JSON (alternative format)
export const exportToJSON = (data: any, filename: string): void => {
  const jsonContent = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json' })
  const link = document.createElement('a')
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}

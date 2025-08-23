import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { accountsApi, statsApi } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function TradingCalendar() {
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null)
  const [currentDate, setCurrentDate] = useState(new Date())

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await accountsApi.getAccounts()
      return response.data
    },
  })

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

  // Set default account
  if (accounts && accounts.length > 0 && !selectedAccount) {
    setSelectedAccount(accounts[0].id)
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate)
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1)
    } else {
      newDate.setMonth(newDate.getMonth() + 1)
    }
    setCurrentDate(newDate)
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
    
    return days
  }

  const getDayData = (day: number) => {
    if (!calendar) return null
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return calendar.days.find((d: any) => d.date === dateStr)
  }

  const getDayColor = (dayData: any) => {
    if (!dayData) return 'bg-white'
    if (dayData.daily_pnl > 0) return 'bg-green-100 border-green-300'
    if (dayData.daily_pnl < 0) return 'bg-red-100 border-red-300'
    return 'bg-gray-50'
  }

  const days = getDaysInMonth(currentDate)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Trading Calendar</h1>
          <p className="mt-2 text-sm text-gray-600">
            Daily P/L overview across your trading months
          </p>
        </div>
        <select
          value={selectedAccount || ''}
          onChange={(e) => setSelectedAccount(Number(e.target.value))}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        >
          {accounts?.map((account: any) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </CardTitle>
              <CardDescription>Daily P/L overview</CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => navigateMonth('prev')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigateMonth('next')}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 mb-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                {day}
              </div>
            ))}
            {days.map((day, index) => {
              if (day === null) {
                return <div key={index} className="p-2 h-20" />
              }
              
              const dayData = getDayData(day)
              const dayColor = getDayColor(dayData)
              
              return (
                <div
                  key={day}
                  className={`p-2 h-20 border rounded-lg ${dayColor} cursor-pointer hover:shadow-md transition-shadow`}
                >
                  <div className="text-sm font-medium text-gray-900">{day}</div>
                  {dayData && (
                    <div className="mt-1">
                      <div className={`text-xs font-medium ${
                        dayData.daily_pnl >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(dayData.daily_pnl)}
                      </div>
                      <div className={`text-xs ${
                        dayData.daily_pnl_percent >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatPercentage(dayData.daily_pnl_percent)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {dayData.trades_count} trades
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center space-x-6 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
              <span>Profitable Day</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-100 border border-red-300 rounded"></div>
              <span>Loss Day</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-gray-50 border border-gray-200 rounded"></div>
              <span>No Trades</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses, getChartColors } from '@/lib/theme'
import { motion } from 'framer-motion'

interface SpiderChartData {
  win_rate: number
  risk_reward_ratio: number
  profit_factor: number
  avg_trade_duration: number
  instrument_diversification: number
  drawdown_control: number
  trade_frequency: number
  expectancy: number
}

interface SpiderChartProps {
  data: SpiderChartData
  className?: string
}

export function SpiderChart({ data, className = '' }: SpiderChartProps) {
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)
  const chartColors = getChartColors(theme)

  // Transform data for RadarChart with better trading metrics (removed Risk Control)
  const chartData = [
    { subject: 'Win Rate', value: data.win_rate, fullMark: 100 },
    { subject: 'Risk/Reward', value: data.risk_reward_ratio, fullMark: 100 },
    { subject: 'Profit Factor', value: data.profit_factor, fullMark: 100 },
    { subject: 'Consistency', value: data.drawdown_control, fullMark: 100 },
    { subject: 'Discipline', value: data.trade_frequency, fullMark: 100 },
    { subject: 'Expectancy', value: data.expectancy, fullMark: 100 },
    { subject: 'Edge', value: Math.min(100, (data.win_rate + data.profit_factor) / 2), fullMark: 100 },
  ]

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className={`${className}`}
    >
      <div className="h-96 relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
            <defs>
              <linearGradient id="spiderGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="50%" stopColor="#1d4ed8" stopOpacity={0.6}/>
                <stop offset="100%" stopColor="#1e40af" stopOpacity={0.4}/>
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge> 
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            
            <PolarGrid 
              stroke={theme === 'dark' ? '#4b5563' : '#6b7280'} 
              strokeWidth={2}
              strokeOpacity={0.8}
              gridType="polygon"
              radialLines={true}
            />
            
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ 
                fill: chartColors.axis, 
                fontSize: 12, 
                fontWeight: 600 
              }}
            />
            
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={false}
              tickCount={6}
              axisLine={false}
            />
            
            <Radar
              name="Trading Performance"
              dataKey="value"
              stroke="#3b82f6"
              fill="url(#spiderGradient)"
              strokeWidth={3}
              dot={{ 
                fill: '#3b82f6', 
                strokeWidth: 2, 
                stroke: '#ffffff', 
                r: 5,
                filter: 'url(#glow)'
              }}
              activeDot={{ 
                fill: '#1d4ed8', 
                stroke: '#ffffff', 
                strokeWidth: 3, 
                r: 7,
                filter: 'url(#glow)'
              }}
            />
            
            <Tooltip
              contentStyle={{
                backgroundColor: chartColors.tooltipBg,
                border: `1px solid ${chartColors.tooltipBorder}`,
                borderRadius: '16px',
                color: chartColors.tooltipText,
                fontSize: '13px',
                boxShadow: `0 25px 50px -12px ${chartColors.shadowColor}, 0 0 0 1px ${chartColors.shadowBorder}`,
                backdropFilter: 'blur(16px)',
                padding: '12px 16px'
              }}
              formatter={(value: any, name: string, props: any) => {
                const subject = props?.payload?.subject
                let displayValue = `${Math.round(value)}%`
                let label = 'Score'
                
                // Show actual values for certain metrics with improved scaling
                if (subject === 'Risk/Reward') {
                  // Convert back using correct RR scaling: 1:1 = 50%
                  let actualRatio = 0
                  if (value < 50) {
                    actualRatio = value / 50  // 0-49% maps to 0-0.99
                  } else if (value === 50) {
                    actualRatio = 1  // Exactly 50% = 1:1
                  } else {
                    actualRatio = 1 + ((value - 50) / 50) * 4  // 51-100% maps to 1.1-5
                  }
                  displayValue = `1:${Math.max(0, actualRatio).toFixed(1)}`
                  label = 'Ratio'
                } else if (subject === 'Profit Factor') {
                  // Convert back using new scaling logic
                  let actualFactor = 0
                  if (value === 0) {
                    actualFactor = 1.0  // Loss
                  } else if (value <= 50) {
                    actualFactor = 1 + (value / 100)  // 0-50% maps to 1.0-1.5
                  } else {
                    actualFactor = 1.5 + (value - 50) / 100  // 50-100% maps to 1.5+
                  }
                  displayValue = actualFactor.toFixed(2)
                  label = 'Factor'
                } else if (subject === 'Discipline') {
                  // Convert back from normalized value (assuming max 50/month = 100%)
                  const actualFreq = (value / 100) * 50
                  displayValue = `${actualFreq.toFixed(1)}/mo`
                  label = 'Trades'
                }
                
                return [
                  <span style={{ 
                    color: '#3b82f6', 
                    fontWeight: 'bold' 
                  }}>{displayValue}</span>, 
                  <span style={{ 
                    color: chartColors.tooltipTextSecondary 
                  }}>{label}</span>
                ]
              }}
              labelStyle={{ 
                color: chartColors.tooltipText, 
                fontWeight: 600,
                marginBottom: '4px'
              }}
              labelFormatter={(label) => {
                const descriptions: { [key: string]: string } = {
                  'Win Rate': 'Percentage of winning trades',
                  'Risk/Reward': 'Average reward per unit of risk',
                  'Profit Factor': 'Gross profit ÷ Gross loss',
                  'Consistency': 'Drawdown control - ability to limit consecutive losses and maintain steady equity growth',
                  'Discipline': 'Trading frequency and execution quality',
                  'Expectancy': 'Expected profit per trade',
                  'Edge': 'Statistical advantage - calculated from win rate and profit factor combined'
                }
                return (
                  <div>
                    <div style={{ fontWeight: 'bold', color: chartColors.tooltipText }}>
                      {label}
                    </div>
                    <div style={{ 
                      fontSize: '11px', 
                      color: chartColors.tooltipTextSecondary,
                      marginTop: '2px'
                    }}>
                      {descriptions[label]}
                    </div>
                  </div>
                )
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
        
        {/* Performance indicator in center */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className={`text-lg font-bold ${themeClasses.textPrimary} opacity-30`}>
              {Math.round((
                data.win_rate + 
                data.risk_reward_ratio + 
                data.profit_factor + 
                data.drawdown_control + 
                data.trade_frequency + 
                data.expectancy +
                Math.min(100, (data.win_rate + data.profit_factor) / 2)
              ) / 7)}%
            </div>
            <div className={`text-xs ${themeClasses.textMuted} opacity-20`}>
              Overall
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

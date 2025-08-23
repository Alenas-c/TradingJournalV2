import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses } from '@/lib/theme'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BackgroundEffects } from '@/components/ui/BackgroundEffects'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      await login(email, password)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center ${themeClasses.background} py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden`}>
      <BackgroundEffects />
      <Card className={`w-full max-w-md ${themeClasses.card} backdrop-blur-sm relative z-10`}>
        <CardHeader className="text-center">
          <CardTitle className={`text-3xl font-bold ${themeClasses.textPrimary}`}>Trading Journal</CardTitle>
          <CardDescription className={themeClasses.textMuted}>
            Sign in with your MyFxBook credentials
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className={`block text-sm font-medium ${themeClasses.textSecondary} mb-1`}>
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your MyFxBook email"
                required
                disabled={isLoading}
                className={themeClasses.input}
              />
            </div>
            <div>
              <label htmlFor="password" className={`block text-sm font-medium ${themeClasses.textSecondary} mb-1`}>
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your MyFxBook password"
                required
                disabled={isLoading}
                className={themeClasses.input}
              />
            </div>
            {error && (
              <div className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                {error}
              </div>
            )}
            <Button
              type="submit"
              className={`w-full ${themeClasses.buttonPrimary}`}
              disabled={isLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <div className={`mt-6 text-center text-sm ${themeClasses.textMuted}`}>
            <p>
              This app connects to your MyFxBook account to automatically sync your trading data.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
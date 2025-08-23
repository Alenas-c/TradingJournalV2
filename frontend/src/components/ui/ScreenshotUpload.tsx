import { useState, useRef, useEffect } from 'react'
import { Button } from './button'
import { tradesApi } from '@/lib/api'
import { useTheme } from '@/contexts/ThemeContext'
import { getThemeClasses } from '@/lib/theme'
import { Camera, X, Eye, Upload, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'

interface ScreenshotUploadProps {
  tradeId: number
  currentScreenshot?: string | null
  onScreenshotChange: (screenshotPath: string | null) => void
  className?: string
}

export function ScreenshotUpload({ 
  tradeId, 
  currentScreenshot, 
  onScreenshotChange,
  className = '' 
}: ScreenshotUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { theme } = useTheme()
  const themeClasses = getThemeClasses(theme)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB')
      return
    }

    setIsUploading(true)
    try {
      const response = await tradesApi.uploadScreenshot(tradeId, file)
      onScreenshotChange(response.data.path)
    } catch (error: any) {
      console.error('Upload error:', error)
      alert(error.response?.data?.detail || 'Failed to upload screenshot')
    } finally {
      setIsUploading(false)
      // Clear the input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDelete = async () => {
    if (!currentScreenshot) return
    
    if (!confirm('Are you sure you want to delete this screenshot?')) return

    try {
      await tradesApi.deleteScreenshot(tradeId)
      onScreenshotChange(null)
    } catch (error: any) {
      console.error('Delete error:', error)
      alert(error.response?.data?.detail || 'Failed to delete screenshot')
    }
  }

  const getImageUrl = (path: string) => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
    return `${API_BASE_URL}/${path}`
  }

  // Keyboard shortcuts for modal
  useEffect(() => {
    if (!showPreview) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPreview(false)
      } else if (e.key === 'd' || e.key === 'D') {
        if (currentScreenshot) {
          const link = document.createElement('a')
          link.href = getImageUrl(currentScreenshot)
          link.download = `trade-screenshot-${Date.now()}.png`
          link.click()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showPreview, currentScreenshot])

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      {currentScreenshot ? (
        <div className="flex items-center space-x-2">
          {/* Preview Button */}
          <Button
            onClick={() => setShowPreview(true)}
            variant="outline"
            size="sm"
            className="bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/20 transition-all duration-200"
            title="View Screenshot"
          >
            <Eye className="h-4 w-4" />
          </Button>
          
          {/* Delete Button */}
          <Button
            onClick={handleDelete}
            variant="outline"
            size="sm"
            className="bg-rose-500/10 border-rose-500/30 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 transition-all duration-200"
            title="Delete Screenshot"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          variant="outline"
          size="sm"
          className="bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/20 transition-all duration-200 disabled:opacity-50"
          title="Upload Screenshot"
        >
          {isUploading ? (
            <Upload className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
        </Button>
      )}

      {/* Preview Modal */}
      {showPreview && currentScreenshot && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowPreview(false)}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            className="relative w-full h-full max-w-7xl max-h-[95vh] bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl overflow-hidden shadow-2xl border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/50 to-transparent p-6 flex items-center justify-between">
              <h3 className="text-white text-lg font-semibold">Trade Screenshot</h3>
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => {
                    const link = document.createElement('a')
                    link.href = getImageUrl(currentScreenshot)
                    link.download = `trade-screenshot-${Date.now()}.png`
                    link.click()
                  }}
                  className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-sm"
                  size="sm"
                >
                  <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download
                </Button>
                <Button
                  onClick={() => setShowPreview(false)}
                  className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-sm"
                  size="sm"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Image Container */}
            <div className="w-full h-full flex items-center justify-center p-8 pt-20">
              <img
                src={getImageUrl(currentScreenshot)}
                alt="Trade Screenshot"
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                style={{ 
                  imageRendering: 'auto' as const,
                  filter: 'contrast(1.02) brightness(1.02)'
                }}
                onError={(e) => {
                  console.error('Image load error:', e)
                  setShowPreview(false)
                  alert('Failed to load image')
                }}
              />
            </div>

            {/* Bottom info */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-6 pointer-events-none">
              <div className="flex items-center justify-center space-x-6 text-white/60 text-sm">
                <div className="flex items-center space-x-2">
                  <kbd className="px-2 py-1 bg-white/10 rounded text-xs">ESC</kbd>
                  <span>Close</span>
                </div>
                <div className="flex items-center space-x-2">
                  <kbd className="px-2 py-1 bg-white/10 rounded text-xs">D</kbd>
                  <span>Download</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}


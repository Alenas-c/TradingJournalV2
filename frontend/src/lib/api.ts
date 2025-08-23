import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
}

// Accounts API
export const accountsApi = {
  getAccounts: () => api.get('/accounts/'),
  syncAccounts: () => api.post('/accounts/sync'),
  getAccount: (id: number) => api.get(`/accounts/${id}`),
}

// Trades API
export const tradesApi = {
  getTrades: (accountId: number, params?: any) =>
    api.get(`/trades/${accountId}`, { params }),
  syncTrades: (accountId: number) => api.post(`/trades/${accountId}/sync`),
  debugMyFxBook: (accountId: number) => api.get(`/trades/${accountId}/debug-myfxbook`),
  uploadScreenshot: (tradeId: number, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/trades/${tradeId}/screenshot`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  deleteScreenshot: (tradeId: number) => api.delete(`/trades/${tradeId}/screenshot`),
}

// Stats API
export const statsApi = {
  getTradingStats: (accountId: number) => api.get(`/stats/${accountId}/trading`),
  getTradingCalendar: (accountId: number, year: number, month: number) =>
    api.get(`/stats/${accountId}/calendar`, { params: { year, month } }),
  getEquityCurve: (accountId: number, days: number = 90) =>
    api.get(`/stats/${accountId}/equity-curve`, { params: { days } }),
  getTradingEquityCurve: (accountId: number, days: number = 90) =>
    api.get(`/stats/${accountId}/trading-equity-curve`, { params: { days } }),
  getDayOfWeekStats: (accountId: number) => api.get(`/stats/${accountId}/day-of-week`),
  getInstrumentStats: (accountId: number) => api.get(`/stats/${accountId}/instruments`),
  getMonthlyReturn: (accountId: number) => api.get(`/stats/${accountId}/monthly-return`),
  getBestStreak: (accountId: number) => api.get(`/stats/${accountId}/best-streak`),
  getAllTimeReturn: (accountId: number) => api.get(`/stats/${accountId}/all-time-return`),
}

// Notes API
export const notesApi = {
  createTradeNote: (data: any) => api.post('/notes/trades', data),
  updateTradeNote: (id: number, data: any) => api.put(`/notes/trades/${id}`, data),
  deleteTradeNote: (id: number) => api.delete(`/notes/trades/${id}`),
  uploadScreenshot: (noteId: number, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/notes/trades/${noteId}/screenshot`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  createPsychologyNote: (data: any) => api.post('/notes/psychology', data),
  getPsychologyNotes: (params?: any) => api.get('/notes/psychology', { params }),
  updatePsychologyNote: (id: number, data: any) =>
    api.put(`/notes/psychology/${id}`, data),
  deletePsychologyNote: (id: number) => api.delete(`/notes/psychology/${id}`),
}

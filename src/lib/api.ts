import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

export const api = axios.create({ baseURL: BASE_URL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('platform_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshing: Promise<string | null> | null = null

async function tryRefresh(): Promise<string | null> {
  const rt = localStorage.getItem('platform_refresh_token')
  if (!rt) return null
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const token = data.accessToken ?? data.access_token
    if (token) {
      localStorage.setItem('platform_token', token)
      if (data.refreshToken) localStorage.setItem('platform_refresh_token', data.refreshToken)
    }
    return token ?? null
  } catch {
    return null
  }
}

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      if (!refreshing) refreshing = tryRefresh().finally(() => { refreshing = null })
      const newToken = await refreshing
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      }
      localStorage.removeItem('platform_auth')
      localStorage.removeItem('platform_token')
      localStorage.removeItem('platform_refresh_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

// Auth
export const login = (email: string, password: string) =>
  api.post('/auth/login', { email, password }).then((r) => r.data)

export const resendVerification = (email: string) =>
  api.post('/auth/resend-code', { email }).then((r) => r.data)

export const deleteUser = (id: string) =>
  api.delete(`/platform/users/${id}`).then((r) => r.data)

// Stats
export const getStats = () =>
  api.get('/platform/stats').then((r) => r.data).catch(() => null)

// Analytics
export const getAnalytics = () =>
  api.get('/platform/analytics').then((r) => r.data).catch(() => null)

// Users
export const getUsers = (page = 1, search = '') =>
  api.get('/platform/users', { params: { page, search } }).then((r) => r.data)

// Messes
export const getMesses = (page = 1, search = '') =>
  api.get('/platform/messes', { params: { page, search } }).then((r) => r.data)

export const getMessDetail = (id: string) =>
  api.get(`/platform/messes/${id}`).then((r) => r.data)

export const deleteMess = (id: string) =>
  api.delete(`/platform/messes/${id}`).then((r) => r.data)

// Support tickets
export const getTickets = (status = '') =>
  api.get('/support/tickets/all', { params: status ? { status } : {} }).then((r) => r.data).catch(() => [])

export const updateTicketStatus = (id: string, status: string) =>
  api.patch(`/support/tickets/${id}/admin-status`, { status }).then((r) => r.data)

export const replyTicket = (id: string, message: string) =>
  api.post(`/support/tickets/${id}/admin-reply`, { message }).then((r) => r.data)

// Ads config
export const getAdsConfig = () =>
  api.get('/config/ads').then((r) => r.data)

export const setAdsEnabled = (enabled: boolean) =>
  api.patch('/config/ads', { enabled }).then((r) => r.data)

// Notifications
export const sendBroadcast = (title: string, message: string) =>
  api.post('/platform/notifications/broadcast', { title, message }).then((r) => r.data)

export const sendUserNotification = (userId: string, title: string, message: string) =>
  api.post(`/platform/notifications/user/${userId}`, { title, message }).then((r) => r.data)

// Live users
export const getLiveUsers = () =>
  api.get('/platform/live-users').then((r) => r.data as { liveUsers: number; asOf: string })

// Subscriptions
export const getSubscriptions = (status = 'ALL') =>
  api.get('/platform/subscriptions', { params: { status } }).then((r) => r.data)

export const approvePayment = (id: string, adminNote?: string) =>
  api.post(`/platform/subscriptions/${id}/approve`, { adminNote }).then((r) => r.data)

export const rejectPayment = (id: string, adminNote?: string) =>
  api.post(`/platform/subscriptions/${id}/reject`, { adminNote }).then((r) => r.data)

export const setMessSubscription = (messId: string, plan: 'FREE' | 'PREMIUM', days?: number) =>
  api.post(`/platform/messes/${messId}/subscription`, { plan, days }).then((r) => r.data)

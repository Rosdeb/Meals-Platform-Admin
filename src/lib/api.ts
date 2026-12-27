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
export const getUsers = (page = 1, search = '', provider = '') =>
  api.get('/platform/users', { params: { page, search, provider } }).then((r) => r.data)

// Messes
export const getMesses = (page = 1, search = '') =>
  api.get('/platform/messes', { params: { page, search } }).then((r) => r.data)

export const getMessDetail = (id: string) =>
  api.get(`/platform/messes/${id}`).then((r) => r.data)

export const deleteMess = (id: string) =>
  api.delete(`/platform/messes/${id}`).then((r) => r.data)

// Support tickets
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
export type TicketSource = 'APP' | 'WEB'
export type TicketCategory = 'GENERAL' | 'ACCOUNT' | 'BILLING' | 'BUG' | 'FEATURE' | 'DATA'
export type SupportReply = { id: string; message: string; isAdmin: boolean; createdAt: string }
export type SupportTicket = {
  id: string
  reference: string | null
  /** null = sent from the public website form without an account */
  userId: string | null
  userName: string
  userEmail: string
  phone: string | null
  category: TicketCategory
  source: TicketSource
  subject: string
  message: string
  status: TicketStatus
  createdAt: string
  updatedAt: string
  replies: SupportReply[]
}
export type TicketFilters = { status?: string; source?: string; category?: string; search?: string }

/** Throws on error (e.g. 403 when this account isn't in the backend's PLATFORM_ADMIN_EMAILS). */
export const getTickets = (filters: TicketFilters = {}) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  return api.get('/support/tickets/all', { params }).then((r) => r.data as SupportTicket[])
}

export const getTicketCounts = () =>
  api.get('/support/tickets/counts').then((r) => r.data as Record<TicketStatus, number>)

export const updateTicketStatus = (id: string, status: string) =>
  api.patch(`/support/tickets/${id}/admin-status`, { status }).then((r) => r.data)

export const replyTicket = (id: string, message: string) =>
  api.post(`/support/tickets/${id}/admin-reply`, { message }).then((r) => r.data)

// Ads config
export const getAdsConfig = () =>
  api.get('/config/ads').then((r) => r.data)

export const setAdsEnabled = (enabled: boolean) =>
  api.patch('/config/ads', { enabled }).then((r) => r.data)

export type AdsConfig = {
  adsEnabled: boolean
  mode: 'test' | 'live'
  bannerId: string
  interstitialId: string
  appOpenId: string
  updatedAt: string
}

export const updateAdsConfig = (patch: Partial<{ mode: 'test' | 'live'; bannerId: string; interstitialId: string; appOpenId: string }>) =>
  api.patch('/config/ads', patch).then((r) => r.data as AdsConfig)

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

// User details
export type UserDetail = {
  id: string; name: string; email: string; emailVerified: boolean; phone: string | null
  language: string; createdAt: string; lastActiveAt: string | null
  signupMethod?: 'email' | 'google'; googleLinkedAt?: string | null
  device: {
    lastPlatform: string
    lastIp: string | null
    client: null | {
      userAgent: string | null; appVersion: string | null; deviceModel: string | null; osVersion: string | null
      locale: string | null; country: string | null; region: string | null; city: string | null
      timezone: string | null; lat: number | null; lon: number | null; seenAt: string
    }
    registered: { id: string; platform: string; updatedAt: string }[]
  }
  messes: { memberId: string; isActive: boolean; isOwner: boolean; joinDate: string; mess: { id: string; name: string; type: string; plan: string } }[]
  ownedMessCount: number
  supportTicketCount: number
}

export const getUserDetail = (id: string) =>
  api.get(`/platform/users/${id}`).then((r) => r.data as UserDetail)

// Admin messages (direct messages with users)
export type AdminMsg = {
  id: string
  conversationId: string
  sender: 'ADMIN' | 'USER'
  senderName: string
  text: string
  createdAt: string
  replyTo: null | { id: string; senderName: string; text: string }
}
export type InboxUser = { id: string; name: string; email: string; avatarUrl?: string | null; lastActiveAt?: string | null; phone?: string | null }
export type InboxItem = {
  id: string
  user: InboxUser
  lastMessageAt: string
  lastMessageText: string
  lastSender: 'ADMIN' | 'USER'
  unread: number
  userReadAt: string | null
}
export type Inbox = { conversations: InboxItem[]; total: number; page: number; unreadConversations: number; unreadMessages: number }
export type AdminThread = { user: InboxUser; unread: number; userReadAt: string | null; messages: AdminMsg[] }

export const getInbox = (params: { unread?: boolean; search?: string; page?: number } = {}) =>
  api.get('/admin/messages/conversations', { params: { ...params, unread: params.unread ? 'true' : undefined, search: params.search || undefined } }).then((r) => r.data as Inbox)

export const getInboxUnread = () =>
  api.get('/admin/messages/unread').then((r) => r.data as { unreadConversations: number; unreadMessages: number })

export const getThread = (userId: string, limit = 100) =>
  api.get(`/admin/messages/conversations/${userId}`, { params: { limit } }).then((r) => r.data as AdminThread)

export const sendAdminMessage = (userId: string, text: string, replyToId?: string) =>
  api.post(`/admin/messages/conversations/${userId}`, { text, replyToId }).then((r) => r.data as AdminMsg)

export const markThreadRead = (userId: string) =>
  api.put(`/admin/messages/conversations/${userId}/read`).then((r) => r.data)

export const deleteAdminMessage = (messageId: string) =>
  api.delete(`/admin/messages/messages/${messageId}`).then((r) => r.data)

// Premium access (who may buy Premium)
export type PurchaseMode = 'OPEN' | 'APPROVED_ONLY'
export type PremiumSettings = { purchaseMode: PurchaseMode; approvedMesses: number; premiumMesses: number; pendingPayments: number }
export type PremiumMess = {
  id: string; name: string; type: string
  owner: { id: string; name: string; email: string }
  members: number; payments: number
  plan: string; premiumUntil: string | null; isPremium: boolean
  purchaseAllowed: boolean; createdAt: string
}
export type PremiumMessFilters = { search?: string; access?: string; plan?: string; page?: number }

export const getPremiumSettings = () =>
  api.get('/admin/premium/settings').then((r) => r.data as PremiumSettings)

export const setPurchaseMode = (purchaseMode: PurchaseMode) =>
  api.put('/admin/premium/settings', { purchaseMode }).then((r) => r.data as { purchaseMode: PurchaseMode })

export const getPremiumMesses = (f: PremiumMessFilters = {}) => {
  const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v))
  return api.get('/admin/premium/messes', { params }).then((r) => r.data as { messes: PremiumMess[]; total: number; page: number })
}

export const setPurchaseAccess = (messId: string, allowed: boolean) =>
  api.put(`/admin/premium/messes/${messId}/purchase-access`, { allowed }).then((r) => r.data)

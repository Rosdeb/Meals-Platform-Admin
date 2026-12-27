import { api } from './api'

export type AppControl = {
  maintenanceEnabled: boolean
  maintenanceMessage: string
  minVersion: string
  latestVersion: string
  storeUrl: string
  announcementEnabled: boolean
  announcementTitle: string
  announcementMessage: string
  announcementId: string
}

export const getAppControl = () => api.get('/platform/app-control').then((r) => r.data as AppControl)
export const patchAppControl = (patch: Partial<AppControl>) =>
  api.patch('/platform/app-control', patch).then((r) => r.data as AppControl)

export type AuditEntry = {
  id: string
  actorEmail: string
  action: string
  targetType: string | null
  targetId: string | null
  summary: string
  ipAddress: string | null
  createdAt: string
}
export type AuditPage = { entries: AuditEntry[]; total: number; page: number; pages: number; actions: string[] }
export const getAuditLog = (p: { action?: string; search?: string; page?: number } = {}) =>
  api.get('/platform/audit-log', { params: { action: p.action || undefined, search: p.search || undefined, page: p.page } }).then((r) => r.data as AuditPage)

export type Revenue = {
  totals: {
    approvedAmount: number; approvedCount: number; pendingAmount: number; pendingCount: number
    rejectedCount: number; last30Amount: number; last30Count: number
  }
  monthly: { month: string; amount: number; count: number }[]
  recent: { id: string; status: string; amount: number; planName: string; trxId: string; createdAt: string; mess: string; user: string }[]
  expiringWindowDays: number
  expiring: { id: string; name: string; premiumUntil: string; daysLeft: number; owner: string | null; ownerEmail: string | null }[]
}
export const getRevenue = (days = 14) => api.get('/platform/revenue', { params: { days } }).then((r) => r.data as Revenue)
export const remindExpiring = (days: number) =>
  api.post('/platform/premium/remind-expiring', { days }).then((r) => r.data as { messes: number; users: number })

export const SEGMENTS = [
  { value: 'ALL', label: 'Everyone' },
  { value: 'PREMIUM', label: 'Premium messes' },
  { value: 'FREE', label: 'Free messes' },
  { value: 'OWNERS', label: 'Mess owners' },
  { value: 'INACTIVE_7D', label: 'Inactive for 7+ days' },
  { value: 'NO_MESS', label: 'Not in any mess' },
  { value: 'ANDROID', label: 'Android users' },
  { value: 'IOS', label: 'iPhone users' },
] as const
export const getSegmentCount = (segment: string) =>
  api.get('/platform/notifications/segment-count', { params: { segment } }).then((r) => r.data as { users: number })
export const sendSegmentBroadcast = (title: string, message: string, segment: string) =>
  api.post('/platform/notifications/broadcast', { title, message, segment }).then((r) => r.data as { totalUsers: number; devicesReached: number })

export const suspendUser = (id: string, reason: string) => api.post(`/platform/users/${id}/suspend`, { reason }).then((r) => r.data)
export const unsuspendUser = (id: string) => api.post(`/platform/users/${id}/unsuspend`, {}).then((r) => r.data)

// ─── Insights, exports, chat moderation ──────────────────────────────────
export type Insights = {
  windowDays: number
  funnel: { key: string; label: string; count: number }[]
  engagement: { totalUsers: number; dau: number; wau: number; mau: number; stickiness: number }
  cohorts: { weekStart: string; signups: number; activeNow: number; pct: number }[]
}
export const getInsights = (days = 90) => api.get('/platform/insights', { params: { days } }).then((r) => r.data as Insights)

/** Downloads a CSV through the authenticated client (a plain link couldn't send the login token). */
export async function downloadCsv(kind: 'users' | 'payments') {
  const res = await api.get(`/platform/export/${kind}`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data as Blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${kind}-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export type ChatMsg = { id: string; messId: string; mess: string; sender: string; text: string; createdAt: string }
export type ChatPage = { messages: ChatMsg[]; total: number; page: number; pages: number }
export const getChatMessages = (p: { search?: string; page?: number } = {}) =>
  api.get('/platform/chat/messages', { params: { search: p.search || undefined, page: p.page } }).then((r) => r.data as ChatPage)
export const deleteChatMessage = (id: string) => api.delete(`/platform/chat/messages/${id}`).then((r) => r.data)

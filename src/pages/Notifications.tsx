import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Bell, Send, Users, User, CheckCircle, XCircle, Loader2, Search } from 'lucide-react'
import { getUsers, sendUserNotification } from '../lib/api'
import { SEGMENTS, getSegmentCount, sendSegmentBroadcast } from '../lib/admin-extras'
import { Card, PageHeader } from '../components/Layout'

export default function Notifications() {
  const [mode, setMode] = useState<'broadcast' | 'user'>('broadcast')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState<{ id: string; name: string; email: string } | null>(null)
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [segment, setSegment] = useState<string>('ALL')
  const { data: segCount } = useQuery({
    queryKey: ['segment-count', segment],
    queryFn: () => getSegmentCount(segment),
    enabled: mode === 'broadcast',
  })

  const { data: usersData } = useQuery({
    queryKey: ['users', search],
    queryFn: () => getUsers(1, search),
    enabled: mode === 'user',
  })
  const users: any[] = usersData?.users || usersData || []

  const broadcastMutation = useMutation({
    mutationFn: () => sendSegmentBroadcast(title.trim(), message.trim(), segment),
    onSuccess: (d) => {
      setResult({ ok: true, msg: `Sent to ${d.totalUsers} users across ${d.devicesReached} devices` })
      setTitle(''); setMessage('')
    },
    onError: () => setResult({ ok: false, msg: 'Failed to send broadcast' }),
  })

  const userMutation = useMutation({
    mutationFn: () => sendUserNotification(selectedUser!.id, title.trim(), message.trim()),
    onSuccess: (d) => {
      setResult({ ok: true, msg: `Sent to ${d.userName} (${d.devicesReached} device${d.devicesReached !== 1 ? 's' : ''})` })
      setTitle(''); setMessage(''); setSelectedUser(null)
    },
    onError: () => setResult({ ok: false, msg: 'Failed to send notification' }),
  })

  const isPending = broadcastMutation.isPending || userMutation.isPending
  const canSend = title.trim() && message.trim() && (mode === 'broadcast' || !!selectedUser)

  const submit = () => {
    setResult(null)
    if (mode === 'broadcast') {
      const label = SEGMENTS.find((x) => x.value === segment)?.label
      if (!window.confirm(`Send this to ${segCount?.users ?? 'all'} users (${label})?`)) return
      broadcastMutation.mutate()
    }
    else userMutation.mutate()
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader
        title="Notifications"
        subtitle="Send push & in-app notifications to users"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Compose — 2/3 */}
        <div className="lg:col-span-2 space-y-4 min-w-0">

          {/* Mode toggle */}
          <Card className="p-1.5 sm:p-2 grid grid-cols-2 gap-1.5 sm:gap-2">
            <button
              onClick={() => { setMode('broadcast'); setSelectedUser(null); setResult(null) }}
              className={`min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 rounded-xl text-[13px] sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                mode === 'broadcast' ? 'bg-brand text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Users size={15} className="shrink-0" />
              <span className="truncate">Broadcast<span className="hidden sm:inline"> — Group</span></span>
            </button>
            <button
              onClick={() => { setMode('user'); setResult(null) }}
              className={`min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 rounded-xl text-[13px] sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                mode === 'user' ? 'bg-brand text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <User size={15} className="shrink-0" />
              <span className="truncate">Specific User</span>
            </button>
          </Card>

          {/* Audience */}
          {mode === 'broadcast' && (
            <Card className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Audience</p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <select
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/40"
                >
                  {SEGMENTS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
                </select>
                <p className="text-sm text-gray-500 shrink-0">
                  Reaches <b className="text-gray-900">{segCount?.users ?? '…'}</b> users
                </p>
              </div>
            </Card>
          )}

          {/* User picker */}
          {mode === 'user' && (
            <Card className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Select User</p>
              {selectedUser ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-brand/5 border border-brand/20 px-3 sm:px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-brand/10 flex items-center justify-center text-brand font-bold text-xs">
                      {(selectedUser.name || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-gray-900 truncate">{selectedUser.name}</p>
                      <p className="text-xs text-gray-400 truncate">{selectedUser.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="shrink-0 px-2 py-1 -mr-1 rounded-lg text-xs text-gray-400 hover:text-red-500 font-medium transition-colors"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative mb-3">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search name or email…"
                      className="w-full pl-9 pr-4 py-2.5 sm:py-2 border border-gray-200 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
                    />
                  </div>
                  <div className="max-h-60 sm:max-h-48 overflow-y-auto overscroll-contain space-y-1 -mx-1 px-1">
                    {users.slice(0, 20).map((u: any) => (
                      <button
                        key={u.id}
                        onClick={() => setSelectedUser({ id: u.id, name: u.name || 'Unknown', email: u.email })}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 transition-colors text-left"
                      >
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">
                          {(u.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{u.name || '—'}</p>
                          <p className="text-xs text-gray-400 truncate">{u.email}</p>
                        </div>
                      </button>
                    ))}
                    {users.length === 0 && (
                      <p className="py-6 text-center text-sm text-gray-400">No users found</p>
                    )}
                  </div>
                </>
              )}
            </Card>
          )}

          {/* Compose */}
          <Card className="p-4 sm:p-5 space-y-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Compose</p>

            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Title</label>
              <input
                value={title}
                onChange={(e) => { setTitle(e.target.value); setResult(null) }}
                placeholder="Notification title…"
                maxLength={80}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
              />
              <p className="text-right text-xs text-gray-300 mt-1">{title.length}/80</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Message</label>
              <textarea
                value={message}
                onChange={(e) => { setMessage(e.target.value); setResult(null) }}
                placeholder="Write your message…"
                maxLength={200}
                rows={4}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand resize-none"
              />
              <p className="text-right text-xs text-gray-300 mt-1">{message.length}/200</p>
            </div>

            {/* Result */}
            {result && (
              <div className={`flex items-start gap-2.5 px-3 sm:px-4 py-3 rounded-xl text-sm font-medium break-words ${
                result.ok ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'
              }`}>
                {result.ok ? <CheckCircle size={15} className="shrink-0 mt-0.5" /> : <XCircle size={15} className="shrink-0 mt-0.5" />}
                <span className="min-w-0">{result.msg}</span>
              </div>
            )}

            <button
              onClick={submit}
              disabled={!canSend || isPending}
              className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white font-semibold py-3 sm:py-2.5 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {isPending ? 'Sending…' : mode === 'broadcast' ? 'Send to All Users' : 'Send to User'}
            </button>
          </Card>
        </div>

        {/* Right info col */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 content-start">
          <Card className="p-4 sm:p-5 sm:col-span-2 lg:col-span-1">
            <div className="flex gap-3">
              <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-100 h-fit shrink-0">
                <Bell size={16} className="text-blue-500" />
              </div>
              <div className="min-w-0 text-sm text-gray-500 space-y-2">
                <p className="font-semibold text-gray-800">How it works</p>
                <p>Sends both a <strong>push notification</strong> (FCM) and an <strong>in-app notification</strong> that appears in the user's notification bell.</p>
                <p>Push only reaches devices where the app is installed and the user has not revoked permission.</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex gap-3">
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100 h-fit shrink-0">
                <Users size={16} className="text-amber-500" />
              </div>
              <div className="min-w-0 text-sm text-gray-500 space-y-1.5">
                <p className="font-semibold text-gray-800">Broadcast</p>
                <p>Sends to every registered user. Use for app-wide announcements, maintenance notices, or new feature launches.</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex gap-3">
              <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-100 h-fit shrink-0">
                <User size={16} className="text-purple-500" />
              </div>
              <div className="min-w-0 text-sm text-gray-500 space-y-1.5">
                <p className="font-semibold text-gray-800">Specific User</p>
                <p>Targets one user. Good for support responses, account alerts, or personal follow-ups.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

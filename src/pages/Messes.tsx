import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Building2, Search, Users, Crown, Calendar, X, ChevronRight,
  Home, User, Shield, Hash, MapPin, Clock, Database, Trash2, Loader2,
  Sparkles, Gift, CheckCircle2,
} from 'lucide-react'
import { getMesses, getMessDetail, deleteMess, setMessSubscription } from '../lib/api'
import { Card, PageHeader, Badge } from '../components/Layout'

function fmt(date: string) {
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function roleColor(role: string) {
  if (role === 'OWNER') return 'bg-amber-50 text-amber-700 border-amber-100'
  if (role === 'MANAGER') return 'bg-blue-50 text-blue-700 border-blue-100'
  return 'bg-gray-50 text-gray-600 border-gray-100'
}

function SubscriptionPanel({ mess, messId }: { mess: any; messId: string }) {
  const qc = useQueryClient()
  const [days, setDays] = useState(30)
  const [done, setDone] = useState(false)

  const sub = useMutation({
    mutationFn: (plan: 'FREE' | 'PREMIUM') => setMessSubscription(messId, plan, plan === 'PREMIUM' ? days : undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mess-detail', messId] })
      qc.invalidateQueries({ queryKey: ['messes'] })
      setDone(true)
      setTimeout(() => setDone(false), 2500)
    },
  })

  const now = new Date()
  const createdAt = new Date(mess.createdAt)
  const trialDaysTotal = 60
  const trialDaysUsed = Math.floor((now.getTime() - createdAt.getTime()) / 86_400_000)
  const trialDaysLeft = Math.max(0, trialDaysTotal - trialDaysUsed)
  const isPro = mess.plan === 'PREMIUM'
  const premiumUntil = mess.premiumUntil ? new Date(mess.premiumUntil) : null
  const premiumDaysLeft = premiumUntil && premiumUntil > now
    ? Math.ceil((premiumUntil.getTime() - now.getTime()) / 86_400_000) : 0

  return (
    <div className="px-4 pb-4">
      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
        <Crown size={11} /> Subscription
      </p>

      {/* Status card */}
      <div className={`rounded-xl p-4 mb-3 ${isPro ? 'bg-amber-50 border border-amber-100' : trialDaysLeft > 0 ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50 border border-gray-100'}`}>
        <div className="flex items-center gap-2 mb-2">
          {isPro
            ? <Crown size={15} className="text-amber-600" />
            : trialDaysLeft > 0
              ? <Gift size={15} className="text-blue-500" />
              : <Clock size={15} className="text-gray-400" />
          }
          <span className="font-semibold text-sm text-gray-900">
            {isPro ? 'Premium Active' : trialDaysLeft > 0 ? 'Free Trial' : 'Free Plan'}
          </span>
          {done && <CheckCircle2 size={14} className="text-green-500 ml-auto" />}
        </div>
        <div className="space-y-1 text-xs text-gray-600">
          {isPro && premiumDaysLeft > 0 && (
            <p>⏳ <strong>{premiumDaysLeft} days</strong> remaining (until {premiumUntil?.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })})</p>
          )}
          {!isPro && trialDaysLeft > 0 && (
            <p>🕐 Free trial: <strong>{trialDaysLeft} days left</strong> (started {createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })})</p>
          )}
          {!isPro && trialDaysLeft === 0 && (
            <p className="text-red-500 font-medium">⚠️ Trial expired — mess is on Free plan</p>
          )}
        </div>
      </div>

      {/* Manual controls */}
      <div className="space-y-2">
        {/* Activate Premium */}
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand/30 bg-white"
          >
            <option value={30}>+30 days</option>
            <option value={60}>+60 days</option>
            <option value={90}>+90 days</option>
            <option value={180}>+6 months</option>
            <option value={365}>+1 year</option>
          </select>
          <button
            onClick={() => sub.mutate('PREMIUM')}
            disabled={sub.isPending}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Sparkles size={12} />
            {sub.isPending ? 'Activating…' : isPro ? 'Extend Premium' : 'Activate Premium'}
          </button>
        </div>

        {/* Reset to Free */}
        {isPro && (
          <button
            onClick={() => sub.mutate('FREE')}
            disabled={sub.isPending}
            className="w-full py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-500 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Reset to Free Plan
          </button>
        )}
      </div>
    </div>
  )
}

function MessDetailPanel({ messId, onClose }: { messId: string; onClose: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const qc = useQueryClient()

  const { data: mess, isLoading } = useQuery({
    queryKey: ['mess-detail', messId],
    queryFn: () => getMessDetail(messId),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteMess(messId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messes'] })
      onClose()
    },
  })

  const activeMembers = mess?.messMembers?.filter((m: any) => m.isActive) ?? []
  const inactiveMembers = mess?.messMembers?.filter((m: any) => !m.isActive) ?? []

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />

      {/* Panel — full screen on mobile, right drawer on sm+ */}
      <div
        className="relative z-50 w-full sm:w-[580px] lg:w-[680px] bg-white shadow-2xl flex flex-col
                   rounded-t-2xl sm:rounded-none
                   max-h-[92vh] sm:max-h-full sm:h-full
                   overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
              <Building2 size={18} className="text-purple-500" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-gray-900 text-base leading-tight truncate">
                {isLoading ? '…' : mess?.name}
              </h2>
              {mess?.address && (
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin size={10} className="shrink-0" /> {mess.address}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !mess ? (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Failed to load
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Meta cards — 2 cols always */}
            <div className="p-4 grid grid-cols-2 gap-2.5">
              {[
                { label: 'Type', value: mess.type || 'MESS' },
                { label: 'Plan', value: mess.plan === 'PREMIUM'
                    ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700"><Crown size={12} /> Premium</span>
                    : <span className="text-sm font-semibold text-gray-600">Free</span> },
                { label: 'Month Start', value: <span className="flex items-center gap-1.5"><Calendar size={12} className="text-gray-400" /> Day {mess.monthStartDay || 1}</span> },
                { label: 'Created', value: <span className="flex items-center gap-1.5"><Clock size={12} className="text-gray-400" /> {fmt(mess.createdAt)}</span> },
              ].map((c) => (
                <div key={c.label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1">{c.label}</p>
                  <div className="font-semibold text-sm text-gray-800">{c.value}</div>
                </div>
              ))}
            </div>

            {/* Subscription */}
            <SubscriptionPanel mess={mess} messId={messId} />

            {/* Activity counts — 4 cols on sm+, 2 cols on xs */}
            <div className="px-4 pb-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'Deposits', val: mess._count?.deposits ?? 0, color: 'text-green-600 bg-green-50' },
                { label: 'Bazar', val: mess._count?.bazarExpenses ?? 0, color: 'text-orange-600 bg-orange-50' },
                { label: 'Meals', val: mess._count?.mealEntries ?? 0, color: 'text-blue-600 bg-blue-50' },
                { label: 'Shared', val: mess._count?.sharedExpenses ?? 0, color: 'text-purple-600 bg-purple-50' },
              ].map((s) => (
                <div key={s.label} className={`rounded-xl p-3 text-center ${s.color.split(' ')[1]}`}>
                  <p className={`text-lg font-bold ${s.color.split(' ')[0]}`}>{s.val}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Owner */}
            <div className="px-4 pb-4">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Owner</p>
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <Crown size={14} className="text-amber-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">{mess.owner?.name || '—'}</p>
                  <p className="text-xs text-gray-500 truncate">{mess.owner?.email}</p>
                </div>
              </div>
            </div>

            {/* Rooms */}
            {mess.rooms?.length > 0 && (
              <div className="px-4 pb-4">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Home size={11} /> Rooms ({mess.rooms.length})
                </p>
                <div className="space-y-1.5">
                  {mess.rooms.map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Hash size={12} className="text-gray-400 shrink-0" />
                        <span className="text-sm font-medium text-gray-800 truncate">{r.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400 shrink-0">
                        <span>Cap {r.capacity}</span>
                        {Number(r.rentPaisa) > 0 && (
                          <span className="font-medium text-gray-600">৳{(Number(r.rentPaisa) / 100).toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Members */}
            <div className="px-4 pb-4">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Users size={11} /> Active Members ({activeMembers.length})
              </p>
              {activeMembers.length === 0 ? (
                <p className="text-xs text-gray-400 py-3 text-center">No active members</p>
              ) : (
                <div className="space-y-1.5">
                  {activeMembers.map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5 gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500 shrink-0">
                          {(m.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 leading-tight truncate">{m.name}</p>
                          {m.room && <p className="text-xs text-gray-400 truncate">{m.room.name}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <User size={11} className={m.userId ? 'text-green-500' : 'text-gray-300'} />
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${roleColor(m.role)}`}>
                          {m.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Inactive Members */}
            {inactiveMembers.length > 0 && (
              <div className="px-4 pb-4">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Shield size={11} /> Inactive / Left ({inactiveMembers.length})
                </p>
                <div className="space-y-1.5">
                  {inactiveMembers.map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between bg-gray-50/60 rounded-xl px-3 py-2.5 opacity-60 gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400 shrink-0">
                          {(m.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <p className="text-sm text-gray-600 leading-tight truncate">{m.name}</p>
                      </div>
                      <span className="text-[10px] font-medium text-gray-400 shrink-0">left {m.leaveDate ? fmt(m.leaveDate) : '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Invite code + Mess ID */}
            <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {mess.inviteCode && (
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Invite Code</p>
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5 font-mono text-sm font-bold text-gray-700 tracking-widest text-center">
                    {mess.inviteCode}
                  </div>
                </div>
              )}
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <Database size={10} /> Mess ID
                </p>
                <p className="font-mono text-[11px] text-gray-400 break-all bg-gray-50 rounded-xl px-3 py-2.5">{mess.id}</p>
              </div>
            </div>

            {/* Delete — bottom */}
            <div className="px-4 pb-8 pt-2 border-t border-gray-100 mt-2">
              <button
                onClick={() => { setConfirmDelete(true); setDeleteInput('') }}
                className="flex items-center gap-2 text-sm text-red-400 hover:text-red-600 transition-colors"
              >
                <Trash2 size={14} /> Delete this mess
              </button>
            </div>

            {/* Delete confirm dialog — full overlay inside panel */}
            {confirmDelete && (
              <div className="absolute inset-0 z-10 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px]">
                <div className="w-full sm:w-auto sm:min-w-[360px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 m-0 sm:m-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                      <Trash2 size={18} className="text-red-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">Delete Mess</h3>
                      <p className="text-xs text-gray-400 mt-0.5">This action is permanent and irreversible</p>
                    </div>
                  </div>

                  <p className="text-sm text-gray-600 mb-4">
                    All meals, deposits, bazar entries, members and history for <strong className="text-gray-900">{mess.name}</strong> will be permanently deleted.
                  </p>

                  <p className="text-xs text-gray-500 mb-1.5">
                    Type <span className="font-mono font-bold text-gray-800 bg-gray-100 px-1.5 py-0.5 rounded">{mess.name}</span> to confirm
                  </p>
                  <input
                    autoFocus
                    value={deleteInput}
                    onChange={(e) => setDeleteInput(e.target.value)}
                    placeholder={mess.name}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-300 mb-4"
                  />

                  <div className="flex gap-2">
                    <button
                      onClick={() => { setConfirmDelete(false); setDeleteInput('') }}
                      className="flex-1 py-2 rounded-xl text-sm font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate()}
                      disabled={deleteInput !== mess.name || deleteMutation.isPending}
                      className="flex-1 py-2 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {deleteMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                      {deleteMutation.isPending ? 'Deleting…' : 'Delete permanently'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Messes() {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['messes', search],
    queryFn: () => getMesses(1, search),
    retry: false,
  })

  const messes: any[] = data?.messes || data || []

  return (
    <div className="p-6 lg:p-8 w-full">
      <PageHeader
        title="Messes"
        subtitle={data?.total != null ? `${data.total} registered messes` : 'All registered messes'}
      />

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mess name…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand bg-white"
          />
        </div>
      </div>

      {error ? (
        <Card className="p-16 text-center">
          <Building2 size={40} className="mx-auto text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm font-medium">Could not load messes</p>
          <p className="text-gray-400 text-xs mt-1">Make sure the backend is running</p>
        </Card>
      ) : isLoading ? (
        <Card>
          <div className="divide-y divide-gray-50">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4 animate-pulse">
                <div className="w-9 h-9 bg-gray-100 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-44" />
                  <div className="h-2.5 bg-gray-100 rounded w-24" />
                </div>
                <div className="h-5 w-14 bg-gray-100 rounded-md" />
                <div className="h-5 w-10 bg-gray-100 rounded-md" />
              </div>
            ))}
          </div>
        </Card>
      ) : messes.length === 0 ? (
        <Card className="p-16 text-center">
          <Building2 size={40} className="mx-auto text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm">No messes found</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Mess</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Members</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Plan</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Month Start</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {messes.map((m: any) => (
                  <tr
                    key={m.id}
                    className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                    onClick={() => setSelectedId(m.id)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
                          <Building2 size={15} className="text-purple-500" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{m.name}</p>
                          {m.address && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px]">{m.address}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge label={m.type || 'GENERAL'} variant="gray" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-gray-600 font-medium">
                        <Users size={13} className="text-gray-400" />
                        <span>{m._count?.messMembers ?? 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {m.plan === 'PREMIUM' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
                          <Crown size={10} /> Premium
                        </span>
                      ) : (() => {
                        const daysUsed = Math.floor((Date.now() - new Date(m.createdAt).getTime()) / 86_400_000)
                        const left = Math.max(0, 60 - daysUsed)
                        return left > 0
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-600 border border-blue-100">
                              <Gift size={10} /> Trial {left}d
                            </span>
                          : <Badge label="Free" variant="gray" />
                      })()}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-gray-400" />
                        Day {m.monthStartDay || 1}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-400 text-xs whitespace-nowrap">
                      {new Date(m.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      <ChevronRight size={14} className="text-gray-300" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data?.total > messes.length && (
            <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400">
              Showing {messes.length} of {data.total} messes
            </div>
          )}
        </Card>
      )}

      {selectedId && (
        <MessDetailPanel messId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  )
}

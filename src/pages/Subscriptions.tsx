import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, XCircle, Clock, CreditCard, ChevronDown, ChevronUp, Search, User, Smartphone, Hash, Package } from 'lucide-react'
import { getSubscriptions, approvePayment, rejectPayment } from '../lib/api'
import { PageHeader, Card, Badge } from '../components/Layout'

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
]

function fmt(date: string) {
  return new Date(date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function statusBadge(status: string) {
  if (status === 'APPROVED') return <Badge label="Approved" variant="green" />
  if (status === 'REJECTED') return <Badge label="Rejected" variant="red" />
  return <Badge label="Pending" variant="orange" />
}

function Meta({ icon: Icon, children }: { icon: typeof User; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={13} className="text-gray-400 shrink-0" />
      {children}
    </span>
  )
}

export default function Subscriptions() {
  const [tab, setTab] = useState('ALL')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [adminNote, setAdminNote] = useState<Record<string, string>>({})
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['subscriptions', tab],
    queryFn: () => getSubscriptions(tab),
    refetchInterval: 30_000,
  })

  const approve = useMutation({
    mutationFn: (id: string) => approvePayment(id, adminNote[id]),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['subscriptions'] }),
  })

  const reject = useMutation({
    mutationFn: (id: string) => rejectPayment(id, adminNote[id]),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['subscriptions'] }),
  })

  const summary = data?.summary ?? { PENDING: 0, APPROVED: 0, REJECTED: 0 }
  const payments: any[] = (data?.payments ?? []).filter((p: any) => {
    if (!search) return true
    const q = search.toLowerCase()
    return p.trxId.toLowerCase().includes(q) || p.user?.name?.toLowerCase().includes(q) || p.mess?.name?.toLowerCase().includes(q) || p.senderPhone.includes(q)
  })

  return (
    <div className="p-6 lg:p-8 w-full">
      <PageHeader
        title="Subscriptions"
        subtitle="Review bKash payments and activate mess memberships"
      />

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <SummaryCard icon={<Clock size={18} className="text-amber-500" />} label="Pending" value={summary.PENDING} color="amber" />
        <SummaryCard icon={<CheckCircle2 size={18} className="text-green-500" />} label="Approved" value={summary.APPROVED} color="green" />
        <SummaryCard icon={<XCircle size={18} className="text-red-400" />} label="Rejected" value={summary.REJECTED} color="red" />
      </div>

      {/* Tabs + search */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                tab === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
              {t.key === 'PENDING' && summary.PENDING > 0 && (
                <span className="ml-1.5 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {summary.PENDING}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="relative ml-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search TrxID, user, mess…"
            className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/30 w-60"
          />
        </div>
      </div>

      {/* Payments list */}
      <Card>
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 text-sm">Loading…</div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard size={36} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 text-sm">No payments found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {payments.map((p: any) => {
              const isOpen = expanded === p.id
              const isPending = p.status === 'PENDING'
              return (
                <div key={p.id}>
                  {/* Row */}
                  <button
                    className="w-full text-left px-5 py-4 hover:bg-gray-50/60 transition-colors flex items-center gap-4"
                    onClick={() => setExpanded(isOpen ? null : p.id)}
                  >
                    <div className="shrink-0">
                      {p.status === 'APPROVED' && <CheckCircle2 size={20} className="text-green-500" />}
                      {p.status === 'REJECTED' && <XCircle size={20} className="text-red-400" />}
                      {p.status === 'PENDING' && <Clock size={20} className="text-amber-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 text-sm">{p.mess?.name ?? '—'}</span>
                        {statusBadge(p.status)}
                        <span className="text-xs text-gray-400">{fmt(p.createdAt)}</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-3">
                        <Meta icon={User}>{p.user?.name ?? '—'}</Meta>
                        <Meta icon={Smartphone}>{p.senderPhone}</Meta>
                        <Meta icon={Hash}>{p.trxId}</Meta>
                        <Meta icon={Package}>{p.planName}</Meta>
                        <span className="font-semibold text-gray-700">৳{p.amount}</span>
                      </div>
                    </div>
                    {isOpen ? <ChevronUp size={16} className="text-gray-400 shrink-0" /> : <ChevronDown size={16} className="text-gray-400 shrink-0" />}
                  </button>

                  {/* Expanded */}
                  {isOpen && (
                    <div className="px-5 pb-5 bg-gray-50/40 border-t border-gray-100">
                      <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                        <div className="space-y-2">
                          <Detail label="Mess ID" value={p.messId} mono />
                          <Detail label="User email" value={p.user?.email ?? '—'} />
                          <Detail label="Transaction ID" value={p.trxId} mono />
                          <Detail label="Sender phone" value={p.senderPhone} />
                        </div>
                        <div className="space-y-2">
                          <Detail label="Plan" value={p.planName} />
                          <Detail label="Amount" value={`৳${p.amount}`} />
                          <Detail label="Days" value={`${p.days} days`} />
                          <Detail label="Status" value={p.status} />
                          {p.adminNote && <Detail label="Admin note" value={p.adminNote} />}
                        </div>
                      </div>

                      {isPending && (
                        <div className="mt-4 flex flex-col gap-3">
                          <input
                            value={adminNote[p.id] ?? ''}
                            onChange={(e) => setAdminNote((n) => ({ ...n, [p.id]: e.target.value }))}
                            placeholder="Admin note (optional)"
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/30"
                          />
                          <p className="text-xs text-gray-500 leading-relaxed">
                            Approving adds <strong className="text-gray-700">{p.days} days</strong> of Premium to{' '}
                            <strong className="text-gray-700">{p.mess?.name ?? 'this mess'}</strong>. During that time the app shows
                            no ads to any member of the mess, and every member gets a push notification.
                          </p>
                          <div className="flex gap-3">
                            <button
                              onClick={() => approve.mutate(p.id)}
                              disabled={approve.isPending}
                              className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                            >
                              <CheckCircle2 size={15} />
                              {approve.isPending ? 'Approving…' : 'Approve & Activate'}
                            </button>
                            <button
                              onClick={() => reject.mutate(p.id)}
                              disabled={reject.isPending}
                              className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold border border-red-100 transition-colors disabled:opacity-50"
                            >
                              <XCircle size={15} />
                              {reject.isPending ? 'Rejecting…' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

function SummaryCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  const bg = color === 'amber' ? 'bg-amber-50' : color === 'green' ? 'bg-green-50' : 'bg-red-50'
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center`}>{icon}</div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{label}</p>
        </div>
      </div>
    </Card>
  )
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span className="text-xs text-gray-400 block">{label}</span>
      <span className={`text-sm text-gray-800 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

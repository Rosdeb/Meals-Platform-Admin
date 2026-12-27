import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Wallet, Clock, TrendingUp, BellRing } from 'lucide-react'
import { getRevenue, remindExpiring } from '../lib/admin-extras'
import { Badge, Card, PageHeader } from '../components/Layout'

const taka = (n: number) => `৳${Math.round(n).toLocaleString('en-US')}`

export default function Revenue() {
  const [days, setDays] = useState(14)
  const [note, setNote] = useState<string | null>(null)
  const { data } = useQuery({ queryKey: ['revenue', days], queryFn: () => getRevenue(days), placeholderData: (p) => p })
  const remind = useMutation({
    mutationFn: () => remindExpiring(days),
    onSuccess: (d) => setNote(`Reminder sent to ${d.users} people in ${d.messes} messes`),
    onError: () => setNote('Could not send reminders'),
  })

  const t = data?.totals
  const maxMonth = Math.max(1, ...(data?.monthly ?? []).map((m) => m.amount))
  const tiles = [
    { label: 'Total earned', value: t ? taka(t.approvedAmount) : '—', sub: `${t?.approvedCount ?? 0} approved payments`, icon: Wallet, c: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Last 30 days', value: t ? taka(t.last30Amount) : '—', sub: `${t?.last30Count ?? 0} payments`, icon: TrendingUp, c: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Waiting for review', value: t ? taka(t.pendingAmount) : '—', sub: `${t?.pendingCount ?? 0} pending`, icon: Clock, c: 'text-amber-600', bg: 'bg-amber-50' },
  ]

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader title="Revenue" subtitle="Premium payments and renewals" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {tiles.map(({ label, value, sub, icon: Icon, c, bg }) => (
          <Card key={label} className="p-5">
            <div className={`inline-flex p-2.5 rounded-xl ${bg} mb-3`}><Icon size={18} className={c} /></div>
            <p className="text-2xl font-bold text-gray-900 leading-none mb-1">{value}</p>
            <p className="text-xs font-semibold text-gray-500">{label}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5 mb-5">
        <p className="font-semibold text-gray-900 text-sm mb-4">Income by month</p>
        <div className="flex items-end gap-2 h-36">
          {(data?.monthly ?? []).map((m) => (
            <div key={m.month} className="flex-1 flex flex-col items-center justify-end h-full group relative">
              <span className="text-[10px] text-gray-400 mb-1 opacity-0 group-hover:opacity-100">{m.amount ? taka(m.amount) : ''}</span>
              <div className="w-full rounded-t-md bg-brand/80 min-h-[3px]" style={{ height: `${(m.amount / maxMonth) * 100}%` }} />
              <span className="text-[10px] text-gray-400 mt-1.5">{m.month.slice(5)}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <p className="font-semibold text-gray-900 text-sm">Premium ending soon</p>
            <div className="flex items-center gap-2">
              <select value={days} onChange={(e) => { setDays(Number(e.target.value)); setNote(null) }} className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white">
                {[3, 7, 14, 30].map((d) => <option key={d} value={d}>next {d} days</option>)}
              </select>
              <button
                disabled={remind.isPending || !data?.expiring.length}
                onClick={() => { if (window.confirm(`Send a renewal reminder to the owners and managers of ${data?.expiring.length} messes?`)) remind.mutate() }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold disabled:opacity-40"
              ><BellRing size={13} /> Remind all</button>
            </div>
          </div>
          {note && <p className="text-xs text-emerald-600 mb-2">{note}</p>}
          {data?.expiring.length ? (
            <div className="divide-y divide-gray-50">
              {data.expiring.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{m.name}</p>
                    <p className="text-[11px] text-gray-400 truncate">{m.owner ?? '—'}{m.ownerEmail ? ` · ${m.ownerEmail}` : ''}</p>
                  </div>
                  <Badge label={`${m.daysLeft}d left`} variant={m.daysLeft <= 3 ? 'red' : 'orange'} />
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-gray-400 py-6 text-center">Nothing ending in the next {days} days.</p>}
        </Card>

        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-3">Recent payments</p>
          {data?.recent.length ? (
            <div className="divide-y divide-gray-50">
              {data.recent.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.mess}</p>
                    <p className="text-[11px] text-gray-400 truncate">{p.planName} · {p.trxId} · {new Date(p.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="text-sm font-semibold text-gray-700">{taka(p.amount)}</span>
                  <Badge label={p.status} variant={p.status === 'APPROVED' ? 'green' : p.status === 'PENDING' ? 'orange' : 'red'} />
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-gray-400 py-6 text-center">No payments yet.</p>}
        </Card>
      </div>
    </div>
  )
}

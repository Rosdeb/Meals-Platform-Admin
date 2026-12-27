import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Loader2 } from 'lucide-react'
import { downloadCsv, getInsights } from '../lib/admin-extras'
import { Card, PageHeader } from '../components/Layout'

export default function Insights() {
  const [days, setDays] = useState(90)
  const [busy, setBusy] = useState<string | null>(null)
  const { data } = useQuery({ queryKey: ['insights', days], queryFn: () => getInsights(days), placeholderData: (p) => p })

  const exportCsv = async (kind: 'users' | 'payments') => {
    setBusy(kind)
    try { await downloadCsv(kind) } catch { window.alert('Export failed') } finally { setBusy(null) }
  }

  const top = data?.funnel[0]?.count || 0
  const e = data?.engagement

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader
        title="Insights"
        subtitle="Where new users drop off and how many keep coming back"
        action={
          <select value={days} onChange={(ev) => setDays(Number(ev.target.value))} className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white">
            {[30, 90, 180, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        }
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Active today', value: e?.dau, sub: 'last 24 hours' },
          { label: 'Active this week', value: e?.wau, sub: 'last 7 days' },
          { label: 'Active this month', value: e?.mau, sub: 'last 30 days' },
          { label: 'Stickiness', value: e ? `${e.stickiness}%` : undefined, sub: 'daily ÷ monthly active' },
        ].map((t) => (
          <Card key={t.label} className="p-5">
            <p className="text-2xl font-bold text-gray-900 leading-none mb-1">{t.value ?? '—'}</p>
            <p className="text-xs font-semibold text-gray-500">{t.label}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{t.sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-5">
        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-1">Sign-up funnel</p>
          <p className="text-[11px] text-gray-400 mb-4">Everyone who signed up in the last {days} days, and how far they got.</p>
          <div className="space-y-3">
            {(data?.funnel ?? []).map((f, i, all) => {
              const pctOfTop = top ? Math.round((f.count / top) * 100) : 0
              const prev = i > 0 ? all[i - 1].count : 0
              const drop = i > 0 && prev ? Math.round(((prev - f.count) / prev) * 100) : 0
              return (
                <div key={f.key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-700">{f.label}</span>
                    <span className="text-gray-400">
                      <b className="text-gray-900">{f.count}</b> · {pctOfTop}%{i > 0 && drop > 0 ? <span className="text-red-400"> · −{drop}% from previous</span> : null}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${pctOfTop}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-1">Weekly sign-up groups</p>
          <p className="text-[11px] text-gray-400 mb-4">Of the people who joined each week, how many used the app in the last 7 days.</p>
          <div className="space-y-2.5">
            {(data?.cohorts ?? []).map((c) => (
              <div key={c.weekStart} className="flex items-center gap-3 text-xs">
                <span className="w-20 text-gray-500 shrink-0">{new Date(c.weekStart).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                <div className="flex-1 h-2.5 rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${c.pct}%` }} />
                </div>
                <span className="w-28 text-right text-gray-400"><b className="text-gray-800">{c.pct}%</b> of {c.signups}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <p className="font-semibold text-gray-900 text-sm mb-1">Export data</p>
        <p className="text-[11px] text-gray-400 mb-4">Downloads are recorded in the Audit Log because they contain personal data.</p>
        <div className="flex flex-wrap gap-3">
          {(['users', 'payments'] as const).map((k) => (
            <button
              key={k}
              disabled={busy !== null}
              onClick={() => exportCsv(k)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              {busy === k ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {k === 'users' ? 'All users (CSV)' : 'All payments (CSV)'}
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}

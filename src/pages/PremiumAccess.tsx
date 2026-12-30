import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Crown, Loader2, Search, ShieldCheck, ShieldOff } from 'lucide-react'
import {
  getPremiumMesses, getPremiumSettings, setMessSubscription, setPurchaseAccess, setPurchaseMode,
  type PremiumMess, type PurchaseMode,
} from '../lib/api'
import { Badge, Card, PageHeader } from '../components/Layout'

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

export default function PremiumAccess() {
  const qc = useQueryClient()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [access, setAccess] = useState('')
  const [plan, setPlan] = useState('')
  const [days, setDays] = useState<Record<string, number>>({})

  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(id)
  }, [searchInput])

  const settings = useQuery({ queryKey: ['premium-settings'], queryFn: getPremiumSettings, retry: false })
  const list = useQuery({
    queryKey: ['premium-messes', search, access, plan],
    queryFn: () => getPremiumMesses({ search, access, plan }),
    retry: false,
  })
  const forbidden = [settings.error, list.error].some((e) => (e as { response?: { status?: number } } | null)?.response?.status === 403)

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['premium-settings'] })
    qc.invalidateQueries({ queryKey: ['premium-messes'] })
  }
  const mode = useMutation({ mutationFn: (m: PurchaseMode) => setPurchaseMode(m), onSuccess: refresh })
  const allow = useMutation({ mutationFn: (v: { id: string; allowed: boolean }) => setPurchaseAccess(v.id, v.allowed), onSuccess: refresh })
  const grant = useMutation({
    mutationFn: (v: { id: string; plan: 'FREE' | 'PREMIUM'; days?: number }) => setMessSubscription(v.id, v.plan, v.days),
    onSuccess: refresh,
  })

  const s = settings.data
  const rows = list.data?.messes ?? []
  const busy = (id: string) =>
    (allow.isPending && allow.variables?.id === id) || (grant.isPending && grant.variables?.id === id)

  return (
    <div className="w-full p-6 lg:p-8">
      <PageHeader title="Premium Access" subtitle="Choose who can buy Premium, and activate or remove it by hand" />

      {forbidden && (
        <p className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          This account is not a platform admin (PLATFORM_ADMIN_EMAILS on the backend).
        </p>
      )}

      {/* Mode */}
      <Card className="mb-6 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-gray-900">Who can buy Premium</p>
            <p className="mt-0.5 max-w-xl text-sm text-gray-500">
              <b>Everyone</b>: any mess owner or manager can send a bKash payment.{' '}
              <b>Approved only</b>: only the messes you allow below can send a payment; everyone else is told to contact support.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {mode.isPending && <Loader2 size={15} className="animate-spin text-gray-400" />}
            <select
              value={s?.purchaseMode ?? 'OPEN'}
              disabled={!s || mode.isPending}
              onChange={(e) => mode.mutate(e.target.value as PurchaseMode)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="OPEN">Everyone can buy</option>
              <option value="APPROVED_ONLY">Approved messes only</option>
            </select>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-gray-100 pt-4 text-center">
          {[
            { l: 'Approved to buy', v: s?.approvedMesses },
            { l: 'Premium now', v: s?.premiumMesses },
            { l: 'Payments pending', v: s?.pendingPayments },
          ].map((x) => (
            <div key={x.l}>
              <p className="text-xl font-bold text-gray-900">{x.v ?? '—'}</p>
              <p className="text-xs text-gray-400">{x.l}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Filters */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search mess name…"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-8 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>
        <select value={access} onChange={(e) => setAccess(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
          <option value="">All access</option>
          <option value="allowed">Allowed to buy</option>
          <option value="blocked">Not allowed</option>
        </select>
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
          <option value="">All plans</option>
          <option value="PREMIUM">Premium</option>
          <option value="FREE">Free</option>
        </select>
        <span className="ml-auto text-xs text-gray-400">{list.data ? `${list.data.total} messes` : ''}</span>
      </div>

      <Card className="overflow-hidden">
        {list.isLoading ? (
          <div className="flex justify-center py-14"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
        ) : rows.length === 0 ? (
          <p className="py-14 text-center text-sm text-gray-400">No messes found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3">Mess</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Can buy</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((m: PremiumMess) => (
                  <tr key={m.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{m.name}</p>
                      <p className="text-xs text-gray-400">{m.members} members · {m.payments} payments</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-gray-800">{m.owner.name}</p>
                      <p className="text-xs text-gray-400">{m.owner.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {m.isPremium ? (
                        <>
                          <Badge label="Premium" variant="purple" />
                          <p className="mt-1 text-xs text-gray-400">until {fmtDate(m.premiumUntil)}</p>
                        </>
                      ) : (
                        <Badge label="Free" variant="gray" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {m.purchaseAllowed ? <Badge label="Allowed" variant="green" /> : <Badge label="Not allowed" variant="gray" />}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {busy(m.id) && <Loader2 size={14} className="animate-spin text-gray-400" />}
                        <button
                          disabled={busy(m.id)}
                          onClick={() => allow.mutate({ id: m.id, allowed: !m.purchaseAllowed })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                            m.purchaseAllowed ? 'border-gray-200 text-gray-600 hover:bg-gray-50' : 'border-brand bg-brand text-white hover:bg-brand-dark'
                          }`}
                        >
                          {m.purchaseAllowed ? <><ShieldOff size={13} /> Block</> : <><ShieldCheck size={13} /> Allow to buy</>}
                        </button>
                        <select
                          value={days[m.id] ?? 90}
                          onChange={(e) => setDays((d) => ({ ...d, [m.id]: Number(e.target.value) }))}
                          className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
                          aria-label="Days"
                        >
                          <option value={90}>3 months</option>
                          <option value={180}>6 months</option>
                          <option value={365}>1 year</option>
                        </select>
                        <button
                          disabled={busy(m.id)}
                          onClick={() => grant.mutate({ id: m.id, plan: 'PREMIUM', days: days[m.id] ?? 90 })}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          <Crown size={13} /> {m.isPremium ? 'Extend' : 'Activate'}
                        </button>
                        {m.isPremium && (
                          <button
                            disabled={busy(m.id)}
                            onClick={() => { if (window.confirm(`Remove Premium from ${m.name}?`)) grant.mutate({ id: m.id, plan: 'FREE' }) }}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {(allow.isError || grant.isError || mode.isError) && <p className="mt-3 text-sm text-red-500">Something went wrong. Please try again.</p>}
    </div>
  )
}

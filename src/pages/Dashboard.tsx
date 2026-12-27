import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Users, Building2, MessageSquare, Megaphone, TrendingUp, TrendingDown, Radio, Crown,
  CreditCard, Mail, Bell, BarChart2, ChevronRight, CheckCircle2, Smartphone, Wallet, SlidersHorizontal,
} from 'lucide-react'
import {
  getStats, getAdsConfig, getLiveUsers, setAdsEnabled, getAnalytics, getSubscriptions, getInboxUnread,
} from '../lib/api'
import { Card, PageHeader, Toggle } from '../components/Layout'

type Daily = { date: string; label: string; users: number; messes: number }

function Growth({ pct }: { pct?: number }) {
  if (pct === undefined) return null
  const up = pct >= 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${up ? 'text-emerald-600' : 'text-red-500'}`}>
      <Icon size={12} /> {up ? '+' : ''}{pct}% vs previous 30 days
    </span>
  )
}

function MiniBars({ data, color }: { data: Daily[]; color: string }) {
  const max = Math.max(1, ...data.map((d) => d.users))
  return (
    <div className="flex items-end gap-[3px] h-24">
      {data.map((d) => (
        <div key={d.date} className="flex-1 flex flex-col justify-end h-full group relative">
          <div
            className={`${color} rounded-t-sm min-h-[2px] transition-opacity group-hover:opacity-70`}
            style={{ height: `${(d.users / max) * 100}%` }}
          />
          <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-1.5 py-0.5 text-[10px] text-white opacity-0 group-hover:opacity-100">
            {d.label}: {d.users}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const qc = useQueryClient()
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: getStats, retry: false })
  const { data: ads } = useQuery({ queryKey: ['ads'], queryFn: getAdsConfig, retry: false })
  const { data: analytics } = useQuery({ queryKey: ['analytics'], queryFn: getAnalytics, retry: false })
  const { data: subs } = useQuery({
    queryKey: ['subs', 'PENDING'],
    queryFn: () => getSubscriptions('PENDING'),
    refetchInterval: 60_000,
    retry: false,
  })
  const { data: inbox } = useQuery({
    queryKey: ['inbox-unread'],
    queryFn: getInboxUnread,
    refetchInterval: 30_000,
    retry: false,
  })
  const { data: liveData } = useQuery({
    queryKey: ['live-users'],
    queryFn: getLiveUsers,
    refetchInterval: 30_000,
    retry: false,
  })

  const adsMutation = useMutation({
    mutationFn: (enabled: boolean) => setAdsEnabled(enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ads'] }),
  })

  const totals = analytics?.totals
  const growth = analytics?.growth
  const daily: Daily[] = analytics?.dailySeries ?? []
  const topMesses: { id: string; name: string; type: string; members: number }[] = analytics?.topMesses ?? []
  const devices: Record<string, number> = analytics?.devices ?? {}
  const deviceTotal = Object.values(devices).reduce((a, b) => a + b, 0)

  const pendingPayments = subs?.summary?.PENDING ?? 0
  const unreadChats = inbox?.unreadConversations ?? 0
  const openTickets = stats?.openTickets ?? 0
  const premium = totals?.premiumMesses
  const premiumPct = totals?.totalMesses ? Math.round(((premium ?? 0) / totals.totalMesses) * 100) : undefined

  const tiles = [
    {
      label: 'Live Now', value: liveData?.liveUsers ?? '—',
      sub: liveData ? `Updated ${new Date(liveData.asOf).toLocaleTimeString()}` : 'Connecting…',
      icon: Radio, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', live: true,
    },
    {
      label: 'Total Users', value: stats?.totalUsers ?? '—',
      sub: growth ? `+${growth.newUsersThis30} in 30 days` : 'Registered accounts',
      icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100',
    },
    {
      label: 'Total Messes', value: stats?.totalMesses ?? '—',
      sub: growth ? `+${growth.newMessesThis30} in 30 days` : 'Households',
      icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100',
    },
    {
      label: 'Premium Messes', value: premium ?? '—',
      sub: premiumPct !== undefined ? `${premiumPct}% of all messes` : 'Paid plans',
      icon: Crown, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100',
    },
    {
      label: 'Active Members', value: totals?.totalActiveMembers ?? '—',
      sub: 'Across all messes',
      icon: Smartphone, color: 'text-cyan-600', bg: 'bg-cyan-50', border: 'border-cyan-100',
    },
  ]

  const attention = [
    { label: 'Payments to review', count: pendingPayments, to: '/subscriptions', icon: CreditCard, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Unread user messages', count: unreadChats, to: '/messages', icon: Mail, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Open support tickets', count: openTickets, to: '/tickets', icon: MessageSquare, color: 'text-amber-600', bg: 'bg-amber-50' },
  ]
  const allClear = attention.every((a) => !a.count)

  const links = [
    { label: 'Send broadcast', to: '/notifications', icon: Bell },
    { label: 'Premium access', to: '/premium-access', icon: Crown },
    { label: 'Revenue', to: '/revenue', icon: Wallet },
    { label: 'App control', to: '/app-control', icon: SlidersHorizontal },
    { label: 'Analytics', to: '/analytics', icon: BarChart2 },
    { label: 'Users', to: '/users', icon: Users },
    { label: 'Messes', to: '/messes', icon: Building2 },
  ]

  return (
    <div className="p-6 lg:p-8 w-full">
      <PageHeader
        title="Dashboard"
        subtitle="Platform overview — Mess Kit"
        action={
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <TrendingUp size={14} className="text-brand" />
            <span className="font-medium text-brand">Live</span>
          </div>
        }
      />

      {/* Stat tiles */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
        {tiles.map(({ label, value, sub, icon: Icon, color, bg, border, live }: any) => (
          <Card key={label} className={`p-5 hover:shadow-md transition-shadow ${live ? 'ring-1 ring-emerald-200' : ''}`}>
            <div className="mb-4">
              <div className={`inline-flex p-2.5 rounded-xl ${bg} border ${border} relative`}>
                <Icon size={18} className={color} />
                {live && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                )}
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900 leading-none mb-1">{value}</p>
            <p className="text-xs font-semibold text-gray-500">{label}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        {/* Needs attention */}
        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-3">Needs attention</p>
          {allClear ? (
            <div className="flex items-center gap-2 text-sm text-emerald-600 py-4">
              <CheckCircle2 size={18} /> You're all caught up.
            </div>
          ) : (
            <div className="space-y-2">
              {attention.map(({ label, count, to, icon: Icon, color, bg }) => (
                <Link
                  key={label}
                  to={to}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 hover:border-brand/30 hover:bg-gray-50 transition-colors"
                >
                  <div className={`p-2 rounded-lg ${bg}`}><Icon size={16} className={color} /></div>
                  <span className="flex-1 text-sm text-gray-700">{label}</span>
                  <span className={`text-sm font-bold ${count ? color : 'text-gray-300'}`}>{count}</span>
                  <ChevronRight size={14} className="text-gray-300" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* New users chart */}
        <Card className="p-5 xl:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="font-semibold text-gray-900 text-sm">New users — last 30 days</p>
              <Growth pct={growth?.userGrowthPct} />
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-brand hover:underline">Full analytics</Link>
          </div>
          {daily.length ? (
            <MiniBars data={daily} color="bg-brand" />
          ) : (
            <p className="text-xs text-gray-400 py-8 text-center">No data yet</p>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        {/* Top messes */}
        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-3">Largest messes</p>
          {topMesses.length ? (
            <div className="space-y-2.5">
              {topMesses.map((m, i) => (
                <Link key={m.id} to="/messes" className="flex items-center gap-3 text-sm hover:text-brand transition-colors">
                  <span className="w-5 text-xs font-bold text-gray-300">{i + 1}</span>
                  <span className="flex-1 truncate text-gray-700">{m.name}</span>
                  <span className="text-xs font-semibold text-gray-500">{m.members} members</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-4">No data yet</p>
          )}
        </Card>

        {/* Devices */}
        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-3">Users by device</p>
          {deviceTotal ? (
            <div className="space-y-3">
              {Object.entries(devices)
                .sort((a, b) => b[1] - a[1])
                .map(([name, n]) => {
                  const pct = Math.round((n / deviceTotal) * 100)
                  return (
                    <div key={name}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-gray-600 capitalize">{name}</span>
                        <span className="text-gray-400">{n} · {pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-4">No data yet</p>
          )}
        </Card>

        {/* Quick actions */}
        <Card className="p-5">
          <p className="font-semibold text-gray-900 text-sm mb-3">Quick actions</p>
          <div className="flex items-center justify-between rounded-xl border border-gray-100 p-3 mb-2">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${ads?.adsEnabled ? 'bg-green-50' : 'bg-red-50'}`}>
                <Megaphone size={16} className={ads?.adsEnabled ? 'text-green-600' : 'text-red-500'} />
              </div>
              <div>
                <p className="text-sm text-gray-700">Ads</p>
                <p className="text-[11px] text-gray-400">{ads?.adsEnabled ? 'Showing' : 'Paused'}</p>
              </div>
            </div>
            <Toggle
              checked={ads?.adsEnabled ?? true}
              disabled={adsMutation.isPending || ads === undefined}
              onChange={(val) => adsMutation.mutate(val)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {links.map(({ label, to, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="flex items-center gap-2 rounded-xl border border-gray-100 px-3 py-2.5 text-xs font-medium text-gray-600 hover:border-brand/30 hover:text-brand transition-colors"
              >
                <Icon size={14} /> {label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

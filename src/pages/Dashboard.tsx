import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, Building2, MessageSquare, Megaphone, ArrowUpRight, TrendingUp, Radio } from 'lucide-react'
import { getStats, getAdsConfig, getLiveUsers, setAdsEnabled } from '../lib/api'
import { Card, PageHeader, Toggle } from '../components/Layout'

export default function Dashboard() {
  const qc = useQueryClient()
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: getStats, retry: false })
  const { data: ads } = useQuery({ queryKey: ['ads'], queryFn: getAdsConfig, retry: false })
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

  const tiles = [
    {
      label: 'Live Now',
      value: liveData?.liveUsers ?? '—',
      sub: liveData ? `Updated ${new Date(liveData.asOf).toLocaleTimeString()}` : 'Connecting…',
      icon: Radio,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
      live: true,
    },
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? '—',
      sub: 'Registered accounts',
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      label: 'Total Messes',
      value: stats?.totalMesses ?? '—',
      sub: 'Active households',
      icon: Building2,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-100',
    },
    {
      label: 'Open Tickets',
      value: stats?.openTickets ?? '—',
      sub: 'Pending support',
      icon: MessageSquare,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
    },
    {
      label: 'Ads Status',
      value: ads?.adsEnabled !== undefined ? (ads.adsEnabled ? 'Active' : 'Paused') : '—',
      sub: 'AdMob banners',
      icon: Megaphone,
      color: ads?.adsEnabled ? 'text-green-600' : 'text-red-500',
      bg: ads?.adsEnabled ? 'bg-green-50' : 'bg-red-50',
      border: ads?.adsEnabled ? 'border-green-100' : 'border-red-100',
    },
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
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
        {tiles.map(({ label, value, sub, icon: Icon, color, bg, border, live }: any) => (
          <Card key={label} className={`p-5 hover:shadow-md transition-shadow ${live ? 'ring-1 ring-emerald-200' : ''}`}>
            <div className="flex items-start justify-between mb-4">
              <div className={`p-2.5 rounded-xl ${bg} border ${border} relative`}>
                <Icon size={18} className={color} />
                {live && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                )}
              </div>
              <ArrowUpRight size={14} className="text-gray-200 mt-1" />
            </div>
            <p className="text-2xl font-bold text-gray-900 leading-none mb-1">{value}</p>
            <p className="text-xs font-semibold text-gray-500">{label}</p>
            <p className="text-[11px] text-gray-300 mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Ads quick toggle */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-50 rounded-xl border border-green-100">
                <Megaphone size={18} className="text-green-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">Ads Toggle</p>
                <p className="text-xs text-gray-400 mt-0.5">Quick on/off</p>
              </div>
            </div>
            <Toggle
              checked={ads?.adsEnabled ?? true}
              disabled={adsMutation.isPending || ads === undefined}
              onChange={(val) => adsMutation.mutate(val)}
            />
          </div>
        </Card>

        <Card className="p-5 hover:border-brand/30 transition-colors cursor-pointer group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
              <MessageSquare size={18} className="text-amber-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm group-hover:text-brand transition-colors">Support Tickets</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {stats?.openTickets ? `${stats.openTickets} open` : 'Manage requests'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5 hover:border-brand/30 transition-colors cursor-pointer group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
              <Users size={18} className="text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm group-hover:text-brand transition-colors">Users</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {stats?.totalUsers ? `${stats.totalUsers} registered` : 'View all users'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

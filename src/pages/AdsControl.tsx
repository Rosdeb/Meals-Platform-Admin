import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Megaphone, Info, Smartphone, Zap, RefreshCw } from 'lucide-react'
import { getAdsConfig, setAdsEnabled } from '../lib/api'
import { Card, PageHeader, Toggle } from '../components/Layout'

export default function AdsControl() {
  const qc = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const [pendingVal, setPendingVal] = useState<boolean | null>(null)

  const { data, isLoading, refetch } = useQuery({ queryKey: ['ads'], queryFn: getAdsConfig })

  const mutation = useMutation({
    mutationFn: (enabled: boolean) => setAdsEnabled(enabled),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ads'] }); setConfirm(false); setPendingVal(null) },
  })

  const adsEnabled = data?.adsEnabled ?? true

  return (
    <div className="p-6 lg:p-8 w-full">
      <PageHeader
        title="Ads Control"
        subtitle="Remotely toggle AdMob ads — no app update required"
        action={
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-500 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main toggle card — takes 2/3 on large */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`p-3.5 rounded-2xl border transition-colors ${adsEnabled ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                  <Megaphone size={22} className={adsEnabled ? 'text-green-600' : 'text-red-500'} />
                </div>
                <div>
                  <p className="font-bold text-gray-900">In-App Advertisements</p>
                  <p className="text-sm text-gray-400 mt-0.5">AdMob banner · Mess Kit Android</p>
                </div>
              </div>

              {isLoading ? (
                <div className="w-12 h-7 bg-gray-100 rounded-full animate-pulse" />
              ) : (
                <Toggle
                  checked={adsEnabled}
                  disabled={mutation.isPending}
                  onChange={(val) => { setPendingVal(val); setConfirm(true) }}
                />
              )}
            </div>

            {/* Status pill */}
            <div className={`mt-5 px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-colors ${
              adsEnabled ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'
            }`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${adsEnabled ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
              {adsEnabled
                ? 'Ads are active — users see real AdMob banners'
                : 'Ads are paused — no banners loading in the app'
              }
            </div>
          </Card>

          {/* Ad Unit */}
          <Card className="p-5">
            <div className="flex gap-3.5">
              <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-100 h-fit shrink-0">
                <Smartphone size={16} className="text-purple-500" />
              </div>
              <div className="text-sm min-w-0">
                <p className="font-semibold text-gray-800 mb-2">Ad Unit ID</p>
                <code className="text-xs bg-gray-50 border border-gray-100 px-3 py-2 rounded-xl text-gray-600 block font-mono break-all">
                  ca-app-pub-7548214699138468/3119564760
                </code>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex gap-3.5">
              <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-100 h-fit shrink-0">
                <Info size={16} className="text-blue-500" />
              </div>
              <div className="text-sm text-gray-500 space-y-2">
                <p className="font-semibold text-gray-800">How it works</p>
                <p>When toggled off, the app fetches this setting on startup and skips AdMob initialization entirely.</p>
                <p>Change takes effect the next time a user opens the app.</p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex gap-3.5">
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100 h-fit shrink-0">
                <Zap size={16} className="text-amber-500" />
              </div>
              <div className="text-sm text-gray-500 space-y-1.5">
                <p className="font-semibold text-gray-800">Use Cases</p>
                <ul className="space-y-1 list-none">
                  <li className="flex gap-1.5"><span className="text-gray-300">·</span> Pause ads during major issues</li>
                  <li className="flex gap-1.5"><span className="text-gray-300">·</span> Control early release exposure</li>
                  <li className="flex gap-1.5"><span className="text-gray-300">·</span> Test without ad impressions</li>
                </ul>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Confirm modal */}
      {confirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="p-6 max-w-sm w-full shadow-xl">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${pendingVal ? 'bg-green-50' : 'bg-red-50'}`}>
              <Megaphone size={22} className={pendingVal ? 'text-green-600' : 'text-red-500'} />
            </div>
            <p className="font-bold text-gray-900 text-base mb-2">
              {pendingVal ? 'Enable Ads?' : 'Disable Ads?'}
            </p>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              {pendingVal
                ? 'Real AdMob banners will appear for all users on next app open.'
                : 'All AdMob banners will stop loading on next app open.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setConfirm(false); setPendingVal(null) }}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => pendingVal !== null && mutation.mutate(pendingVal)}
                disabled={mutation.isPending}
                className={`flex-1 rounded-xl py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 ${
                  pendingVal ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {mutation.isPending ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

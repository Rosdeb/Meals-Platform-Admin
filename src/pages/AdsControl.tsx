import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Megaphone, Info, Smartphone, Zap, RefreshCw, FlaskConical, BadgeCheck, Save } from 'lucide-react'
import { getAdsConfig, setAdsEnabled, updateAdsConfig, type AdsConfig } from '../lib/api'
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
                  <p className="text-sm text-gray-400 mt-0.5">AdMob · banner, interstitial, app open · Android</p>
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
                ? data?.mode === 'live' ? 'Ads are on — users see real ads' : 'Ads are on — in test mode (Google sample ads)'
                : 'Ads are off — no ads load in the app'
              }
            </div>
          </Card>

          <AdUnitsCard config={data} loading={isLoading} />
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
                <p>The app saves these settings on the phone and checks for changes in the background (at most once an hour), so it never waits for the server.</p>
                <p>Changes reach phones within about an hour, when the app is opened or brought back to the screen.</p>
                <p>Premium messes never see ads, in any mode.</p>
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
                ? 'Ads will start again for free users (within about an hour).'
                : 'Ads stop for everyone (within about an hour).'}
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

const UNIT_ID = /^ca-app-pub-\d{16}\/\d{10}$/

const UNITS = [
  { key: 'bannerId', label: 'Banner' },
  { key: 'interstitialId', label: 'Interstitial' },
  { key: 'appOpenId', label: 'App open' },
] as const

/** Test/live mode and the three ad unit ids the app uses. */
function AdUnitsCard({ config, loading }: { config?: AdsConfig; loading: boolean }) {
  const qc = useQueryClient()
  const [ids, setIds] = useState({ bannerId: '', interstitialId: '', appOpenId: '' })
  const [confirmLive, setConfirmLive] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (config) setIds({ bannerId: config.bannerId, interstitialId: config.interstitialId, appOpenId: config.appOpenId })
  }, [config?.bannerId, config?.interstitialId, config?.appOpenId])

  const save = useMutation({
    mutationFn: updateAdsConfig,
    onSuccess: () => { setError(null); setConfirmLive(false); qc.invalidateQueries({ queryKey: ['ads'] }) },
    onError: (e: any) => setError(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Could not save'),
  })

  const live = config?.mode === 'live'
  const invalid = UNITS.filter((u) => !UNIT_ID.test(ids[u.key].trim()))
  const dirty = !!config && UNITS.some((u) => ids[u.key].trim() !== config[u.key])

  return (
    <Card className="p-5">
      <div className="flex gap-3.5">
        <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-100 h-fit shrink-0">
          <Smartphone size={16} className="text-purple-500" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-800">Ad units</p>
          <p className="text-xs text-gray-400 mt-0.5">
            App ID <code className="font-mono">ca-app-pub-2022098515969630~8803882111</code> is built into the app; these unit ids must come from the same AdMob app.
          </p>

          {/* Mode */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-xl">
            {(['test', 'live'] as const).map((m) => {
              const on = (config?.mode ?? 'test') === m
              return (
                <button
                  key={m}
                  disabled={loading || save.isPending || on}
                  onClick={() => (m === 'live' ? setConfirmLive(true) : save.mutate({ mode: 'test' }))}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    on ? (m === 'live' ? 'bg-white text-green-700 shadow-sm' : 'bg-white text-amber-700 shadow-sm') : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {m === 'live' ? <BadgeCheck size={15} /> : <FlaskConical size={15} />}
                  {m === 'live' ? 'Live ads' : 'Test ads'}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {live
              ? 'Release builds show real ads from the units below and earn money.'
              : 'Release builds show Google\'s sample ads (no earnings, safe for testing). Debug builds always use sample ads.'}
          </p>

          {/* Unit ids */}
          <div className="mt-4 space-y-3">
            {UNITS.map((u) => {
              const bad = !!ids[u.key] && !UNIT_ID.test(ids[u.key].trim())
              return (
                <label key={u.key} className="block">
                  <span className="block text-xs font-semibold text-gray-500 mb-1">{u.label}</span>
                  <input
                    value={ids[u.key]}
                    disabled={loading}
                    onChange={(e) => setIds((v) => ({ ...v, [u.key]: e.target.value }))}
                    spellCheck={false}
                    placeholder="ca-app-pub-0000000000000000/0000000000"
                    className={`w-full font-mono text-xs px-3 py-2.5 rounded-xl border bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 ${
                      bad ? 'border-red-300 focus:ring-red-200' : 'border-gray-200 focus:ring-purple-200'
                    }`}
                  />
                  {bad && <span className="block text-xs text-red-500 mt-1">Not a valid ad unit id (ca-app-pub-…/…)</span>}
                </label>
              )
            })}
          </div>

          {error && <p className="mt-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-gray-400">
              {config?.updatedAt && new Date(config.updatedAt).getTime() > 0 ? `Last changed ${new Date(config.updatedAt).toLocaleString()}` : 'Using the built-in defaults'}
            </span>
            <button
              disabled={!dirty || invalid.length > 0 || save.isPending}
              onClick={() => save.mutate({ bannerId: ids.bannerId.trim(), interstitialId: ids.interstitialId.trim(), appOpenId: ids.appOpenId.trim() })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-40 transition-colors"
            >
              <Save size={15} /> {save.isPending ? 'Saving…' : 'Save ad units'}
            </button>
          </div>
        </div>
      </div>

      {confirmLive && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="p-6 max-w-sm w-full shadow-xl">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 bg-green-50">
              <BadgeCheck size={22} className="text-green-600" />
            </div>
            <p className="font-bold text-gray-900 text-base mb-2">Switch to live ads?</p>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              Free users on release builds will see real ads from these units (within about an hour). Make sure the units are approved in AdMob and belong to app ca-app-pub-2022098515969630~8803882111.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmLive(false)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={() => save.mutate({ mode: 'live' })}
                disabled={save.isPending}
                className="flex-1 rounded-xl py-2.5 text-sm font-bold text-white bg-green-500 hover:bg-green-600 disabled:opacity-50 transition-colors"
              >
                {save.isPending ? 'Saving…' : 'Go live'}
              </button>
            </div>
          </Card>
        </div>
      )}
    </Card>
  )
}

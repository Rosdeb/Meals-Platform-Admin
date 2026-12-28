import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Download, Megaphone, RefreshCw, X } from 'lucide-react'
import { getAppControl, patchAppControl, type AppControl as Cfg } from '../lib/admin-extras'
import { Card, PageHeader, Toggle } from '../components/Layout'

const input =
  'w-full px-3 py-2.5 border rounded-lg text-base sm:text-sm bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2'
const inputOk = `${input} border-gray-200 focus:ring-brand/30 focus:border-brand`
const inputBad = `${input} border-red-300 focus:ring-red-200 focus:border-red-400`
const label = 'block text-sm font-medium text-gray-700 mb-1.5'
const hint = 'text-xs text-gray-400 mt-1.5'

const VERSION = /^\d+\.\d+\.\d+$/
const badVersion = (v: string) => !!v.trim() && !VERSION.test(v.trim())
/** Negative when a is older than b. Both must be valid versions. */
const compare = (a: string, b: string) => {
  const x = a.trim().split('.').map(Number)
  const y = b.trim().split('.').map(Number)
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

function Section({
  title, desc, action, alert, children, footer, onFocus,
}: {
  title: string; desc: string; action?: React.ReactNode; alert?: boolean
  children: React.ReactNode; footer: React.ReactNode; onFocus: () => void
}) {
  return (
    <div onFocusCapture={onFocus}>
      <Card className={`overflow-hidden ${alert ? '!border-red-300' : ''}`}>
        <div className="flex items-start justify-between gap-4 px-5 pt-5">
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">{title}</h2>
            <p className="text-sm text-gray-500 mt-0.5">{desc}</p>
          </div>
          {action}
        </div>
        <div className="px-5 py-5">{children}</div>
        <div className="px-5 py-3 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2 min-h-[61px]">{footer}</div>
      </Card>
    </div>
  )
}

function Switch({ checked, disabled, onChange }: { checked: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <span className="text-sm font-medium text-gray-500">{checked ? 'On' : 'Off'}</span>
      <Toggle checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  )
}

function Actions({
  dirty, invalid, busy, onDiscard, onSave, children,
}: {
  dirty: boolean; invalid?: boolean; busy: boolean; onDiscard: () => void; onSave: () => void; children: React.ReactNode
}) {
  return (
    <>
      <span className={`mr-auto text-xs ${dirty ? 'text-amber-600 font-medium' : 'text-gray-400'}`}>
        {dirty ? 'Unsaved changes' : 'No changes'}
      </span>
      {dirty && (
        <button onClick={onDiscard} disabled={busy} className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors">
          Discard
        </button>
      )}
      <button
        disabled={!dirty || invalid || busy}
        onClick={onSave}
        className="px-4 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
      >
        {children}
      </button>
    </>
  )
}

type Ask = { title: string; body: string; confirm: string; run: () => void }

function ConfirmDialog({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-label={ask.title} className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <Card className="p-6 shadow-xl">
          <p className="font-semibold text-gray-900 mb-2">{ask.title}</p>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">{ask.body}</p>
          <div className="flex gap-3">
            <button autoFocus onClick={onClose} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={() => { ask.run(); onClose() }} className="flex-1 rounded-lg py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700">
              {ask.confirm}
            </button>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Status({ title, value, sub, dot }: { title: string; value: string; sub: string; dot: string }) {
  return (
    <div className="px-5 py-4 min-w-0">
      <p className="text-xs font-medium text-gray-500">{title}</p>
      <p className="flex items-center gap-2 mt-1 font-semibold text-gray-900">
        <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
        <span className="truncate">{value}</span>
      </p>
      <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>
    </div>
  )
}

/** A small phone frame showing what users will see for the current settings. */
type Screen = 'home' | 'maintenance' | 'update'
type Lang = 'en' | 'bn'
const T = {
  en: {
    chip: 'We are working on it', mTitle: 'The app is under maintenance', mFallback: 'We are working on it, we will be back soon.',
    retry: 'Try again', auto: 'This page re-checks automatically', uTitle: 'Update required',
    uMsg: 'Install the new version to keep using the app.', uBtn: 'Update now', safe: 'Your data is safe', help: 'Need help?',
    newVer: 'New version available', updateLink: 'Update',
  },
  bn: {
    chip: 'আমরা কাজ করছি', mTitle: 'অ্যাপ এখন রক্ষণাবেক্ষণে আছে', mFallback: 'আমরা কাজ করছি, একটু পরেই ফিরে আসব।',
    retry: 'আবার চেষ্টা করুন', auto: 'এই পৃষ্ঠা নিজে থেকেই আবার যাচাই করবে', uTitle: 'আপডেট প্রয়োজন',
    uMsg: 'অ্যাপ ব্যবহার চালিয়ে যেতে নতুন সংস্করণ ইনস্টল করুন।', uBtn: 'আপডেট করুন', safe: 'আপনার সব তথ্য নিরাপদ আছে', help: 'সাহায্য লাগবে?',
    newVer: 'নতুন সংস্করণ এসেছে', updateLink: 'আপডেট করুন',
  },
} as const

function StatusBar({ dark = false }: { dark?: boolean }) {
  const c = dark ? 'text-white' : 'text-gray-800'
  return (
    <div className={`h-6 px-4 flex items-center justify-between text-[9px] font-semibold ${c}`}>
      <span>9:41</span>
      <span className="flex items-center gap-1"><span>▂▄▆</span><span className="w-4 h-2 rounded-[2px] border border-current relative"><span className="absolute inset-[1px] right-[3px] bg-current rounded-[1px]" /></span></span>
    </div>
  )
}

function BlockScreen({ maintenance, message, lang }: { maintenance: boolean; message: string; lang: Lang }) {
  const t = T[lang]
  return (
    <div className="h-full bg-white flex flex-col">
      <StatusBar />
      <div className="flex-1 flex flex-col items-center justify-center text-center px-5">
        <div className="relative w-[108px] h-[108px] flex items-center justify-center mb-4">
          <span className="absolute inset-0 rounded-full bg-brand/[0.07]" />
          <span className="absolute inset-3 rounded-full bg-brand/15" />
          <span className="relative w-[58px] h-[58px] rounded-full bg-white shadow-md flex items-center justify-center">
            {maintenance ? <AlertTriangle size={26} className="text-brand" /> : <Download size={26} className="text-brand" />}
          </span>
        </div>
        {maintenance && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 text-brand text-[8px] font-bold px-2 py-0.5 mb-2">
            <span className="w-1 h-1 rounded-full bg-brand" /> {t.chip}
          </span>
        )}
        <p className="text-[13px] font-extrabold text-gray-900 leading-tight mb-1.5">
          {maintenance ? t.mTitle : t.uTitle}
        </p>
        <p className="text-[10px] text-gray-500 leading-relaxed px-1">
          {maintenance ? (message || t.mFallback) : t.uMsg}
        </p>
        <div className="mt-5 w-full h-9 rounded-xl bg-brand text-white text-[11px] font-bold flex items-center justify-center gap-1.5">
          {maintenance ? <RefreshCw size={12} /> : <Download size={12} />} {maintenance ? t.retry : t.uBtn}
        </div>
        <p className="mt-3 text-[8px] text-gray-400">{maintenance ? t.auto : t.safe}</p>
      </div>
      <div className="pb-3 text-center text-[8px] text-gray-400">
        {t.help} <span className="font-semibold text-brand">support@messkit.site</span>
      </div>
    </div>
  )
}

function HomeScreen({ title, message, show, newVersion, lang }: { title: string; message: string; show: boolean; newVersion: string; lang: Lang }) {
  const t = T[lang]
  return (
    <div className="h-full bg-[#f5f6f8] flex flex-col relative">
      <div className="bg-brand text-white">
        <StatusBar dark />
        <div className="px-3.5 pb-4 pt-1">
          <p className="text-[9px] opacity-80">Sunset Sanctuary</p>
          <p className="text-[13px] font-bold">Good evening</p>
        </div>
      </div>
      <div className="px-3 -mt-2 space-y-2 flex-1 overflow-hidden">
        <div className="rounded-xl bg-white shadow-sm p-3">
          <p className="text-[8px] text-gray-400">Meal balance</p>
          <p className="text-[16px] font-extrabold text-gray-900 leading-tight">৳ 1,240</p>
          <div className="mt-2 h-1.5 rounded-full bg-gray-100"><div className="h-full w-2/3 rounded-full bg-brand" /></div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {['Lunch', 'Dinner', 'Bazar'].map((t) => (
            <div key={t} className="rounded-xl bg-white shadow-sm py-2.5 text-center">
              <div className="mx-auto w-5 h-5 rounded-full bg-brand/10 mb-1" />
              <p className="text-[8px] font-semibold text-gray-600">{t}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-white shadow-sm p-3 space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-gray-100" />
              <div className="flex-1 space-y-1"><div className="h-1.5 w-2/3 rounded bg-gray-100" /><div className="h-1.5 w-1/3 rounded bg-gray-100" /></div>
            </div>
          ))}
        </div>
      </div>
      <div className="h-11 bg-white border-t border-gray-100 flex items-center justify-around">
        {[0, 1, 2, 3].map((i) => <span key={i} className={`w-3.5 h-3.5 rounded ${i === 0 ? 'bg-brand' : 'bg-gray-200'}`} />)}
      </div>
      {!show && newVersion && (
        <div className="absolute left-2 right-2 top-7 rounded-xl bg-white shadow-xl p-2.5 flex gap-2 items-start">
          <Download size={14} className="text-brand shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold text-gray-900">{t.newVer}</p>
            <p className="text-[9px] font-bold text-brand mt-1">{t.updateLink}</p>
          </div>
          <X size={12} className="text-gray-500 shrink-0" />
        </div>
      )}
      {show && (
        <div className="absolute left-2 right-2 top-7 rounded-xl bg-white shadow-xl p-2.5 flex gap-2 items-start">
          <Megaphone size={14} className="text-brand shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold text-gray-900 break-words">{title || 'Announcement title'}</p>
            {message && <p className="text-[9px] text-gray-600 mt-0.5 break-words leading-snug">{message}</p>}
          </div>
          <X size={12} className="text-gray-500 shrink-0" />
        </div>
      )}
    </div>
  )
}

function Preview({ form, pick, setPick }: { form: Cfg; pick: Screen | null; setPick: (s: Screen) => void }) {
  const showAnnouncement = !!(form.announcementEnabled && (form.announcementTitle || form.announcementMessage))
  const auto: Screen = form.maintenanceEnabled ? 'maintenance' : 'home'
  const [lang, setLang] = useState<Lang>('en')
  const screen = pick ?? auto
  const tabs: { id: Screen; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'update', label: 'Update' },
  ]
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-gray-900">What users see</h2>
      <p className="text-xs text-gray-400 mt-0.5 mb-4">Includes changes you haven't saved yet.</p>
      <div className="flex gap-1 p-1 mb-4 rounded-xl bg-gray-100">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setPick(t.id)}
            className={`flex-1 text-[11px] font-semibold py-1.5 rounded-lg transition-colors ${
              screen === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mx-auto w-[212px] rounded-[30px] bg-gray-900 p-[7px] shadow-lg">
        <div className="relative h-[400px] rounded-[24px] overflow-hidden bg-white">
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-gray-900 z-10" />
          {screen === 'home' ? (
            <HomeScreen title={form.announcementTitle} message={form.announcementMessage} show={showAnnouncement} newVersion={form.latestVersion} lang={lang} />
          ) : (
            <BlockScreen maintenance={screen === 'maintenance'} message={form.maintenanceMessage} lang={lang} />
          )}
        </div>
      </div>
      <div className="flex justify-center mt-3">
        <div className="inline-flex p-0.5 rounded-lg bg-gray-100 text-[10px] font-semibold">
          {(['en', 'bn'] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLang(l)} className={`px-2.5 py-1 rounded-md ${lang === l ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
              {l === 'en' ? 'English' : 'বাংলা'}
            </button>
          ))}
        </div>
      </div>
      <p className="text-center text-[11px] text-gray-400 mt-2">
        {screen === 'maintenance'
          ? form.maintenanceEnabled ? 'Maintenance is ON — this blocks the app' : 'Maintenance is OFF — users will not see this'
          : screen === 'update'
            ? 'Shown when the installed version is below the minimum'
            : showAnnouncement ? 'Home screen with your announcement' : form.latestVersion ? 'Home screen with the "new version" notice' : 'Normal app — nothing extra shown'}
      </p>
    </Card>
  )
}

export default function AppControl() {
  const qc = useQueryClient()
  const { data, isError, refetch } = useQuery({ queryKey: ['app-control'], queryFn: getAppControl })
  const [form, setForm] = useState<Cfg | null>(null)
  const [screen, setScreen] = useState<Screen | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => { if (data && !form) setForm(data) }, [data, form])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.ok ? 2500 : 6000)
    return () => clearTimeout(t)
  }, [toast])

  const save = useMutation({
    mutationFn: (patch: Partial<Cfg>) => patchAppControl(patch),
    onSuccess: (saved, patch) => {
      qc.setQueryData(['app-control'], saved)
      // Take back only what was sent, so typing in the other sections is not lost.
      const sent = Object.keys(patch) as (keyof Cfg)[]
      setForm((f) => f && { ...f, ...Object.fromEntries(sent.map((k) => [k, saved[k]])), announcementId: saved.announcementId })
      setToast({ ok: true, msg: 'Saved' })
    },
    onError: (e: any) => setToast({ ok: false, msg: e?.response?.data?.detail || e?.response?.data?.message || 'Could not save' }),
  })

  if (!form || !data) {
    return (
      <div className="p-8 text-sm text-gray-500">
        {isError ? (
          <>Could not load the settings. <button onClick={() => refetch()} className="font-semibold text-brand hover:underline">Try again</button></>
        ) : 'Loading…'}
      </div>
    )
  }

  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) => setForm({ ...form, [k]: v })
  const changed = (...keys: (keyof Cfg)[]) => keys.some((k) => form[k] !== data[k])
  const discard = (...keys: (keyof Cfg)[]) => setForm({ ...form, ...Object.fromEntries(keys.map((k) => [k, data[k]])) })
  const busy = save.isPending

  const minBad = badVersion(form.minVersion)
  const latestBad = badVersion(form.latestVersion)
  const urlBad = !!form.storeUrl.trim() && !form.storeUrl.trim().startsWith('https://')
  const minAboveLatest = VERSION.test(form.minVersion.trim()) && VERSION.test(form.latestVersion.trim()) && compare(form.minVersion, form.latestVersion) > 0
  const published = data.announcementEnabled && !!(data.announcementTitle || data.announcementMessage)
  const textChanged = changed('announcementTitle', 'announcementMessage')
  const announcementText = { announcementTitle: form.announcementTitle, announcementMessage: form.announcementMessage }

  const saveVersions = () => {
    const run = () => save.mutate({ minVersion: form.minVersion, latestVersion: form.latestVersion, storeUrl: form.storeUrl })
    if (!form.minVersion.trim() || !changed('minVersion')) return run()
    setAsk({
      title: `Force update below ${form.minVersion.trim()}?`,
      body: 'Anyone on an older version is blocked until they update. Make sure the new version is already live in the store.',
      confirm: 'Force update',
      run,
    })
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full max-w-7xl mx-auto">
      <PageHeader title="App Control" subtitle="Changes apply to the mobile app without a new release." />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border bg-white px-4 py-3 text-sm font-medium shadow-lg flex items-center gap-2 ${
            toast.ok ? 'border-emerald-200 text-emerald-700' : 'border-red-200 text-red-600'
          }`}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />} {toast.msg}
        </div>
      )}

      {ask && <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />}

      {/* Live status: what is saved right now */}
      <Card className="mb-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
        <Status
          title="App status"
          value={data.maintenanceEnabled ? 'Under maintenance' : 'Live'}
          sub={data.maintenanceEnabled ? 'Users are blocked' : 'Everyone can use the app'}
          dot={data.maintenanceEnabled ? 'bg-red-500' : 'bg-emerald-500'}
        />
        <Status
          title="Forced update"
          value={data.minVersion ? `Below ${data.minVersion}` : 'Off'}
          sub={data.latestVersion ? `Latest version ${data.latestVersion}` : 'No update prompt'}
          dot={data.minVersion ? 'bg-amber-500' : 'bg-gray-300'}
        />
        <Status
          title="Announcement"
          value={published ? 'Published' : 'Off'}
          sub={published ? data.announcementTitle || data.announcementMessage : 'Nothing shown to users'}
          dot={published ? 'bg-emerald-500' : 'bg-gray-300'}
        />
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <Section
            title="Maintenance mode"
            desc="Blocks the app with a “back soon” screen. Use it during a deploy or outage."
            alert={data.maintenanceEnabled}
            onFocus={() => setScreen('maintenance')}
            action={
              <Switch
                checked={form.maintenanceEnabled}
                disabled={busy}
                onChange={(v) => {
                  const run = () => save.mutate({ maintenanceEnabled: v, maintenanceMessage: form.maintenanceMessage })
                  if (!v) return run()
                  setAsk({
                    title: 'Turn on maintenance mode?',
                    body: 'Every user is blocked from the app until you turn it off.',
                    confirm: 'Turn on',
                    run,
                  })
                }}
              />
            }
            footer={
              <Actions
                dirty={changed('maintenanceMessage')}
                busy={busy}
                onDiscard={() => discard('maintenanceMessage')}
                onSave={() => save.mutate({ maintenanceMessage: form.maintenanceMessage })}
              >
                Save message
              </Actions>
            }
          >
            <label htmlFor="maintenance-message" className={label}>Message shown to users</label>
            <textarea id="maintenance-message" rows={2} maxLength={300} value={form.maintenanceMessage} onChange={(e) => set('maintenanceMessage', e.target.value)} className={inputOk} />
            <p className={`${hint} text-right`}>{form.maintenanceMessage.length}/300</p>
          </Section>

          <Section
            title="App updates"
            desc="Versions use the format 1.2.3. Leave a field empty to turn that check off."
            onFocus={() => setScreen('update')}
            footer={
              <Actions
                dirty={changed('minVersion', 'latestVersion', 'storeUrl')}
                invalid={minBad || latestBad || urlBad}
                busy={busy}
                onDiscard={() => discard('minVersion', 'latestVersion', 'storeUrl')}
                onSave={saveVersions}
              >
                Save update settings
              </Actions>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="min-version" className={label}>Minimum version</label>
                <input id="min-version" value={form.minVersion} onChange={(e) => set('minVersion', e.target.value)} placeholder="1.0.0" className={minBad ? inputBad : inputOk} />
                <p className={minBad ? 'text-xs text-red-600 mt-1.5' : hint}>{minBad ? 'Use the format 1.2.3' : 'Older versions must update.'}</p>
              </div>
              <div>
                <label htmlFor="latest-version" className={label}>Latest version</label>
                <input id="latest-version" value={form.latestVersion} onChange={(e) => set('latestVersion', e.target.value)} placeholder="1.0.9" className={latestBad ? inputBad : inputOk} />
                <p className={latestBad ? 'text-xs text-red-600 mt-1.5' : hint}>{latestBad ? 'Use the format 1.2.3' : 'Older versions see a prompt they can close.'}</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="store-url" className={label}>Store link</label>
                <input id="store-url" value={form.storeUrl} onChange={(e) => set('storeUrl', e.target.value)} className={urlBad ? inputBad : inputOk} />
                {urlBad && <p className="text-xs text-red-600 mt-1.5">The link must start with https://</p>}
              </div>
            </div>
            {(minAboveLatest || (!!form.minVersion.trim() && changed('minVersion'))) && (
              <p className="mt-4 flex gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                <AlertTriangle size={14} className="shrink-0 mt-px" />
                {minAboveLatest
                  ? 'The minimum version is higher than the latest version. Users could be locked out.'
                  : 'Release this version in the store before saving, or users are locked out.'}
              </p>
            )}
          </Section>

          <Section
            title="Announcement"
            desc="Shown once to each user. Changing the text shows it to everyone again."
            onFocus={() => setScreen('home')}
            action={
              <Switch
                checked={form.announcementEnabled}
                disabled={busy}
                // Turning it on also saves typed text, so what goes live matches the preview.
                onChange={(v) => save.mutate({ announcementEnabled: v, ...(v && textChanged ? announcementText : {}) })}
              />
            }
            footer={
              <Actions
                dirty={textChanged}
                busy={busy}
                onDiscard={() => discard('announcementTitle', 'announcementMessage')}
                onSave={() => save.mutate(announcementText)}
              >
                {data.announcementEnabled ? 'Publish changes' : 'Save draft'}
              </Actions>
            }
          >
            <label htmlFor="announcement-title" className={label}>Title</label>
            <input id="announcement-title" value={form.announcementTitle} maxLength={80} onChange={(e) => set('announcementTitle', e.target.value)} className={inputOk} />
            <p className={`${hint} text-right`}>{form.announcementTitle.length}/80</p>
            <label htmlFor="announcement-message" className={label}>Message</label>
            <textarea id="announcement-message" rows={3} maxLength={400} value={form.announcementMessage} onChange={(e) => set('announcementMessage', e.target.value)} className={inputOk} />
            <p className={`${hint} text-right`}>{form.announcementMessage.length}/400</p>
          </Section>
        </div>

        <div className="xl:sticky xl:top-6">
          <Preview form={form} pick={screen} setPick={setScreen} />
        </div>
      </div>
    </div>
  )
}

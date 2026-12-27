import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Download, Megaphone, Power, RefreshCw, Smartphone, X } from 'lucide-react'
import { getAppControl, patchAppControl, type AppControl as Cfg } from '../lib/admin-extras'
import { Card, PageHeader, Toggle } from '../components/Layout'

const input =
  'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand'
const label = 'block text-xs font-semibold text-gray-500 mb-1.5'
const hint = 'text-[11px] text-gray-400 mt-1.5'

function Section({
  icon, tone, title, desc, action, children, footer,
}: {
  icon: React.ReactNode; tone: string; title: string; desc: string
  action?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-gray-50">
        <div className="flex items-start gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl border shrink-0 ${tone}`}>{icon}</div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm">{title}</p>
            <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
      {footer && <div className="px-5 py-3 bg-gray-50/60 border-t border-gray-50 flex justify-end">{footer}</div>}
    </Card>
  )
}

function SaveButton({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="px-4 py-2 rounded-xl bg-brand text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
    >
      {children}
    </button>
  )
}

function StatusTile({ icon, title, value, sub, dot }: { icon: React.ReactNode; title: string; value: string; sub: string; dot: string }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-gray-500 shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">{title}</p>
        <p className="flex items-center gap-2 text-sm font-bold text-gray-900 truncate">
          <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${dot}`} /> {value}
        </p>
        <p className="text-[11px] text-gray-400 truncate">{sub}</p>
      </div>
    </Card>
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

function Preview({ form }: { form: Cfg }) {
  const showAnnouncement = !!(form.announcementEnabled && (form.announcementTitle || form.announcementMessage))
  const auto: Screen = form.maintenanceEnabled ? 'maintenance' : 'home'
  const [pick, setPick] = useState<Screen | null>(null)
  const [lang, setLang] = useState<Lang>('en')
  const screen = pick ?? auto
  const tabs: { id: Screen; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'update', label: 'Update' },
  ]
  return (
    <Card className="p-5">
      <p className="font-semibold text-gray-900 text-sm mb-1">What users see</p>
      <p className="text-[11px] text-gray-400 mb-3">Preview of the real app screens, using the values on this page.</p>
      <div className="flex gap-1 p-1 mb-4 rounded-xl bg-gray-100">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setPick(t.id === auto && !pick ? null : t.id)}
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
  const { data } = useQuery({ queryKey: ['app-control'], queryFn: getAppControl })
  const [form, setForm] = useState<Cfg | null>(null)
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => { if (data && !form) setForm(data) }, [data, form])

  const save = useMutation({
    mutationFn: (patch: Partial<Cfg>) => patchAppControl(patch),
    onSuccess: (d) => {
      qc.setQueryData(['app-control'], d)
      setForm(d)
      setToast({ ok: true, msg: 'Saved' })
      setTimeout(() => setToast(null), 2500)
    },
    onError: (e: any) => setToast({ ok: false, msg: e?.response?.data?.detail || e?.response?.data?.message || 'Could not save' }),
  })

  if (!form || !data) return <div className="p-8 text-sm text-gray-400">Loading…</div>
  const set = <K extends keyof Cfg>(k: K, v: Cfg[K]) => setForm({ ...form, [k]: v })
  const busy = save.isPending

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader title="App Control" subtitle="Emergency switches for the mobile app — changes apply without a new release" />

      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 rounded-xl px-4 py-3 text-sm font-medium shadow-lg flex items-center gap-2 ${
            toast.ok ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {toast.ok && <CheckCircle2 size={16} />} {toast.msg}
        </div>
      )}

      {/* Current status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <StatusTile
          icon={<Power size={18} />}
          title="App status"
          value={data.maintenanceEnabled ? 'Maintenance' : 'Live'}
          sub={data.maintenanceEnabled ? 'Users are blocked' : 'Everyone can use the app'}
          dot={data.maintenanceEnabled ? 'bg-red-500' : 'bg-emerald-500'}
        />
        <StatusTile
          icon={<Smartphone size={18} />}
          title="Version rule"
          value={data.minVersion ? `Min ${data.minVersion}` : 'No forced update'}
          sub={data.latestVersion ? `Latest ${data.latestVersion}` : 'No update prompt'}
          dot={data.minVersion ? 'bg-amber-500' : 'bg-gray-300'}
        />
        <StatusTile
          icon={<Megaphone size={18} />}
          title="Announcement"
          value={data.announcementEnabled && (data.announcementTitle || data.announcementMessage) ? 'Published' : 'Off'}
          sub={data.announcementTitle || 'Nothing shown to users'}
          dot={data.announcementEnabled && (data.announcementTitle || data.announcementMessage) ? 'bg-emerald-500' : 'bg-gray-300'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 space-y-5 min-w-0">
          {/* Maintenance */}
          <Section
            icon={<AlertTriangle size={18} className="text-red-500" />}
            tone="bg-red-50 border-red-100"
            title="Maintenance mode"
            desc="Shows a “back soon” screen to everyone who opens the app. Use it during a deploy or outage."
            action={
              <Toggle
                checked={form.maintenanceEnabled}
                disabled={busy}
                onChange={(v) => {
                  if (v && !window.confirm('Turn ON maintenance mode? Users will be blocked from the app until you turn it off.')) return
                  save.mutate({ maintenanceEnabled: v, maintenanceMessage: form.maintenanceMessage })
                }}
              />
            }
            footer={
              <SaveButton disabled={busy || form.maintenanceMessage === data.maintenanceMessage} onClick={() => save.mutate({ maintenanceMessage: form.maintenanceMessage })}>
                Save message
              </SaveButton>
            }
          >
            <label className={label}>Message shown to users</label>
            <textarea rows={2} maxLength={300} value={form.maintenanceMessage} onChange={(e) => set('maintenanceMessage', e.target.value)} className={input} />
            <p className={hint}>{form.maintenanceMessage.length}/300</p>
          </Section>

          {/* Updates */}
          <Section
            icon={<Download size={18} className="text-blue-600" />}
            tone="bg-blue-50 border-blue-100"
            title="App updates"
            desc="Below the minimum version the app is blocked until updated. Below the latest version users see a dismissible prompt."
            footer={
              <SaveButton
                disabled={busy || (form.minVersion === data.minVersion && form.latestVersion === data.latestVersion && form.storeUrl === data.storeUrl)}
                onClick={() => {
                  if (form.minVersion && form.minVersion !== data.minVersion && !window.confirm(`Force everyone below ${form.minVersion} to update?`)) return
                  save.mutate({ minVersion: form.minVersion, latestVersion: form.latestVersion, storeUrl: form.storeUrl })
                }}
              >
                Save update settings
              </SaveButton>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Minimum version (forced)</label>
                <input value={form.minVersion} onChange={(e) => set('minVersion', e.target.value)} placeholder="e.g. 1.0.0" className={input} />
              </div>
              <div>
                <label className={label}>Latest version (optional prompt)</label>
                <input value={form.latestVersion} onChange={(e) => set('latestVersion', e.target.value)} placeholder="e.g. 1.0.9" className={input} />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Store link</label>
                <input value={form.storeUrl} onChange={(e) => set('storeUrl', e.target.value)} className={input} />
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2.5 text-[11px] text-amber-800">
              Use the format 1.2.3 and leave a field empty to turn that check off. Release the new version in the store <b>before</b> raising the minimum, or everyone is locked out.
            </div>
          </Section>

          {/* Announcement */}
          <Section
            icon={<Megaphone size={18} className="text-amber-600" />}
            tone="bg-amber-50 border-amber-100"
            title="Announcement"
            desc="A notice shown once per user when they open the app. Editing the text shows it again to everyone."
            action={<Toggle checked={form.announcementEnabled} disabled={busy} onChange={(v) => save.mutate({ announcementEnabled: v })} />}
            footer={
              <SaveButton
                disabled={busy || (form.announcementTitle === data.announcementTitle && form.announcementMessage === data.announcementMessage)}
                onClick={() => save.mutate({ announcementTitle: form.announcementTitle, announcementMessage: form.announcementMessage })}
              >
                Publish announcement
              </SaveButton>
            }
          >
            <label className={label}>Title</label>
            <input value={form.announcementTitle} maxLength={80} onChange={(e) => set('announcementTitle', e.target.value)} className={input} />
            <p className={hint}>{form.announcementTitle.length}/80</p>
            <label className={`${label} mt-3`}>Message</label>
            <textarea rows={3} maxLength={400} value={form.announcementMessage} onChange={(e) => set('announcementMessage', e.target.value)} className={input} />
            <p className={hint}>{form.announcementMessage.length}/400</p>
          </Section>
        </div>

        {/* Preview */}
        <div className="xl:sticky xl:top-6">
          <Preview form={form} />
        </div>
      </div>
    </div>
  )
}

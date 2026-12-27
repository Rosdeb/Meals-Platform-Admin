import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X, Smartphone, MapPin, Globe, Store, ShieldAlert, ExternalLink } from 'lucide-react'
import { suspendUser, unsuspendUser } from '../lib/admin-extras'
import { getUserDetail } from '../lib/api'
import { Badge } from './Layout'

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

function Row({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm border-b border-gray-50 last:border-0">
      <span className="text-gray-400 shrink-0">{label}</span>
      <span className="text-gray-800 font-medium text-right break-all">{value || '—'}</span>
    </div>
  )
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{icon}{title}</p>
      {children}
    </div>
  )
}

export default function UserDetailDrawer({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data: u, isLoading, error } = useQuery({ queryKey: ['user', userId], queryFn: () => getUserDetail(userId) })
  const qc = useQueryClient()
  const refresh = () => { qc.invalidateQueries({ queryKey: ['user', userId] }); qc.invalidateQueries({ queryKey: ['users'] }) }
  const suspend = useMutation({ mutationFn: (reason: string) => suspendUser(userId, reason), onSuccess: refresh, onError: (e: any) => window.alert(e?.response?.data?.detail || 'Could not suspend') })
  const restore = useMutation({ mutationFn: () => unsuspendUser(userId), onSuccess: refresh })
  const suspendedAt = (u as any)?.suspendedAt as string | null | undefined
  const suspendReason = (u as any)?.suspendReason as string | null | undefined
  const c = u?.device.client
  const place = [c?.city, c?.region, c?.country].filter(Boolean).join(', ')

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="font-bold text-gray-900 text-lg">{u?.name ?? 'User details'}</p>
            <p className="text-xs text-gray-400">{u?.email}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
        </div>

        {isLoading ? <p className="text-sm text-gray-400">Loading…</p>
          : error || !u ? <p className="text-sm text-red-500">Could not load user</p>
          : (
          <>
            <Section icon={<Globe size={13} />} title="Account">
              <Row label="Phone" value={u.phone} />
              <Row label="Email" value={u.emailVerified ? 'Verified' : 'Unverified'} />
              <Row label="Sign-in" value={u.googleLinkedAt ? (u.signupMethod === 'google' ? 'Google (signed up with Google)' : 'Email + Google') : 'Email & password'} />
              {u.googleLinkedAt && <Row label="Google linked" value={fmt(u.googleLinkedAt)} />}
              <Row label="Language" value={u.language} />
              <Row label="Joined" value={fmt(u.createdAt)} />
              <Row label="Last active" value={fmt(u.lastActiveAt)} />
              <Row label="Mess owned" value={u.ownedMessCount} />
              <Row label="Support tickets" value={u.supportTicketCount} />
            </Section>

            <Section icon={<ShieldAlert size={13} />} title="Account status">
              {suspendedAt ? (
                <>
                  <div className="mb-2"><Badge label="Suspended" variant="red" /></div>
                  <Row label="Since" value={fmt(suspendedAt)} />
                  <Row label="Reason" value={suspendReason} />
                  <button
                    disabled={restore.isPending}
                    onClick={() => { if (window.confirm(`Restore access for ${u.email}?`)) restore.mutate() }}
                    className="mt-3 w-full py-2.5 rounded-xl border border-emerald-200 text-emerald-700 text-sm font-semibold hover:bg-emerald-50 disabled:opacity-50"
                  >Restore access</button>
                </>
              ) : (
                <>
                  <div className="mb-2"><Badge label="Active" variant="green" /></div>
                  <button
                    disabled={suspend.isPending}
                    onClick={() => {
                      const reason = window.prompt(`Suspend ${u.email}? They are logged out and cannot sign in.\n\nReason (optional):`)
                      if (reason !== null) suspend.mutate(reason)
                    }}
                    className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 disabled:opacity-50"
                  >Suspend account</button>
                </>
              )}
            </Section>

            <Section icon={<Smartphone size={13} />} title="Device">
              <div className="mb-2"><Badge label={u.device.lastPlatform} variant={u.device.lastPlatform === 'unknown' ? 'gray' : 'blue'} /></div>
              <Row label="Model" value={c?.deviceModel} />
              <Row label="OS version" value={c?.osVersion} />
              <Row label="App version" value={c?.appVersion} />
              <Row label="Locale" value={c?.locale} />
              <Row label="User agent" value={c?.userAgent} />
              <Row label="Last seen" value={fmt(c?.seenAt)} />
              {u.device.registered.length > 0 && (
                <p className="text-xs text-gray-400 mt-2">Push devices: {u.device.registered.map((d) => d.platform).join(', ')}</p>
              )}
            </Section>

            <Section icon={<MapPin size={13} />} title="Network & location">
              <div className="flex justify-between items-center gap-4 py-2 text-sm border-b border-gray-50">
                <span className="text-gray-400 shrink-0">IP address</span>
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-gray-800 font-medium text-right break-all">{u.device.lastIp || '—'}</span>
                  {u.device.lastIp && (
                    <a
                      href={`https://ipinfo.io/${encodeURIComponent(u.device.lastIp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Look up this IP's approximate location (opens ipinfo.io)"
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    >
                      <MapPin size={12} /> Locate <ExternalLink size={11} />
                    </a>
                  )}
                </span>
              </div>
              <Row label="Location" value={place} />
              <Row label="Timezone" value={c?.timezone} />
              <Row label="Coordinates" value={c?.lat != null && c?.lon != null ? `${c.lat}, ${c.lon}` : null} />
              <p className="text-[11px] text-gray-300 mt-1">Approximate, from IP address.</p>
            </Section>

            <Section icon={<Store size={13} />} title={`Messes (${u.messes.length})`}>
              {u.messes.length === 0 ? <p className="text-sm text-gray-400">Not in any mess</p> : u.messes.map((m) => (
                <div key={m.memberId} className="flex items-center justify-between py-2 text-sm border-b border-gray-50 last:border-0">
                  <span className="font-medium text-gray-800">{m.mess.name}</span>
                  <span className="flex gap-1.5">
                    {m.isOwner && <Badge label="Owner" variant="purple" />}
                    <Badge label={m.mess.plan} variant={m.mess.plan === 'PREMIUM' ? 'orange' : 'gray'} />
                    {!m.isActive && <Badge label="Inactive" variant="red" />}
                  </span>
                </div>
              ))}
            </Section>
          </>
        )}
      </div>
    </div>
  )
}

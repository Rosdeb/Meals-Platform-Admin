import { useState, useRef, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Users, Building2, UserCheck, UtensilsCrossed,
  Wallet, Crown, TrendingUp, TrendingDown, Minus,
} from 'lucide-react'
import { getAnalytics } from '../lib/api'

// ─── Design tokens — Cloudflare light style, validated palette ────────────────
// Palette: #d9541a (orange) + #257de0 (blue) on #ffffff — ALL CHECKS PASS
const T = {
  bg:         '#f3f4f6',
  surface:    '#ffffff',
  surfaceHov: '#f9fafb',
  border:     '#e5e7eb',
  borderSub:  '#f3f4f6',
  textPri:    '#111827',
  textSec:    '#6b7280',
  textDim:    '#9ca3af',
  grid:       '#f3f4f6',
  baseline:   '#e5e7eb',
  orange:     '#d9541a',   // validated slot 1 (primary — Users)
  blue:       '#257de0',   // validated slot 2 (Messes)
  good:       '#006c10',
  bad:        '#dc3c3d',
}

// ─── Smooth bezier path ───────────────────────────────────────────────────────
function smoothD(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`
  for (let i = 1; i < pts.length; i++) {
    const cpx = ((pts[i - 1].x + pts[i].x) / 2).toFixed(2)
    d += ` C ${cpx} ${pts[i - 1].y.toFixed(2)}, ${cpx} ${pts[i].y.toFixed(2)}, ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`
  }
  return d
}

// ─── Area chart ───────────────────────────────────────────────────────────────
interface DaySeries { date: string; label: string; users: number; messes: number }

function AreaChart({ data }: { data: DaySeries[] }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [crosshair, setCrosshair] = useState<number | null>(null)

  const W = 900, H = 220
  const PAD = { top: 16, right: 16, bottom: 32, left: 44 }
  const iW = W - PAD.left - PAD.right
  const iH = H - PAD.top - PAD.bottom
  const n = data.length

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current || n < 2) return
    const rect = svgRef.current.getBoundingClientRect()
    const mx = ((e.clientX - rect.left) / rect.width) * W - PAD.left
    setCrosshair(Math.min(n - 1, Math.max(0, Math.round((mx / iW) * (n - 1)))))
  }, [n, iW])

  if (n < 2) return (
    <div style={{ height: H, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.textDim, fontSize: 13, fontFamily: 'system-ui' }}>
      No data yet
    </div>
  )

  const maxVal = Math.max(...data.flatMap(d => [d.users, d.messes]), 1)
  const rawStep = maxVal / 4
  const tickStep = rawStep <= 1 ? 1 : Math.ceil(rawStep / (rawStep >= 10 ? 5 : 1)) * (rawStep >= 10 ? 5 : 1)
  const yTop = tickStep * 4

  const px = (i: number) => PAD.left + (i / (n - 1)) * iW
  const py = (v: number) => PAD.top + iH - (v / yTop) * iH
  const bottom = PAD.top + iH

  const uPts = data.map((d, i) => ({ x: px(i), y: py(d.users) }))
  const mPts = data.map((d, i) => ({ x: px(i), y: py(d.messes) }))

  const closeArea = (pts: { x: number; y: number }[]) =>
    ` L ${pts[pts.length - 1].x.toFixed(2)} ${bottom.toFixed(2)} L ${pts[0].x.toFixed(2)} ${bottom.toFixed(2)} Z`

  const ticks = Array.from({ length: 5 }, (_, i) => i * tickStep)
  const showEvery = Math.max(1, Math.ceil(n / 10))
  const ci = crosshair

  return (
    <div style={{ position: 'relative' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', display: 'block', cursor: 'crosshair' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setCrosshair(null)}
      >
        <defs>
          <linearGradient id="gO" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={T.orange} stopOpacity="0.12" />
            <stop offset="100%" stopColor={T.orange} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={T.blue} stopOpacity="0.10" />
            <stop offset="100%" stopColor={T.blue} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Gridlines + y-axis ticks */}
        {ticks.map(v => {
          const y = py(v)
          const lbl = v >= 10000 ? `${(v / 1000).toFixed(0)}k` : String(v)
          return (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y}
                stroke={v === 0 ? T.baseline : T.grid} strokeWidth="1" />
              <text x={PAD.left - 8} y={y + 4} textAnchor="end"
                fontSize="10" fill={T.textDim}
                style={{ fontVariantNumeric: 'tabular-nums', fontFamily: 'system-ui' }}>
                {lbl}
              </text>
            </g>
          )
        })}

        {/* X-axis labels */}
        {data.map((d, i) => i % showEvery === 0 && (
          <text key={i} x={px(i)} y={H - 6} textAnchor="middle"
            fontSize="10" fill={T.textDim} style={{ fontFamily: 'system-ui' }}>
            {d.label}
          </text>
        ))}

        {/* Area fills — ~10% opacity per mark spec */}
        <path d={smoothD(uPts) + closeArea(uPts)} fill="url(#gO)" />
        <path d={smoothD(mPts) + closeArea(mPts)} fill="url(#gB)" />

        {/* Lines — 2px per mark spec */}
        <path d={smoothD(uPts)} fill="none" stroke={T.orange} strokeWidth="2"
          strokeLinejoin="round" strokeLinecap="round" />
        <path d={smoothD(mPts)} fill="none" stroke={T.blue} strokeWidth="2"
          strokeLinejoin="round" strokeLinecap="round" />

        {/* Crosshair */}
        {ci !== null && (
          <>
            <line x1={px(ci)} x2={px(ci)} y1={PAD.top} y2={bottom}
              stroke={T.border} strokeWidth="1" />
            {/* Surface ring (2px) + dot (r=4) per mark spec */}
            <circle cx={px(ci)} cy={py(data[ci].users)} r={6} fill={T.surface} />
            <circle cx={px(ci)} cy={py(data[ci].users)} r={4} fill={T.orange} />
            <circle cx={px(ci)} cy={py(data[ci].messes)} r={6} fill={T.surface} />
            <circle cx={px(ci)} cy={py(data[ci].messes)} r={4} fill={T.blue} />
          </>
        )}
      </svg>

      {/* Tooltip — values lead, labels follow; line keys not boxes per spec */}
      {ci !== null && (
        <div style={{
          position: 'absolute', top: PAD.top,
          left: `clamp(8px, calc(${((px(ci)) / W) * 100}% + 12px), calc(100% - 160px))`,
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 8, padding: '8px 12px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
          pointerEvents: 'none', minWidth: 148,
        }}>
          <p style={{ fontSize: 11, color: T.textSec, marginBottom: 6, fontFamily: 'system-ui', fontWeight: 500 }}>
            {data[ci].label}
          </p>
          {[
            { label: 'New users', value: data[ci].users, color: T.orange },
            { label: 'New messes', value: data[ci].messes, color: T.blue },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <svg width="16" height="2" style={{ flexShrink: 0 }}>
                <line x1="0" y1="1" x2="16" y2="1" stroke={color} strokeWidth="2" />
              </svg>
              <span style={{ fontSize: 13, fontWeight: 700, color: T.textPri, fontVariantNumeric: 'tabular-nums', fontFamily: 'system-ui', flex: 1 }}>
                {value}
              </span>
              <span style={{ fontSize: 11, color: T.textSec, fontFamily: 'system-ui' }}>{label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Spark({ values, color }: { values: number[]; color: string }) {
  if (!values.length || values.every(v => v === 0)) return null
  const max = Math.max(...values, 1)
  const W = 80, H = 28
  const pts = values.map((v, i) => ({ x: (i / (values.length - 1)) * W, y: H - (v / max) * H }))
  const id = `sg${color.replace('#', '')}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: 80, height: 28 }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={smoothD(pts) + ` L ${pts[pts.length - 1].x} ${H} L 0 ${H} Z`} fill={`url(#${id})`} />
      <path d={smoothD(pts)} fill="none" stroke={color} strokeWidth="1.5"
        strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

// ─── Growth delta ─────────────────────────────────────────────────────────────
function Delta({ pct }: { pct: number }) {
  const up = pct > 0, flat = pct === 0
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown
  const color = flat ? T.textDim : up ? T.good : T.bad
  const bg = flat ? '#f9fafb' : up ? '#f0fdf4' : '#fef2f2'
  const border = flat ? T.border : up ? '#bbf7d0' : '#fecaca'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      fontSize: 11, fontWeight: 600, color, background: bg,
      border: `1px solid ${border}`, borderRadius: 6, padding: '2px 7px',
    }}>
      <Icon size={10} />
      {flat ? '—' : `${up ? '+' : ''}${pct}%`}
    </span>
  )
}

// ─── Stat tile ────────────────────────────────────────────────────────────────
function StatTile({ label, value, sub, icon: Icon, iconColor, pct, spark, sparkColor }: {
  label: string; value?: number; sub?: string
  icon: React.ElementType; iconColor: string
  pct?: number; spark?: number[]; sparkColor?: string
}) {
  return (
    <div style={{
      background: T.surface, border: `1px solid ${T.border}`,
      borderRadius: 12, padding: '18px 20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 9,
          background: `${iconColor}14`,
          border: `1px solid ${iconColor}22`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={16} color={iconColor} />
        </div>
        {pct !== undefined && <Delta pct={pct} />}
      </div>

      <p style={{
        fontSize: 28, fontWeight: 700, color: T.textPri,
        lineHeight: 1, fontVariantNumeric: 'tabular-nums',
        fontFamily: 'system-ui', margin: '0 0 4px',
      }}>
        {value?.toLocaleString() ?? '—'}
      </p>
      <p style={{ fontSize: 12, fontWeight: 500, color: T.textSec, fontFamily: 'system-ui', margin: 0 }}>{label}</p>
      {sub && <p style={{ fontSize: 11, color: T.textDim, fontFamily: 'system-ui', margin: '3px 0 0' }}>{sub}</p>}

      {spark && sparkColor && (
        <div style={{ marginTop: 10 }}>
          <Spark values={spark} color={sparkColor} />
        </div>
      )}
    </div>
  )
}

// ─── Top messes ───────────────────────────────────────────────────────────────
function TopMesses({ items }: { items: { id: string; name: string; type: string; members: number }[] }) {
  const max = items[0]?.members || 1
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {items.map((m, i) => (
        <div key={m.id}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: T.textDim, width: 16, flexShrink: 0 }}>#{i + 1}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: T.textPri, fontFamily: 'system-ui', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {m.name}
              </span>
              <span style={{
                fontSize: 10, fontWeight: 700, color: T.textSec,
                background: T.bg, border: `1px solid ${T.border}`,
                borderRadius: 4, padding: '1px 5px', flexShrink: 0,
              }}>{m.type}</span>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: T.textPri, fontVariantNumeric: 'tabular-nums', fontFamily: 'system-ui', flexShrink: 0, marginLeft: 12 }}>
              {m.members}
            </span>
          </div>
          <div style={{ height: 4, background: T.bg, borderRadius: 999, overflow: 'hidden' }}>
            <div style={{
              height: '100%', background: T.orange, borderRadius: 999,
              width: `${Math.round((m.members / max) * 100)}%`,
              transition: 'width 0.5s cubic-bezier(.4,0,.2,1)',
            }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Device breakdown ─────────────────────────────────────────────────────────
// Users grouped by the device they last used (the backend reads it from request
// headers: the app sends X-Client-Platform, browsers are known by User-Agent).
const DEVICE_META: Record<string, { label: string; color: string }> = {
  android: { label: 'Android', color: '#00b894' },
  ios:     { label: 'iOS',     color: '#3b82f6' },
  web:     { label: 'Web',     color: '#6a4ce2' },
  other:   { label: 'Other',   color: '#f59e0b' },
  unknown: { label: 'Not seen yet', color: '#94a3b8' },
}

function Devices({ devices, total }: { devices: Record<string, number>; total: number }) {
  const rows = Object.entries(devices).sort((a, b) =>
    a[0] === 'unknown' ? 1 : b[0] === 'unknown' ? -1 : b[1] - a[1])
  const unknown = devices.unknown ?? 0
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {rows.map(([platform, count]) => {
        const meta = DEVICE_META[platform] ?? { label: platform, color: T.blue }
        const pct = total > 0 ? Math.round((count / total) * 100) : 0
        return (
          <div key={platform}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: platform === 'unknown' ? T.textDim : T.textPri, fontFamily: 'system-ui' }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: meta.color }} />
                {meta.label}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: T.textPri, fontVariantNumeric: 'tabular-nums', fontFamily: 'system-ui' }}>
                  {count.toLocaleString()}
                </span>
                <span style={{ fontSize: 11, color: T.textDim, fontFamily: 'system-ui', minWidth: 32 }}>{pct}%</span>
              </div>
            </div>
            <div style={{ height: 4, background: T.bg, borderRadius: 999, overflow: 'hidden' }}>
              <div style={{
                height: '100%', background: meta.color, borderRadius: 999,
                width: `${pct}%`, transition: 'width 0.5s cubic-bezier(.4,0,.2,1)',
              }} />
            </div>
          </div>
        )
      })}
      {total > 0 && (
        <p style={{ fontSize: 11, color: T.textDim, fontFamily: 'system-ui', margin: '4px 0 0', lineHeight: 1.5 }}>
          {total.toLocaleString()} users, by the device they last used.
          {unknown > 0 && ' "Not seen yet" = no login or app use since device tracking started.'}
        </p>
      )}
    </div>
  )
}

// ─── Skeleton block ───────────────────────────────────────────────────────────
function Skel({ h, r = 8 }: { h: number; r?: number }) {
  return <div style={{ height: h, background: '#f3f4f6', borderRadius: r, animation: 'pulse 1.4s ease-in-out infinite' }} />
}

// ─── Main page ────────────────────────────────────────────────────────────────
const RANGES = [{ label: '7d', days: 7 }, { label: '14d', days: 14 }, { label: '30d', days: 30 }]

export default function Analytics() {
  const [range, setRange] = useState(30)

  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: getAnalytics,
    refetchInterval: 60_000,
    retry: false,
  })

  const totals = data?.totals
  const growth = data?.growth
  const allDaily: DaySeries[] = data?.dailySeries ?? []
  const daily = allDaily.slice(-range)
  const topMesses = data?.topMesses ?? []
  const devices: Record<string, number> = data?.devices ?? {}
  const totalDevices = Object.values(devices).reduce((a, b) => a + b, 0)

  const spark30 = (key: 'users' | 'messes') => allDaily.slice(-30).map(d => d[key])

  const tiles = [
    {
      label: 'Total Users', value: totals?.totalUsers,
      sub: growth ? `+${growth.newUsersThis30} in 30 days` : undefined,
      icon: Users, iconColor: T.orange,
      pct: growth?.userGrowthPct, spark: spark30('users'), sparkColor: T.orange,
    },
    {
      label: 'Total Messes', value: totals?.totalMesses,
      sub: growth ? `+${growth.newMessesThis30} in 30 days` : undefined,
      icon: Building2, iconColor: T.blue,
      pct: growth?.messGrowthPct, spark: spark30('messes'), sparkColor: T.blue,
    },
    {
      label: 'Active Members', value: totals?.totalActiveMembers,
      sub: 'Across all messes', icon: UserCheck, iconColor: '#00894f',
    },
    {
      label: 'Meal Entries', value: totals?.totalMealEntries,
      sub: 'All time records', icon: UtensilsCrossed, iconColor: '#b45309',
    },
    {
      label: 'Deposits', value: totals?.totalDeposits,
      sub: 'Payment records', icon: Wallet, iconColor: '#6a4ce2',
    },
    {
      label: 'Premium Messes', value: totals?.premiumMesses,
      sub: totals?.totalMesses
        ? `${Math.round(((totals.premiumMesses ?? 0) / totals.totalMesses) * 100)}% of total`
        : undefined,
      icon: Crown, iconColor: '#a16207',
    },
  ]

  return (
    <div className="an-page">
      <style>{`
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.45}}
        .an-page{background:${T.bg};min-height:100%;padding:28px 32px;box-sizing:border-box}
        .an-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px}
        .an-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-bottom:20px}
        .an-chart-hdr{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid ${T.bg};gap:12px;flex-wrap:wrap}
        .an-chart-controls{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
        .an-legend{display:flex;gap:16px}
        .an-bottom{display:grid;grid-template-columns:1fr 1fr;gap:12px}

        @media(max-width:640px){
          .an-page{padding:16px}
          .an-header{margin-bottom:16px}
          .an-tiles{grid-template-columns:1fr 1fr;gap:10px}
          .an-chart-hdr{padding:14px 16px}
          .an-chart-controls{gap:10px}
          .an-legend{gap:10px}
          .an-bottom{grid-template-columns:1fr}
        }
        @media(max-width:380px){
          .an-tiles{grid-template-columns:1fr}
        }
      `}</style>

      {/* Header */}
      <div className="an-header">
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: T.textPri, fontFamily: 'system-ui', margin: 0 }}>Analytics</h1>
          <p style={{ fontSize: 13, color: T.textSec, fontFamily: 'system-ui', margin: '3px 0 0' }}>
            Platform insights · refreshes every 60 s
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: T.good }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: T.textSec, fontFamily: 'system-ui' }}>Live</span>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="an-tiles">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: '18px 20px' }}>
                <Skel h={34} r={9} /><div style={{ height: 10 }} />
                <Skel h={28} r={6} /><div style={{ height: 6 }} />
                <Skel h={12} r={4} />
              </div>
            ))
          : tiles.map(t => <StatTile key={t.label} {...t} />)
        }
      </div>

      {/* Chart card */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, marginBottom: 12 }}>
        <div className="an-chart-hdr">
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: T.textPri, fontFamily: 'system-ui', margin: 0 }}>Daily Growth</p>
            <p style={{ fontSize: 12, color: T.textSec, fontFamily: 'system-ui', margin: '2px 0 0' }}>New registrations per day</p>
          </div>
          <div className="an-chart-controls">
            {/* Legend — line keys per spec */}
            <div className="an-legend">
              {[{ label: 'Users', color: T.orange }, { label: 'Messes', color: T.blue }].map(({ label, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="16" height="2"><line x1="0" y1="1" x2="16" y2="1" stroke={color} strokeWidth="2" /></svg>
                  <span style={{ fontSize: 12, color: T.textSec, fontFamily: 'system-ui' }}>{label}</span>
                </div>
              ))}
            </div>
            {/* Time range pills */}
            <div style={{ display: 'flex', background: T.bg, border: `1px solid ${T.border}`, borderRadius: 8, padding: 2, gap: 1 }}>
              {RANGES.map(r => (
                <button key={r.days} onClick={() => setRange(r.days)} style={{
                  padding: '4px 11px', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontSize: 12, fontWeight: 600, fontFamily: 'system-ui',
                  background: range === r.days ? T.surface : 'transparent',
                  color: range === r.days ? T.textPri : T.textSec,
                  boxShadow: range === r.days ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  transition: 'all 0.15s ease',
                }}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div style={{ padding: '12px 12px 8px' }}>
          {isLoading ? <Skel h={220} r={8} /> : <AreaChart data={daily} />}
        </div>
      </div>

      {/* Bottom row */}
      <div className="an-bottom">
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: '18px 20px' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: T.textPri, fontFamily: 'system-ui', margin: '0 0 20px' }}>
            Top Messes by Members
          </p>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ marginBottom: 16 }}><Skel h={30} /></div>)
            : topMesses.length === 0
              ? <p style={{ color: T.textDim, fontSize: 13, textAlign: 'center', padding: '32px 0', fontFamily: 'system-ui' }}>No data</p>
              : <TopMesses items={topMesses} />
          }
        </div>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: '18px 20px' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: T.textPri, fontFamily: 'system-ui', margin: '0 0 20px' }}>
            Device Breakdown
          </p>
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <div key={i} style={{ marginBottom: 16 }}><Skel h={30} /></div>)
            : totalDevices === 0
              ? <p style={{ color: T.textDim, fontSize: 13, textAlign: 'center', padding: '32px 0', fontFamily: 'system-ui' }}>No users yet</p>
              : <Devices devices={devices} total={totalDevices} />
          }
        </div>
      </div>
    </div>
  )
}

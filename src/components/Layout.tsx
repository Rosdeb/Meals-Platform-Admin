import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { logout } from '../lib/auth'
import { getInboxUnread } from '../lib/api'
import {
  LayoutDashboard, Users, Building2, MessageSquare,
  Megaphone, LogOut, Menu, Bell, ChevronDown, PanelLeftClose, PanelLeftOpen, BarChart2, CreditCard, Mail, Crown, Wallet, SlidersHorizontal, ScrollText, LineChart, ShieldCheck,
} from 'lucide-react'

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
  { to: '/insights', icon: LineChart, label: 'Insights' },
  { to: '/users', icon: Users, label: 'Users' },
  { to: '/messes', icon: Building2, label: 'Messes' },
  { to: '/subscriptions', icon: CreditCard, label: 'Subscriptions' },
  { to: '/revenue', icon: Wallet, label: 'Revenue' },
  { to: '/premium-access', icon: Crown, label: 'Premium Access' },
  { to: '/messages', icon: Mail, label: 'Messages' },
  { to: '/tickets', icon: MessageSquare, label: 'Support Tickets' },
  { to: '/chat-moderation', icon: ShieldCheck, label: 'Chat Moderation' },
  { to: '/ads', icon: Megaphone, label: 'Ads Control' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/app-control', icon: SlidersHorizontal, label: 'App Control' },
  { to: '/audit-log', icon: ScrollText, label: 'Audit Log' },
]

export default function Layout() {
  const navigate = useNavigate()
  // Remember the sidebar state across reloads (this browser only).
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sidebar-collapsed') === '1' } catch { return false }
  })
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c
      try { localStorage.setItem('sidebar-collapsed', next ? '1' : '0') } catch { /* private mode */ }
      return next
    })
  }
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: unread } = useQuery({ queryKey: ['inbox-unread'], queryFn: getInboxUnread, refetchInterval: 15_000, retry: false })
  const unreadCount = unread?.unreadConversations ?? 0

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen bg-[#f5f6f8] overflow-hidden">
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:relative z-30 flex flex-col h-full bg-white border-r border-gray-100
        transition-[width] duration-200 ease-in-out shrink-0
        ${collapsed ? 'w-[66px]' : 'w-[260px]'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className={`flex items-center border-b border-gray-100 h-14 px-3 ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <img
            src="/app_logo 2.png"
            alt="Mess Kit"
            className="w-8 h-8 rounded-xl object-cover shrink-0"
          />
          {!collapsed && (
            <div className="overflow-hidden min-w-0">
              <p className="font-bold text-gray-900 text-sm leading-tight truncate">Mess Kit</p>
              <p className="text-[11px] text-gray-400 leading-tight">Platform Admin</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                } ${collapsed ? 'justify-center' : ''}`
              }
            >
              <Icon size={17} className="shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {to === '/messages' && unreadCount > 0 && (
                <span className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold ${collapsed ? 'hidden' : ''} bg-red-500 text-white`}>{unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle */}
        <div className="p-2 border-t border-gray-100 hidden lg:block">
          <button
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand' : 'Collapse'}
            className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl text-xs text-gray-400 hover:bg-gray-50 hover:text-gray-700 transition-colors ${collapsed ? 'justify-center' : ''}`}
          >
            {collapsed
              ? <PanelLeftOpen size={15} />
              : <><PanelLeftClose size={15} /><span>Collapse</span></>
            }
          </button>
        </div>

        {/* Logout */}
        <div className="p-2 border-t border-gray-100">
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors ${collapsed ? 'justify-center' : ''}`}
          >
            <LogOut size={17} className="shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Right side */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-4 lg:px-6 h-14 flex items-center justify-between shrink-0">
          <button className="lg:hidden p-2 rounded-lg hover:bg-gray-50" onClick={() => setMobileOpen(true)}>
            <Menu size={20} className="text-gray-600" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-xl hover:bg-gray-50 transition-colors relative">
              <Bell size={17} className="text-gray-500" />
            </button>
            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-gray-100">
              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
                <img src="/app_logo 2.png" alt="admin" className="w-full h-full object-cover" />
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block">Rosdeb</span>
              <ChevronDown size={13} className="text-gray-400" />
            </div>
          </div>
        </header>

        {/* Page content — full width, full height for split-panel pages */}
        <main className="flex-1 overflow-y-auto min-h-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

// ─── Shared components ────────────────────────────────────────────────────────

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      {children}
    </div>
  )
}

export function Badge({ label, variant }: { label: string; variant: 'green' | 'blue' | 'orange' | 'red' | 'gray' | 'purple' }) {
  const styles = {
    green: 'bg-green-50 text-green-700 border-green-100',
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    orange: 'bg-amber-50 text-amber-700 border-amber-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    gray: 'bg-gray-50 text-gray-600 border-gray-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-100',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${styles[variant]}`}>
      {label}
    </span>
  )
}

export function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? 'bg-brand' : 'bg-gray-200'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

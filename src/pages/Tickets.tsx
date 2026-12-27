import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  MessageSquare, Send, Clock, User, Shield, CheckCircle2,
  Loader2, ArrowLeft, RefreshCw, Globe, Smartphone, Search, Phone, Mail, AlertTriangle,
} from 'lucide-react'
import { getTickets, getTicketCounts, updateTicketStatus, replyTicket, type SupportTicket, type TicketCategory } from '../lib/api'
import { Badge } from '../components/Layout'

const statusVariant: Record<string, 'blue' | 'orange' | 'green' | 'gray'> = {
  OPEN: 'blue', IN_PROGRESS: 'orange', RESOLVED: 'green', CLOSED: 'gray',
}
const statusDot: Record<string, string> = {
  OPEN: 'bg-blue-500', IN_PROGRESS: 'bg-amber-400', RESOLVED: 'bg-green-500', CLOSED: 'bg-gray-300',
}
const filters = [
  { value: '', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
]

const sourceFilters = [
  { value: '', label: 'All sources' },
  { value: 'WEB', label: 'Website' },
  { value: 'APP', label: 'App' },
]
const categoryLabel: Record<TicketCategory, string> = {
  GENERAL: 'General', ACCOUNT: 'Account', BILLING: 'Billing', BUG: 'Bug', FEATURE: 'Feature idea', DATA: 'Data',
}

function SourceTag({ source }: { source: string }) {
  return source === 'WEB' ? (
    <span className="inline-flex items-center gap-1 rounded-md border border-purple-100 bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700"><Globe size={10} /> Website</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600"><Smartphone size={10} /> App</span>
  )
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

function fmt(date: string) {
  return new Date(date).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function Tickets() {
  const [filter, setFilter] = useState('')
  const [source, setSource] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<SupportTicket | null>(null)
  const [reply, setReply] = useState('')
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const bottomRef = useRef<HTMLDivElement>(null)
  const qc = useQueryClient()

  // debounce the search box
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(id)
  }, [searchInput])

  const { data: tickets = [], isLoading, error, refetch } = useQuery({
    queryKey: ['tickets', filter, source, search],
    queryFn: () => getTickets({ status: filter, source, search }),
    refetchInterval: 30_000,
    retry: false,
  })
  const { data: counts } = useQuery({ queryKey: ['tickets', 'counts'], queryFn: getTicketCounts, refetchInterval: 30_000, retry: false })
  const forbidden = (error as { response?: { status?: number } } | null)?.response?.status === 403

  // keep selected ticket fresh when data updates
  useEffect(() => {
    if (selected) {
      const fresh = tickets.find((t) => t.id === selected.id)
      if (fresh) setSelected(fresh)
    }
  }, [tickets])

  // scroll to bottom of chat on open/new reply
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [selected?.replies?.length, selected?.id])

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateTicketStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
  })

  const replyMutation = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) => replyTicket(id, message),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tickets'] }); setReply('') },
  })

  const sendReply = () => {
    if (!reply.trim() || !selected) return
    replyMutation.mutate({ id: selected.id, message: reply.trim() })
  }

  const openTicket = (t: SupportTicket) => { setSelected(t); setMobileView('chat') }

  const openCount = counts?.OPEN ?? tickets.filter((t) => t.status === 'OPEN').length

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Ticket list panel ── */}
      <div className={`flex flex-col border-r border-gray-100 bg-white shrink-0
        w-full md:w-80 lg:w-96
        ${mobileView === 'chat' ? 'hidden md:flex' : 'flex'}`}
      >
        {/* List header */}
        <div className="px-4 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-gray-900">Support Tickets</h1>
              {openCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-bold rounded-full">
                  {openCount}
                </span>
              )}
            </div>
            <button onClick={() => refetch()} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 hover:text-gray-600 transition-colors">
              <RefreshCw size={14} />
            </button>
          </div>
          {/* Search */}
          <div className="relative mb-2.5">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search reference, subject, name, email…"
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-8 pr-3 text-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
          {/* Filter pills */}
          <div className="flex gap-1.5 flex-wrap">
            {filters.map((f) => {
              const n = f.value ? counts?.[f.value as keyof typeof counts] : undefined
              return (
                <button key={f.value} onClick={() => setFilter(f.value)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    filter === f.value ? 'bg-brand text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {f.label}{n ? <span className="ml-1 opacity-70">{n}</span> : null}
                </button>
              )
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            {sourceFilters.map((f) => (
              <button key={f.value} onClick={() => setSource(f.value)}
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border transition-all ${
                  source === f.value ? 'border-brand bg-brand/5 text-brand' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* List body */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="animate-pulse flex gap-3">
                  <div className="w-2 h-2 mt-2 rounded-full bg-gray-100 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-gray-100 rounded w-3/4" />
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full py-16 text-center px-6">
              <AlertTriangle size={32} className="text-amber-400 mb-3" />
              <p className="text-gray-700 text-sm font-semibold">{forbidden ? 'Not allowed to view tickets' : 'Could not load tickets'}</p>
              <p className="text-gray-400 text-xs mt-1">
                {forbidden
                  ? 'Add this admin email to PLATFORM_ADMIN_EMAILS on the backend, then sign in again.'
                  : (error as Error).message}
              </p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-16 text-center px-4">
              <MessageSquare size={36} className="text-gray-200 mb-3" />
              <p className="text-gray-500 text-sm font-medium">No tickets found</p>
              <p className="text-gray-400 text-xs mt-1">{search ? `Nothing matches “${search}”` : filter ? `No ${filter.toLowerCase().replace('_', ' ')} tickets` : 'All clear!'}</p>
            </div>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => openTicket(t)}
                className={`w-full text-left px-4 py-3.5 border-b border-gray-50 hover:bg-gray-50 transition-colors flex gap-3 ${
                  selected?.id === t.id ? 'bg-brand/5 border-l-2 border-l-brand' : ''
                }`}
              >
                <div className="mt-1.5 shrink-0">
                  <span className={`inline-block w-2 h-2 rounded-full ${statusDot[t.status] ?? 'bg-gray-300'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-gray-900 truncate leading-tight">{t.subject}</p>
                    <span className="text-[10px] text-gray-400 shrink-0 mt-0.5">{timeAgo(t.createdAt)}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{t.userName} · <span className="text-gray-400">{t.message}</span></p>
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <Badge label={t.status.replace('_', ' ')} variant={statusVariant[t.status] || 'gray'} />
                    <SourceTag source={t.source} />
                    <span className="text-[10px] font-semibold text-gray-500">{categoryLabel[t.category] ?? t.category}</span>
                    {(t.replies?.length ?? 0) > 0 && (
                      <span className="text-[10px] text-gray-400">{t.replies.length} repl{t.replies.length === 1 ? 'y' : 'ies'}</span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Chat panel ── */}
      <div className={`flex-1 flex flex-col min-w-0 bg-[#f5f6f8]
        ${mobileView === 'list' ? 'hidden md:flex' : 'flex'}`}
      >
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-center justify-center mb-4">
              <MessageSquare size={28} className="text-gray-300" />
            </div>
            <p className="font-semibold text-gray-500">Select a ticket to view the conversation</p>
            <p className="text-xs text-gray-400 mt-1">Pick one from the list on the left</p>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 shrink-0">
              {/* Mobile back */}
              <button className="md:hidden p-1.5 -ml-1 rounded-lg hover:bg-gray-50 text-gray-500" onClick={() => setMobileView('list')}>
                <ArrowLeft size={18} />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-gray-900 text-sm truncate">{selected.subject}</p>
                  <Badge label={selected.status.replace('_', ' ')} variant={statusVariant[selected.status] || 'gray'} />
                </div>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-x-3 gap-y-1 flex-wrap">
                  <span className="inline-flex items-center gap-1"><User size={11} />{selected.userName || 'User'}{!selected.userId && <span className="text-gray-400">(no account)</span>}</span>
                  <a href={`mailto:${selected.userEmail}`} className="inline-flex items-center gap-1 hover:text-brand"><Mail size={11} />{selected.userEmail}</a>
                  {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-brand"><Phone size={11} />{selected.phone}</a>}
                </p>
                <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-2 flex-wrap">
                  {selected.reference && <span className="font-mono font-semibold text-gray-600">{selected.reference}</span>}
                  <SourceTag source={selected.source} />
                  <span>{categoryLabel[selected.category] ?? selected.category}</span>
                  <span>· {fmt(selected.createdAt)}</span>
                </p>
              </div>
              {/* Status actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                {selected.status === 'OPEN' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'IN_PROGRESS' })}
                    disabled={statusMutation.isPending}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg hover:bg-amber-100 font-semibold transition-colors disabled:opacity-50"
                  >
                    <Clock size={11} /> In Progress
                  </button>
                )}
                {(selected.status === 'OPEN' || selected.status === 'IN_PROGRESS') && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'RESOLVED' })}
                    disabled={statusMutation.isPending}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-green-50 text-green-700 border border-green-100 rounded-lg hover:bg-green-100 font-semibold transition-colors disabled:opacity-50"
                  >
                    <CheckCircle2 size={11} /> Resolve
                  </button>
                )}
                {selected.status !== 'CLOSED' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'CLOSED' })}
                    disabled={statusMutation.isPending}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-gray-50 text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 font-semibold transition-colors disabled:opacity-50"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3">
              {/* Original message — user bubble */}
              <div className="flex gap-2.5 max-w-[80%]">
                <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center shrink-0 mt-0.5">
                  <User size={13} className="text-gray-500" />
                </div>
                <div>
                  <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-800 leading-relaxed">{selected.message}</p>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1 ml-1">{selected.userName || 'User'} · {fmt(selected.createdAt)}</p>
                </div>
              </div>

              {/* Reply thread */}
              {(selected.replies || []).map((r) => (
                r.isAdmin ? (
                  /* Admin bubble — right */
                  <div key={r.id} className="flex gap-2.5 justify-end">
                    <div className="max-w-[80%]">
                      <div className="bg-brand text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
                        <p className="text-sm leading-relaxed">{r.message}</p>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 text-right mr-1">Admin · {fmt(r.createdAt)}</p>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-brand/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Shield size={13} className="text-brand" />
                    </div>
                  </div>
                ) : (
                  /* User reply — left */
                  <div key={r.id} className="flex gap-2.5 max-w-[80%]">
                    <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center shrink-0 mt-0.5">
                      <User size={13} className="text-gray-500" />
                    </div>
                    <div>
                      <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100">
                        <p className="text-sm text-gray-800 leading-relaxed">{r.message}</p>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 ml-1">{selected.userName || 'User'} · {fmt(r.createdAt)}</p>
                    </div>
                  </div>
                )
              ))}

              {/* Mobile status actions */}
              {selected.status !== 'CLOSED' && (
                <div className="sm:hidden flex gap-2 pt-1 flex-wrap">
                  {selected.status === 'OPEN' && (
                    <button onClick={() => statusMutation.mutate({ id: selected.id, status: 'IN_PROGRESS' })}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg font-semibold">
                      <Clock size={11} /> In Progress
                    </button>
                  )}
                  {(selected.status === 'OPEN' || selected.status === 'IN_PROGRESS') && (
                    <button onClick={() => statusMutation.mutate({ id: selected.id, status: 'RESOLVED' })}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-green-50 text-green-700 border border-green-100 rounded-lg font-semibold">
                      <CheckCircle2 size={11} /> Resolve
                    </button>
                  )}
                  <button onClick={() => statusMutation.mutate({ id: selected.id, status: 'CLOSED' })}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-gray-50 text-gray-500 border border-gray-200 rounded-lg font-semibold">
                    Close
                  </button>
                </div>
              )}

              {selected.status === 'CLOSED' && (
                <div className="flex justify-center py-2">
                  <span className="text-xs text-gray-400 bg-white border border-gray-100 rounded-full px-4 py-1.5 shadow-sm">
                    Ticket closed
                  </span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Reply input */}
            {selected.status !== 'CLOSED' ? (
              <div className="bg-white border-t border-gray-100 px-4 py-3 shrink-0">
                {selected.source === 'WEB' && (
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] text-purple-700">
                    <Mail size={11} /> Sent from the website — your reply is emailed to {selected.userEmail}
                  </p>
                )}
                <div className="flex gap-2 items-end">
                  <div className="w-7 h-7 rounded-full bg-brand/10 flex items-center justify-center shrink-0 mb-0.5">
                    <Shield size={13} className="text-brand" />
                  </div>
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply() } }}
                    placeholder="Write a reply… (Enter to send, Shift+Enter for new line)"
                    rows={1}
                    style={{ resize: 'none' }}
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand bg-white min-h-[42px] max-h-32 overflow-y-auto"
                    onInput={(e) => {
                      const el = e.currentTarget
                      el.style.height = 'auto'
                      el.style.height = Math.min(el.scrollHeight, 128) + 'px'
                    }}
                  />
                  <button
                    onClick={sendReply}
                    disabled={replyMutation.isPending || !reply.trim()}
                    className="bg-brand text-white p-2.5 rounded-xl hover:bg-brand-dark disabled:opacity-40 transition-colors shrink-0"
                  >
                    {replyMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border-t border-gray-100 px-4 py-3 text-center text-xs text-gray-400 shrink-0">
                This ticket is closed. Reopen by changing the status above.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

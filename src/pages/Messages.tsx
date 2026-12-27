import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCheck, CornerUpLeft, Loader2, MessageSquare, Plus, RefreshCw, Search, Send, Trash2, X } from 'lucide-react'
import {
  deleteAdminMessage, getInbox, getThread, getUsers, markThreadRead, sendAdminMessage,
  type AdminMsg, type InboxUser,
} from '../lib/api'

function timeAgo(date: string) {
  const m = Math.floor((Date.now() - new Date(date).getTime()) / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}
const clock = (d: string) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const dayLabel = (d: string) => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark">
      {initials(name)}
    </div>
  )
}

export default function Messages() {
  const qc = useQueryClient()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<InboxUser | null>(null)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<AdminMsg | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const [picking, setPicking] = useState(false)
  const [pickInput, setPickInput] = useState('')
  const [pickSearch, setPickSearch] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(id)
  }, [searchInput])
  useEffect(() => {
    const id = setTimeout(() => setPickSearch(pickInput.trim()), 300)
    return () => clearTimeout(id)
  }, [pickInput])

  const inbox = useQuery({
    queryKey: ['inbox', unreadOnly, search],
    queryFn: () => getInbox({ unread: unreadOnly, search }),
    refetchInterval: 10_000,
    retry: false,
  })
  const forbidden = (inbox.error as { response?: { status?: number } } | null)?.response?.status === 403

  const thread = useQuery({
    queryKey: ['thread', selected?.id],
    queryFn: () => getThread(selected!.id),
    enabled: !!selected,
    refetchInterval: 5_000,
  })

  const people = useQuery({
    queryKey: ['inbox-users', pickSearch],
    queryFn: () => getUsers(1, pickSearch),
    enabled: picking,
  })

  const messages = thread.data?.messages ?? []
  const unreadInThread = thread.data?.unread ?? 0

  // opening a thread (or a new message arriving while it's open) marks it read
  const readMutation = useMutation({
    mutationFn: (userId: string) => markThreadRead(userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox'] })
      qc.invalidateQueries({ queryKey: ['inbox-unread'] })
    },
  })
  useEffect(() => {
    if (selected && unreadInThread > 0) readMutation.mutate(selected.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, unreadInThread])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, selected?.id])

  const sendMutation = useMutation({
    mutationFn: (v: { userId: string; text: string; replyToId?: string }) => sendAdminMessage(v.userId, v.text, v.replyToId),
    onSuccess: () => {
      setText('')
      setReplyTo(null)
      qc.invalidateQueries({ queryKey: ['thread'] })
      qc.invalidateQueries({ queryKey: ['inbox'] })
    },
  })
  const deleteMutation = useMutation({
    mutationFn: deleteAdminMessage,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['thread'] })
      qc.invalidateQueries({ queryKey: ['inbox'] })
    },
  })

  const send = () => {
    const t = text.trim()
    if (!t || !selected || sendMutation.isPending) return
    sendMutation.mutate({ userId: selected.id, text: t, replyToId: replyTo?.id })
  }

  const open = (u: InboxUser) => {
    setSelected(u)
    setReplyTo(null)
    setText('')
    setMobileView('chat')
    setPicking(false)
  }

  const conversations = inbox.data?.conversations ?? []
  const lastAdminMsgId = [...messages].reverse().find((m) => m.sender === 'ADMIN')?.id
  const seen = !!thread.data?.userReadAt && !!lastAdminMsgId &&
    new Date(thread.data.userReadAt) >= new Date(messages.find((m) => m.id === lastAdminMsgId)!.createdAt)

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Inbox ── */}
      <div className={`flex w-full shrink-0 flex-col border-r border-gray-100 bg-white md:w-80 lg:w-96 ${mobileView === 'chat' ? 'hidden md:flex' : 'flex'}`}>
        <div className="shrink-0 border-b border-gray-100 px-4 py-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-gray-900">Messages</h1>
              {(inbox.data?.unreadConversations ?? 0) > 0 && (
                <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                  {inbox.data!.unreadConversations}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => inbox.refetch()} title="Refresh" className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600">
                <RefreshCw size={14} />
              </button>
              <button onClick={() => setPicking((v) => !v)} className="flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark">
                <Plus size={13} /> New
              </button>
            </div>
          </div>

          {picking ? (
            <div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  autoFocus
                  value={pickInput}
                  onChange={(e) => setPickInput(e.target.value)}
                  placeholder="Find a user to message…"
                  className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="relative mb-2.5">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name or email…"
                  className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div className="flex gap-1.5">
                {[{ v: false, l: 'All' }, { v: true, l: 'Unread' }].map((f) => (
                  <button
                    key={f.l}
                    onClick={() => setUnreadOnly(f.v)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      unreadOnly === f.v ? 'border-brand bg-brand text-white' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {picking ? (
            people.isLoading ? (
              <div className="flex justify-center py-10"><Loader2 size={18} className="animate-spin text-gray-300" /></div>
            ) : (people.data?.users ?? []).length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-400">No users found</p>
            ) : (
              (people.data.users as InboxUser[]).map((u) => (
                <button key={u.id} onClick={() => open(u)} className="flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left hover:bg-gray-50">
                  <Avatar name={u.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">{u.name}</p>
                    <p className="truncate text-xs text-gray-400">{u.email}</p>
                  </div>
                </button>
              ))
            )
          ) : forbidden ? (
            <p className="px-6 py-10 text-center text-sm text-red-500">This account is not a platform admin (PLATFORM_ADMIN_EMAILS on the backend).</p>
          ) : inbox.isLoading ? (
            <div className="flex justify-center py-10"><Loader2 size={18} className="animate-spin text-gray-300" /></div>
          ) : conversations.length === 0 ? (
            <div className="px-6 py-14 text-center text-gray-400">
              <MessageSquare size={28} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">{unreadOnly ? 'No unread messages' : 'No conversations yet'}</p>
              <p className="mt-1 text-xs">Use “New” to message a user.</p>
            </div>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => open(c.user)}
                className={`flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${selected?.id === c.user.id ? 'bg-brand-light/60' : ''}`}
              >
                <Avatar name={c.user.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-sm ${c.unread ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>{c.user.name}</p>
                    <span className="shrink-0 text-[11px] text-gray-400">{timeAgo(c.lastMessageAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-xs ${c.unread ? 'font-medium text-gray-700' : 'text-gray-400'}`}>
                      {c.lastSender === 'ADMIN' ? 'You: ' : ''}{c.lastMessageText}
                    </p>
                    {c.unread > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">{c.unread}</span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Thread ── */}
      <div className={`min-w-0 flex-1 flex-col bg-[#f5f6f8] ${mobileView === 'list' ? 'hidden md:flex' : 'flex'}`}>
        {!selected ? (
          <div className="flex flex-1 flex-col items-center justify-center text-gray-400">
            <MessageSquare size={36} className="mb-2 opacity-40" />
            <p className="text-sm">Select a conversation or start a new one</p>
          </div>
        ) : (
          <>
            <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 bg-white px-4 py-3">
              <button onClick={() => setMobileView('list')} className="rounded-lg p-1.5 hover:bg-gray-50 md:hidden"><ArrowLeft size={18} className="text-gray-600" /></button>
              <Avatar name={selected.name} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-900">{selected.name}</p>
                <p className="truncate text-xs text-gray-400">{selected.email}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {thread.isLoading ? (
                <div className="flex justify-center py-10"><Loader2 size={18} className="animate-spin text-gray-300" /></div>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-400">No messages yet. Say hello 👋</p>
              ) : (
                <div className="mx-auto max-w-2xl space-y-1.5">
                  {messages.map((m, i) => {
                    const mine = m.sender === 'ADMIN'
                    const newDay = i === 0 || dayLabel(messages[i - 1].createdAt) !== dayLabel(m.createdAt)
                    return (
                      <div key={m.id}>
                        {newDay && <p className="my-3 text-center text-[11px] font-medium text-gray-400">{dayLabel(m.createdAt)}</p>}
                        <div className={`group flex items-end gap-1.5 ${mine ? 'justify-end' : 'justify-start'}`}>
                          {mine && (
                            <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                              <button title="Reply" onClick={() => setReplyTo(m)} className="rounded p-1 text-gray-400 hover:text-gray-700"><CornerUpLeft size={13} /></button>
                              <button
                                title="Delete"
                                onClick={() => { if (window.confirm('Delete this message?')) deleteMutation.mutate(m.id) }}
                                className="rounded p-1 text-gray-400 hover:text-red-500"
                              ><Trash2 size={13} /></button>
                            </div>
                          )}
                          <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${mine ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md border border-gray-100 bg-white text-gray-800'}`}>
                            {m.replyTo && (
                              <div className={`mb-1.5 rounded-lg border-l-2 px-2 py-1 text-xs ${mine ? 'border-white/60 bg-white/15' : 'border-brand bg-gray-50'}`}>
                                <p className="font-semibold">{m.replyTo.senderName}</p>
                                <p className="truncate opacity-80">{m.replyTo.text}</p>
                              </div>
                            )}
                            <p className="whitespace-pre-wrap break-words">{m.text}</p>
                            <p className={`mt-0.5 flex items-center justify-end gap-1 text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`}>
                              {clock(m.createdAt)}
                              {mine && m.id === lastAdminMsgId && seen && <CheckCheck size={12} aria-label="Seen" />}
                            </p>
                          </div>
                          {!mine && (
                            <button title="Reply" onClick={() => setReplyTo(m)} className="rounded p-1 text-gray-400 opacity-0 transition-opacity hover:text-gray-700 group-hover:opacity-100"><CornerUpLeft size={13} /></button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3">
              {replyTo && (
                <div className="mx-auto mb-2 flex max-w-2xl items-center justify-between gap-2 rounded-lg border-l-2 border-brand bg-gray-50 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-700">Replying to {replyTo.sender === 'ADMIN' ? 'yourself' : replyTo.senderName}</p>
                    <p className="truncate text-gray-500">{replyTo.text}</p>
                  </div>
                  <button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-gray-700"><X size={14} /></button>
                </div>
              )}
              {sendMutation.isError && <p className="mx-auto mb-2 max-w-2xl text-xs text-red-500">Could not send. Please try again.</p>}
              <div className="mx-auto flex max-w-2xl items-end gap-2">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                  rows={1}
                  maxLength={2000}
                  placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
                  className="max-h-32 min-h-[40px] flex-1 resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
                <button
                  onClick={send}
                  disabled={!text.trim() || sendMutation.isPending}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-dark disabled:opacity-40"
                  title="Send"
                >
                  {sendMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

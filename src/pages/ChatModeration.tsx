import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { deleteChatMessage, getChatMessages } from '../lib/admin-extras'
import { Card, PageHeader } from '../components/Layout'

export default function ChatModeration() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, isFetching } = useQuery({
    queryKey: ['chat-mod', search, page],
    queryFn: () => getChatMessages({ search, page }),
    placeholderData: (p) => p,
  })
  const del = useMutation({
    mutationFn: (id: string) => deleteChatMessage(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chat-mod'] }),
    onError: () => window.alert('Could not remove the message'),
  })

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader title="Chat Moderation" subtitle="Search group chats and remove abusive messages" />
      <Card className="p-4 mb-4">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search message text or sender name…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {data?.messages.length ? (
          <div className="divide-y divide-gray-50">
            {data.messages.map((m) => (
              <div key={m.id} className="px-4 sm:px-5 py-3.5 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400">
                    <b className="text-gray-700">{m.sender}</b> · {m.mess} · {new Date(m.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-800 mt-1 break-words whitespace-pre-wrap">{m.text}</p>
                </div>
                <button
                  disabled={del.isPending}
                  onClick={() => { if (window.confirm(`Remove this message from ${m.sender}? This cannot be undone.`)) del.mutate(m.id) }}
                  className="p-2 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                  title="Remove message"
                ><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-14 text-center text-sm text-gray-400">{isFetching ? 'Loading…' : 'No messages found.'}</p>
        )}
      </Card>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4 text-sm text-gray-500">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30"><ChevronLeft size={14} /></button>
          Page {data.page} of {data.pages} · {data.total} messages
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30"><ChevronRight size={14} /></button>
        </div>
      )}
    </div>
  )
}

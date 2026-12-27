import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { getAuditLog } from '../lib/admin-extras'
import { Badge, Card, PageHeader } from '../components/Layout'

const variant = (a: string): 'green' | 'blue' | 'orange' | 'red' | 'gray' | 'purple' =>
  /DELETED|SUSPENDED|REJECTED/.test(a) ? 'red' : /APPROVED|UNSUSPENDED/.test(a) ? 'green' : /BROADCAST|REMINDER/.test(a) ? 'blue' : /APP_CONTROL|ADS/.test(a) ? 'purple' : 'orange'

export default function AuditLog() {
  const [action, setAction] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, isFetching } = useQuery({
    queryKey: ['audit', action, search, page],
    queryFn: () => getAuditLog({ action, search, page }),
    placeholderData: (p) => p,
  })

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <PageHeader title="Audit Log" subtitle="Everything platform admins did — who, what and when" />
      <Card className="p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search summary or admin email…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
        <select
          value={action}
          onChange={(e) => { setAction(e.target.value); setPage(1) }}
          className="px-3 py-2.5 border border-gray-200 rounded-xl text-base sm:text-sm bg-white"
        >
          <option value="ALL">All actions</option>
          {(data?.actions ?? []).map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ').toLowerCase()}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        {data?.entries.length ? (
          <div className="divide-y divide-gray-50">
            {data.entries.map((e) => (
              <div key={e.id} className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4">
                <div className="sm:w-44 shrink-0"><Badge label={e.action.replace(/_/g, ' ')} variant={variant(e.action)} /></div>
                <p className="flex-1 min-w-0 text-sm text-gray-800 break-words">{e.summary}</p>
                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-gray-500">{e.actorEmail}</p>
                  <p className="text-[11px] text-gray-400">{new Date(e.createdAt).toLocaleString()}{e.ipAddress ? ` · ${e.ipAddress}` : ''}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-14 text-center text-sm text-gray-400">{isFetching ? 'Loading…' : 'No admin actions recorded yet.'}</p>
        )}
      </Card>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4 text-sm text-gray-500">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30"><ChevronLeft size={14} /></button>
          Page {data.page} of {data.pages} · {data.total} entries
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30"><ChevronRight size={14} /></button>
        </div>
      )}
    </div>
  )
}

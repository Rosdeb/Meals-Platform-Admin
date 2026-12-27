import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users as UsersIcon, Search, MailCheck, Loader2, ShieldCheck, ShieldOff, Trash2, AlertTriangle } from 'lucide-react'
import { getUsers, resendVerification, deleteUser } from '../lib/api'
import { Card, PageHeader, Badge } from '../components/Layout'
import UserDetailDrawer from '../components/UserDetailDrawer'

export default function Users() {
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('')
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string; email: string } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const qc = useQueryClient()

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3500)
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ['users', search, provider],
    queryFn: () => getUsers(1, search, provider),
    retry: false,
  })

  const verifyMutation = useMutation({
    mutationFn: (email: string) => resendVerification(email),
    onSuccess: (_, email) => showToast(`Verification email sent to ${email}`),
    onError: () => showToast('Failed to send verification email', false),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      setConfirmDelete(null)
      showToast('User deleted successfully')
    },
    onError: () => {
      setConfirmDelete(null)
      showToast('Failed to delete user', false)
    },
  })

  const users: any[] = data?.users || data || []

  return (
    <div className="p-6 lg:p-8 w-full">
      {selectedId && <UserDetailDrawer userId={selectedId} onClose={() => setSelectedId(null)} />}

      {/* Toast */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl text-sm font-medium shadow-lg flex items-center gap-2 transition-all ${
          toast.ok ? 'bg-green-600 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.ok ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
          {toast.msg}
        </div>
      )}

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl p-6 max-w-sm w-full">
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
              <AlertTriangle size={22} className="text-red-500" />
            </div>
            <p className="font-bold text-gray-900 text-base mb-1">Delete User?</p>
            <p className="text-sm text-gray-500 mb-1">
              <span className="font-semibold text-gray-700">{confirmDelete.name}</span>
            </p>
            <p className="text-xs text-gray-400 mb-5">{confirmDelete.email}</p>
            <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5 mb-6 leading-relaxed">
              This will permanently delete the user and all their data including mess memberships, notifications, and support tickets. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(confirmDelete.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl py-2.5 text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="Users"
        subtitle={data?.total != null ? `${data.total} registered users` : 'All registered users'}
      />

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand bg-white"
          />
        </div>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand"
        >
          <option value="">All sign-in methods</option>
          <option value="google">Google sign-in</option>
          <option value="email">Email only</option>
        </select>
      </div>

      {error ? (
        <Card className="p-16 text-center">
          <UsersIcon size={40} className="mx-auto text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm font-medium">Could not load users</p>
          <p className="text-gray-400 text-xs mt-1">Make sure the backend is running</p>
        </Card>
      ) : isLoading ? (
        <Card>
          <div className="divide-y divide-gray-50">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4 animate-pulse">
                <div className="w-9 h-9 bg-gray-100 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-36" />
                  <div className="h-2.5 bg-gray-100 rounded w-52" />
                </div>
                <div className="h-5 w-16 bg-gray-100 rounded-md" />
                <div className="h-5 w-24 bg-gray-100 rounded-md" />
                <div className="h-7 w-7 bg-gray-100 rounded-lg" />
              </div>
            ))}
          </div>
        </Card>
      ) : users.length === 0 ? (
        <Card className="p-16 text-center">
          <UsersIcon size={40} className="mx-auto text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm">No users found</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">User</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Phone</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Device</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Sign-in</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Email Status</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Joined</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((u: any) => {
                  const initials = (u.name || 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
                  const isSending = verifyMutation.isPending && verifyMutation.variables === u.email
                  const isProtected = u.email === 'rosdevkoch@gmail.com'
                  return (
                    <tr key={u.id} onClick={() => setSelectedId(u.id)}
                      className={`cursor-pointer hover:bg-gray-50/50 transition-colors group ${isProtected ? 'bg-brand/[0.02]' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${isProtected ? 'bg-brand text-white' : 'bg-brand/10 text-brand'}`}>
                            {initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">{u.name || '—'}</p>
                              {isProtected && <span className="text-[10px] font-bold bg-brand/10 text-brand px-1.5 py-0.5 rounded-md">ADMIN</span>}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-500">{u.phone || '—'}</td>
                      <td className="px-6 py-4 text-gray-500 text-xs">{u.lastPlatform || 'unknown'}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {u.googleLinkedAt && <Badge label="Google" variant="blue" />}
                          {(!u.googleLinkedAt || u.signupMethod !== 'google') && <Badge label="Email" variant="gray" />}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {u.emailVerified
                          ? <Badge label="Verified" variant="green" />
                          : <Badge label="Unverified" variant="orange" />
                        }
                      </td>
                      <td className="px-6 py-4 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        {isProtected ? (
                          <span className="text-xs text-gray-300 italic">Protected</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            {!u.emailVerified && (
                              <button
                                onClick={() => verifyMutation.mutate(u.email)}
                                disabled={isSending}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors"
                              >
                                {isSending ? <Loader2 size={12} className="animate-spin" /> : <MailCheck size={12} />}
                                Resend
                              </button>
                            )}
                            <button
                              onClick={() => setConfirmDelete({ id: u.id, name: u.name || 'Unknown', email: u.email })}
                              className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete user"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {data?.total > users.length && (
            <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400">
              Showing {users.length} of {data.total} users
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

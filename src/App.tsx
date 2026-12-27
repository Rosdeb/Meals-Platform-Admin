import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { isAuthenticated } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import Messes from './pages/Messes'
import Tickets from './pages/Tickets'
import AdsControl from './pages/AdsControl'
import Notifications from './pages/Notifications'
import Analytics from './pages/Analytics'
import Subscriptions from './pages/Subscriptions'
import Messages from './pages/Messages'
import PremiumAccess from './pages/PremiumAccess'
import AppControl from './pages/AppControl'
import AuditLog from './pages/AuditLog'
import Revenue from './pages/Revenue'
import Insights from './pages/Insights'
import ChatModeration from './pages/ChatModeration'

const qc = new QueryClient()

function PrivateRoute({ children }: { children: React.ReactNode }) {
  return isAuthenticated() ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="users" element={<Users />} />
            <Route path="messes" element={<Messes />} />
            <Route path="tickets" element={<Tickets />} />
            <Route path="messages" element={<Messages />} />
            <Route path="ads" element={<AdsControl />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="subscriptions" element={<Subscriptions />} />
            <Route path="premium-access" element={<PremiumAccess />} />
            <Route path="revenue" element={<Revenue />} />
            <Route path="insights" element={<Insights />} />
            <Route path="chat-moderation" element={<ChatModeration />} />
            <Route path="app-control" element={<AppControl />} />
            <Route path="audit-log" element={<AuditLog />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

const ADMIN_EMAIL = 'rosdevkoch@gmail.com'
const ADMIN_PASS = 'Rosdeb@321'

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

/** Checks local credentials, then fetches a real JWT from the backend. */
export async function platformLogin(email: string, password: string): Promise<boolean> {
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASS) return false
  try {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) return false
    const data = await res.json()
    const token = data.accessToken ?? data.access_token
    if (!token) return false
    localStorage.setItem('platform_auth', 'true')
    localStorage.setItem('platform_token', token)
    if (data.refreshToken) localStorage.setItem('platform_refresh_token', data.refreshToken)
    return true
  } catch {
    return false
  }
}

export function isAuthenticated(): boolean {
  return localStorage.getItem('platform_auth') === 'true'
}

export function logout(): void {
  localStorage.removeItem('platform_auth')
  localStorage.removeItem('platform_token')
  localStorage.removeItem('platform_refresh_token')
}

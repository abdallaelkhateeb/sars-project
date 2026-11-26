import { useAuthStore } from '../store/authSlice'

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

async function refreshAccess() {
  const refresh = useAuthStore.getState().refreshToken
  if (!refresh) return false
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    if (!res.ok) return false
    const data = await res.json()
    useAuthStore.getState().setAccessToken(data.access)
    try {
      const saved = JSON.parse(sessionStorage.getItem('sars_session')) || {}
      sessionStorage.setItem('sars_session', JSON.stringify({ ...saved, accessToken: data.access }))
    } catch {}
    return true
  } catch {
    return false
  }
}

async function request(path, options = {}, retried = false) {
  const token = useAuthStore.getState().accessToken
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }
  if (res.status === 401 && !retried && !path.startsWith('/auth/')) {
    if (await refreshAccess()) return request(path, options, true)
    useAuthStore.getState().logout()
    window.location.assign('/login')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || err?.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

// Converts the API's field names to the names the screens use.
export function mapAtm(a) {
  return {
    id: a.atmId,
    name: a.branchName,
    status: a.status,
    cashStatus: a.cashStatus,
    services: a.services || [],
    latitude: a.latitude,
    longitude: a.longitude,
    lastHeartbeat: a.lastHeartbeatAt,
    recentHeartbeats: a.recentHeartbeats,
  }
}

// Backend shape -> screen shape. SENT is shown as "Delivered".
export function mapNotification(n) {
  return {
    id: n.notificationId ?? n.id,
    atmName: n.branchName ?? n.atmName,
    requestedService: n.requestedService,
    reason: n.reason,
    status: n.status === 'SENT' ? 'DELIVERED' : n.status,
    createdAt: n.createdAt,
  }
}

export async function login(username, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  return { access: data.access, refresh: data.refresh, user: data.user || { username, role: 'ADMIN' } }
}

export async function getAtms() {
  const res = await request('/atms?limit=100')
  const list = res.data ?? res.results ?? res
  return list.map(mapAtm)
}

export async function getAtm(id) {
  return mapAtm(await request(`/atms/${id}`))
}

export async function getNetworkStats() {
  return request('/atms/network-stats')
}

export async function getNotifications() {
  const res = await request('/notifications?limit=50')
  return (res.data ?? res.results ?? res).map(mapNotification)
}

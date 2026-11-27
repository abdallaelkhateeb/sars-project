import { useAuthStore } from '../store/authSlice'
import { useAtmsStore } from '../store/atmsSlice'
import { getAtms, getNetworkStats } from './api'
import { mapAtm } from './api'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/dashboard'

let socket = null
let pollTimer = null
let retryTimer = null
let stopped = true

export async function refresh() {
  const s = useAtmsStore.getState()
  s.setAtms(await getAtms())
  s.setStats(await getNetworkStats())
}

// Safety net: if the socket drops, refresh every 10 seconds until it is back.
function startPolling() {
  if (pollTimer) return
  pollTimer = setInterval(() => refresh().catch(console.error), 10000)
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer)
  pollTimer = null
}

export function connectSocket() {
  stopped = false
  const token = useAuthStore.getState().accessToken
  const store = useAtmsStore.getState()
  try {
    socket = new WebSocket(`${WS_URL}?token=${token}`)
  } catch {
    startPolling()
    return
  }
  socket.onopen = () => {
    stopPolling()
    useAtmsStore.getState().setLive(true)
    refresh().catch(console.error)
  }
  socket.onmessage = (e) => {
    let msg
    try { msg = JSON.parse(e.data) } catch { return }
    const st = useAtmsStore.getState()
    if (msg.type === 'atm.status.updated' || msg.type === 'atm.alert') {
      st.updateAtm(mapAtm(msg.data))
      if (msg.type === 'atm.alert') st.pushAlert({ id: `${msg.data.atmId}-${Date.now()}`, atm: msg.data.branchName, status: msg.data.status, cashStatus: msg.data.cashStatus, at: new Date().toISOString() })
      getNetworkStats().then(st.setStats).catch(() => {})
    }
  }
  const lost = () => {
    useAtmsStore.getState().setLive(false)
    startPolling()
    if (!stopped && !retryTimer) {
      retryTimer = setTimeout(() => { retryTimer = null; if (!stopped) connectSocket() }, 3000)
    }
  }
  socket.onerror = lost
  socket.onclose = lost
}

export function disconnectSocket() {
  stopped = true
  stopPolling()
  if (retryTimer) clearTimeout(retryTimer)
  retryTimer = null
  if (socket) { socket.onclose = null; socket.onerror = null; socket.close() }
  socket = null
  useAtmsStore.getState().setLive(false)
}

import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import KpiCard from '../components/KpiCard'
import FilterBar from '../components/FilterBar'
import AtmMap from '../components/AtmMap'
import AtmSlideOver from '../components/AtmSlideOver'
import { getAtms, getNetworkStats } from '../services/api'
import { connectSocket, disconnectSocket } from '../services/socket'
import { useAtmsStore } from '../store/atmsSlice'
import { timeAgo } from '../utils/format'
import { useT } from '../utils/i18n'

export default function LiveMap() {
  const { atms, stats, setAtms, setStats, selectAtm } = useAtmsStore()
  const [error, setError] = useState('')
  const { t, dict } = useT()

  useEffect(() => {
    getAtms().then(setAtms).catch((e) => setError(e.message))
    getNetworkStats().then(setStats).catch((e) => setError(e.message))
    connectSocket()
    return () => disconnectSocket()
  }, [setAtms, setStats])

  const liveAlerts = useMemo(() => {
    return atms
      .map((a) => {
        const id = a.id || a.atm_id
        const name = a.branchName || a.branch_name || a.name || id
        const status = (a.status || '').toUpperCase()
        const cashStatus = (a.cashStatus || a.cash_status || '').toUpperCase()
        const balance = a.currentCashBalance ?? a.current_cash_balance ?? a.cashBalance ?? 0
        const updatedAt = a.lastHeartbeatAt || a.last_heartbeat_at || a.updatedAt || a.updated_at

        let label = ''
        let severity = 0
        let badgeClass = ''

        if (status === 'OFFLINE') {
          label = 'Offline'
          severity = 3
          badgeClass = 'bg-rose-100 text-rose-700'
        } else if (status === 'MAINTENANCE') {
          label = 'Maintenance'
          severity = 3
          badgeClass = 'bg-rose-100 text-rose-700'
        } else if (cashStatus === 'EMPTY') {
          label = 'Empty Cash'
          severity = 2
          badgeClass = 'bg-rose-100 text-rose-700'
        } else if (cashStatus === 'LOW') {
          label = 'Low Cash'
          severity = 1
          badgeClass = 'bg-amber-100 text-amber-700'
        }

        return { id, name, label, severity, badgeClass, balance, updatedAt }
      })
      .filter((a) => a.severity > 0)
      .sort((a, b) => b.severity - a.severity || new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      .slice(0, 5)
  }, [atms])

  return (
    <div className="max-w-6xl mx-auto p-4">
      <Navbar />

      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl p-3 mb-4">{t('loadFailed')} {error}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <KpiCard value={stats.online} label={t('kpiOnline')} color="text-emerald-700" />
        <KpiCard value={stats.lowCash + stats.emptyCash} label={t('kpiLowCash')} color="text-amber-600" />
        <KpiCard value={stats.offline + stats.maintenance} label={t('kpiOffline')} color="text-rose-600" />
        <KpiCard value={stats.uptimePercentage == null ? '—' : `${stats.uptimePercentage}%`} label={t('kpiUptime')} color="text-slate-900" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="space-y-4">
          <FilterBar />
          <div className="bg-white/80 rounded-3xl p-5 shadow-sm">
            <h3 className="font-bold mb-3">{t('latestAlerts')}</h3>
            <ul className="space-y-2.5">
              {liveAlerts.length === 0 && (
                <li className="text-sm text-slate-400">{t('noAlerts')}</li>
              )}
              {liveAlerts.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => selectAtm(a.id)}
                    className="w-full text-start p-2.5 rounded-2xl hover:bg-slate-50 transition border border-slate-100"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800 truncate">{a.name}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${a.badgeClass}`}>
                        {a.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
                      <span>{Number(a.balance).toLocaleString()} EGP</span>
                      {a.updatedAt && <span>{timeAgo(a.updatedAt, dict)}</span>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="md:col-span-2">
          <AtmMap />
        </div>
      </div>

      <AtmSlideOver />
    </div>
  )
}
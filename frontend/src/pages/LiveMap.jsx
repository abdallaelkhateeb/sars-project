import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, WifiOff, Wrench, Banknote } from 'lucide-react'
import Navbar from '../components/Navbar'
import KpiCard from '../components/KpiCard'
import FilterBar from '../components/FilterBar'
import AtmMap from '../components/AtmMap'
import AtmSlideOver from '../components/AtmSlideOver'
import { getAtms, getNetworkStats, getNotifications } from '../services/api'
import { connectSocket, disconnectSocket } from '../services/socket'
import { useAtmsStore } from '../store/atmsSlice'
import { timeAgo } from '../utils/format'
import { useT } from '../utils/i18n'

export default function LiveMap() {
  const { atms, stats, live, liveAlerts, setAtms, setStats, selectAtm } = useAtmsStore()
  const [alerts, setAlerts] = useState([])
  const [error, setError] = useState('')
  const { t, dict, lang } = useT()

  useEffect(() => {
    getAtms().then(setAtms).catch((e) => setError(e.message))
    getNetworkStats().then(setStats).catch((e) => setError(e.message))
    getNotifications().then((n) => setAlerts(n.slice(0, 10))).catch(() => {})
    connectSocket()
    return () => disconnectSocket()
  }, [setAtms, setStats])

  // دمج التنبيهات اللحظية + الماكينات المتعطلة بدون تكرار
  const unifiedAlerts = useMemo(() => {
    const seen = new Set()
    const items = []

    const pushItem = (item) => {
      const key = item.atmName
      if (!key || seen.has(key)) return
      seen.add(key)
      items.push(item)
    }

    liveAlerts.forEach((a) => {
      const reason = a.status !== 'ONLINE' ? a.status : a.cashStatus === 'EMPTY' ? 'NO_CASH' : 'INSUFFICIENT_CASH'
      const matched = atms.find((m) => m.name === a.atm || m.id === a.atmId)
      pushItem({
        id: `live-${a.id}`,
        atmId: matched?.id,
        atmName: a.atm,
        reason,
        severity: a.status !== 'ONLINE' ? 'critical' : 'warning',
        time: a.at,
      })
    })

    // إضافة أهم الماكينات المتعطلة أو اللي رصيدها منخفض من الشبكة مباشرة
    atms
      .filter((a) => a.status === 'OFFLINE' || a.status === 'MAINTENANCE' || a.cashStatus === 'EMPTY' || a.cashStatus === 'LOW')
      .slice(0, 8)
      .forEach((a) => {
        const reason = a.status !== 'ONLINE' ? a.status : a.cashStatus === 'EMPTY' ? 'NO_CASH' : 'INSUFFICIENT_CASH'
        pushItem({
          id: `atm-${a.id}`,
          atmId: a.id,
          atmName: a.name,
          reason,
          severity: a.status !== 'ONLINE' ? 'critical' : 'warning',
          time: a.lastHeartbeat,
        })
      })

    alerts.forEach((n) => {
      const matched = atms.find((m) => m.name === n.atmName)
      pushItem({
        id: `notif-${n.id}`,
        atmId: matched?.id,
        atmName: n.atmName,
        reason: n.reason,
        severity: n.reason === 'OFFLINE' || n.reason === 'MAINTENANCE' ? 'critical' : 'warning',
        time: n.createdAt,
      })
    })

    return items.slice(0, 5)
  }, [liveAlerts, atms, alerts])

  const getIcon = (reason) => {
    if (reason === 'OFFLINE') return <WifiOff size={15} className="text-rose-600 shrink-0" />
    if (reason === 'MAINTENANCE') return <Wrench size={15} className="text-rose-600 shrink-0" />
    if (reason === 'NO_CASH' || reason === 'INSUFFICIENT_CASH') return <Banknote size={15} className="text-amber-600 shrink-0" />
    return <AlertTriangle size={15} className="text-amber-600 shrink-0" />
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <Navbar />

      <div className="flex items-center gap-2 text-xs mb-3" dir="ltr">
        <span className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
        <span className="text-slate-500">{live ? 'Live' : 'Reconnecting…'}</span>
      </div>

      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl p-3 mb-4">{t('loadFailed')} {error}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <KpiCard value={stats.online ?? 0} label={t('kpiOnline')} color="text-emerald-700" />
        <KpiCard value={stats.lowCash + stats.emptyCash} label={t('kpiLowCash')} color="text-amber-600" />
        <KpiCard value={stats.offline + stats.maintenance} label={t('kpiOffline')} color="text-rose-600" />
        <KpiCard value={stats.uptimePercentage == null ? '—' : `${stats.uptimePercentage}%`} label={t('kpiUptime')} color="text-nbe-800" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="space-y-4">
          <FilterBar />
          <div className="bg-white/80 rounded-3xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold">{t('latestAlerts')}</h3>
              {unifiedAlerts.length > 0 && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                  {unifiedAlerts.length}
                </span>
              )}
            </div>

            <ul className="space-y-2.5">
              {unifiedAlerts.length === 0 && (
                <li className="text-sm text-slate-400">{t('noAlerts')}</li>
              )}
              {unifiedAlerts.map((item) => {
                const isCrit = item.severity === 'critical'
                return (
                  <li
                    key={item.id}
                    onClick={() => item.atmId && selectAtm(item.atmId)}
                    className={`p-3 rounded-2xl border transition ${
                      item.atmId ? 'cursor-pointer hover:shadow-sm' : ''
                    } ${
                      isCrit
                        ? 'bg-rose-50/60 border-rose-200/70 hover:bg-rose-50'
                        : 'bg-amber-50/60 border-amber-200/70 hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {getIcon(item.reason)}
                        <span className="text-sm font-semibold text-slate-800 truncate">
                          {item.atmName}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isCrit ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t(item.reason)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-500">
                      <span>{item.time ? timeAgo(item.time, dict) : ''}</span>
                      {item.atmId && (
                        <span className="text-emerald-700 font-medium">
                          {lang === 'ar' ? 'عرض التفاصيل ←' : 'Inspect →'}
                        </span>
                      )}
                    </div>
                  </li>
                )
              })}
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
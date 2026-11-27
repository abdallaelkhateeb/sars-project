import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useAtmsStore } from '../store/atmsSlice'
import { useT } from '../utils/i18n'

export function atmColor(atm) {
  if (atm.status === 'OFFLINE' || atm.status === 'MAINTENANCE') return '#c8102e'
  if (atm.cashStatus === 'LOW' || atm.cashStatus === 'EMPTY') return '#F89C1C'
  return '#006547'
}

export function matchesFilter(atm, filter) {
  if (filter === 'ALL') return true
  if (filter === 'OFFLINE') return atm.status === 'OFFLINE' || atm.status === 'MAINTENANCE'
  if (filter === 'LOW_CASH') return atm.cashStatus === 'LOW' || atm.cashStatus === 'EMPTY'
  if (filter === 'ONLINE') return atm.status === 'ONLINE' && atm.cashStatus === 'AVAILABLE'
  return true
}

export default function AtmMap() {
  const { atms, filter, selectedAtmId, selectAtm } = useAtmsStore()
  const { t } = useT()

  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const fittedRef = useRef(false)

  const visible = atms.filter((a) => matchesFilter(a, filter))

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [30.0444, 31.2357],
      zoom: 6,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)

    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
      fittedRef.current = false
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    const bounds = []

    visible.forEach((a) => {
      const lat = Number(a.latitude)
      const lng = Number(a.longitude)
      if (Number.isNaN(lat) || Number.isNaN(lng)) return

      const color = atmColor(a)
      const isSelected = selectedAtmId === a.id

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 10 : 6.5,
        fillColor: color,
        color: '#ffffff',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(layer)

      marker.bindTooltip(
        `<div style="font-weight:700">${a.name || a.id}</div><div style="font-size:11px;opacity:.8">${a.status} · ${a.cashStatus}</div>`,
        { direction: 'top', offset: [0, -8] }
      )
      marker.on('click', () => selectAtm(a.id))

      bounds.push([lat, lng])
    })

    if (!fittedRef.current && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12 })
      fittedRef.current = true
    }
  }, [visible, selectedAtmId, selectAtm])

  return (
    <div className="bg-white/80 rounded-3xl p-5 shadow-sm h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 font-bold mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
          {t('mapTitle')}
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {visible.length} / {atms.length}
        </span>
      </div>

      <div
        className="relative w-full rounded-2xl overflow-hidden border border-emerald-900/15"
        style={{ height: '460px', zIndex: 0 }}
      >
        <div ref={containerRef} style={{ height: '100%', width: '100%' }} />
      </div>

      {atms.length === 0 && <p className="text-center text-sm text-slate-400 py-4">{t('noAtms')}</p>}

      <div className="flex gap-4 text-xs text-slate-500 mt-3">
        <Legend color="#006547" label={t('fOnline')} />
        <Legend color="#F89C1C" label={t('fLowCash')} />
        <Legend color="#c8102e" label={t('fOffline')} />
      </div>
    </div>
  )
}

function Legend({ color, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}
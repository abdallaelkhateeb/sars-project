import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useAtmsStore } from '../store/atmsSlice'
import { useT } from '../utils/i18n'

export function atmColor(atm) {
  if (atm.status === 'OFFLINE' || atm.status === 'MAINTENANCE') return '#e11d48'
  if (atm.cashStatus === 'LOW' || atm.cashStatus === 'EMPTY') return '#d97706'
  return '#10b981'
}

export function matchesFilter(atm, filter) {
  if (filter === 'ALL') return true
  if (filter === 'OFFLINE') return atm.status === 'OFFLINE' || atm.status === 'MAINTENANCE'
  if (filter === 'LOW_CASH') return atm.cashStatus === 'LOW' || atm.cashStatus === 'EMPTY'
  if (filter === 'ONLINE') return atm.status === 'ONLINE' && atm.cashStatus === 'AVAILABLE'
  return true
}

const CAIRO_CENTER = [30.0444, 31.2357]

export default function AtmMap() {
  const { atms, filter, selectedAtmId, selectAtm } = useAtmsStore()
  const { t } = useT()

  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map())
  const hasFittedRef = useRef(false)
  const selectAtmRef = useRef(selectAtm)
  selectAtmRef.current = selectAtm

  const visible = atms.filter((a) => matchesFilter(a, filter))

  // 1. Initialize real Leaflet street map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: CAIRO_CENTER,
      zoom: 12,
      zoomControl: true,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current.clear()
      hasFittedRef.current = false
    }
  }, [])

  // 2. Sync markers live on WebSocket / filter / selection updates without resetting zoom
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const visibleIds = new Set(visible.map((a) => a.id))

    // Remove markers no longer visible
    for (const [id, marker] of markersRef.current.entries()) {
      if (!visibleIds.has(id)) {
        map.removeLayer(marker)
        markersRef.current.delete(id)
      }
    }

    // Add or update visible markers in place
    visible.forEach((atm) => {
      if (atm.latitude == null || atm.longitude == null) return

      const color = atmColor(atm)
      const isSelected = selectedAtmId === atm.id
      const style = {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.92,
      }

      const tooltipHtml = `
        <div style="font-family: system-ui, sans-serif; direction: ltr; text-align: left; min-width: 150px;">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 2px;">${atm.name || atm.id}</div>
          <div style="font-size: 11px; color: #475569;">ID: <b>${atm.id}</b></div>
          <div style="font-size: 11px; color: ${color}; font-weight: 600; margin-top: 2px;">
            ${atm.status} · Cash: ${atm.cashStatus}
          </div>
        </div>
      `

      let marker = markersRef.current.get(atm.id)
      if (!marker) {
        marker = L.circleMarker([atm.latitude, atm.longitude], style)
          .addTo(map)
          .on('click', () => selectAtmRef.current(atm.id))
        marker.bindTooltip(tooltipHtml, { direction: 'top', offset: [0, -8] })
        markersRef.current.set(atm.id, marker)
      } else {
        marker.setLatLng([atm.latitude, atm.longitude])
        marker.setStyle(style)
        marker.setTooltipContent(tooltipHtml)
      }

      if (isSelected) marker.bringToFront()
    })

    // Fit map bounds once on initial load so all Cairo/Giza ATMs are in view
    if (!hasFittedRef.current && visible.length > 0) {
      const bounds = L.latLngBounds(visible.map((a) => [a.latitude, a.longitude]))
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 })
      hasFittedRef.current = true
    }
  }, [visible, selectedAtmId])

  const handleRecenter = () => {
    const map = mapRef.current
    if (!map || visible.length === 0) return
    const bounds = L.latLngBounds(visible.map((a) => [a.latitude, a.longitude]))
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 })
  }

  return (
    <div className="bg-white/80 rounded-3xl p-5 shadow-sm h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          {t('mapTitle')}
          <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {visible.length} / {atms.length}
          </span>
        </div>
        <button
          type="button"
          onClick={handleRecenter}
          className="text-xs px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
        >
          توسيط الخريطة
        </button>
      </div>

      <div className="relative isolate z-0 w-full h-[460px] rounded-2xl overflow-hidden border border-slate-200/80">
        <div ref={containerRef} className="w-full h-full" dir="ltr" />
      </div>

      {atms.length === 0 && (
        <p className="text-center text-sm text-slate-400 py-4">{t('noAtms')}</p>
      )}

      <div className="flex gap-4 text-xs text-slate-500 mt-3">
        <Legend color="#10b981" label={t('fOnline')} />
        <Legend color="#d97706" label={t('fLowCash')} />
        <Legend color="#e11d48" label={t('fOffline')} />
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
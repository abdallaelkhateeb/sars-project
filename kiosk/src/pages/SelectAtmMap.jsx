import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, ArrowLeft } from "lucide-react";
import { listAtms } from "../services/api";
import { useSessionStore } from "../store/sessionSlice";

const normalizeAtm = (raw) => ({
  id: raw.atm_id ?? raw.atmId ?? raw.id,
  branchName: raw.branch_name ?? raw.branchName ?? raw.name ?? "فرع البنك الأهلي",
  latitude: Number(raw.latitude),
  longitude: Number(raw.longitude),
});

export default function SelectAtmMap() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const [atms, setAtms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const setSelectedAtm = useSessionStore((s) => s.setSelectedAtm);

  useEffect(() => {
    let active = true;
    listAtms()
      .then((data) => {
        if (!active) return;
        const items = Array.isArray(data) ? data : data?.atms ?? data?.results ?? [];
        const valid = items
          .map(normalizeAtm)
          .filter((a) => a.id && !Number.isNaN(a.latitude) && !Number.isNaN(a.longitude));
        setAtms(valid);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [30.0444, 31.2357],
      zoom: 12,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (atms.length === 0) return;

    const bounds = [];

    atms.forEach((atm) => {
      const isSelected = selected?.id === atm.id;
      const marker = L.circleMarker([atm.latitude, atm.longitude], {
        radius: isSelected ? 10 : 7,
        fillColor: isSelected ? "#F89C1C" : "#006547",
        color: "#FFFFFF",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      }).addTo(map);

      marker.bindTooltip(atm.branchName, { direction: "top", offset: [0, -8] });
      marker.on("click", () => setSelected(atm));

      markersRef.current.push(marker);
      bounds.push([atm.latitude, atm.longitude]);
    });

    if (!selected && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
    }
  }, [atms, selected]);

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: "820px",
        width: "100%",
        margin: "0 auto",
        background: "rgba(255,255,255,0.96)",
        padding: "18px",
        borderRadius: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        boxSizing: "border-box",
        boxShadow: "0 14px 34px rgba(9, 51, 31, 0.22)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span
          style={{
            width: "4px",
            height: "34px",
            borderRadius: "4px",
            background: "#F89C1C",
            flexShrink: 0,
          }}
        />
        <div>
          <div style={{ fontSize: "17px", fontWeight: "700", color: "#09331F" }}>
            اختر ماكينة الصراف الآلي
          </div>
          <div style={{ fontSize: "12px", color: "#64665D", marginTop: "2px" }}>
            اضغط على أي ماكينة على الخريطة لبدء الخدمة
          </div>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          height: "400px",
          width: "100%",
          borderRadius: "14px",
          overflow: "hidden",
          border: "1px solid rgba(0, 101, 71, 0.18)",
        }}
      >
        <div ref={mapContainerRef} style={{ height: "100%", width: "100%" }} />
        {loading && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(255,255,255,0.8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "13px",
              color: "#09331F",
              fontWeight: "600",
              zIndex: 500,
            }}
          >
            جارٍ تحميل الماكينات...
          </div>
        )}
      </div>

      {selected ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            background: "#F7F8F6",
            border: "1px solid rgba(0, 101, 71, 0.2)",
            borderRadius: "14px",
            padding: "12px 14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
            <MapPin size={18} color="#006547" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: "14px",
                fontWeight: "700",
                color: "#09331F",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {selected.branchName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedAtm({ atmId: selected.id, name: selected.branchName })}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "#006547",
              color: "#fff",
              border: "none",
              borderRadius: "11px",
              padding: "9px 14px",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <span>استخدام الماكينة</span>
            <ArrowLeft size={15} />
          </button>
        </div>
      ) : (
        <div
          style={{
            textAlign: "center",
            fontSize: "12.5px",
            color: "#64665D",
            padding: "8px",
          }}
        >
          اضغط على أي نقطة خضراء على الخريطة لاختيار الفرع
        </div>
      )}
    </div>
  );
}
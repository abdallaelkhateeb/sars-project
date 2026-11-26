import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";

const getAtmKey = (atm, idx) => atm?.atmId ?? atm?.id ?? atm?.atm_id ?? `alt-${idx}`;

export default function AlternativeMachines() {
  const { alternatives, setChosenAtm, resetSession } = useSessionStore();

  const [selectedId, setSelectedId] = useState(
    alternatives && alternatives.length > 0 ? getAtmKey(alternatives[0], 0) : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    if (!selectedId) return;
    setIsSubmitting(true);
    setChosenAtm(selectedId);
  };

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.92)",
        padding: "18px",
        borderRadius: "16px",
        minHeight: "420px",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
      }}
    >
      <div style={{ fontSize: "16px", fontWeight: "700", color: "#101B2D", marginBottom: "4px" }}>
        اختر أقرب ماكينة بديلة
      </div>
      <div style={{ fontSize: "12px", color: "#57657C", marginBottom: "14px" }}>
        الماكينات التالية متاحة حالياً وتدعم العملية المطلوبة
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
        {(!alternatives || alternatives.length === 0) && (
          <div style={{ fontSize: "12px", color: "#64748B", textAlign: "center", padding: "24px 12px" }}>
            لا توجد ماكينات بديلة متاحة في الوقت الحالي.
          </div>
        )}

        {(alternatives || []).map((atm, idx) => {
          const atmKey = getAtmKey(atm, idx);
          const isSelected = selectedId === atmKey;
          const branchName = atm.branchName ?? atm.branch_name ?? "فرع البنك الأهلي";
          const eta = atm.etaMinutes ?? atm.eta_minutes ?? "-";
          const dist = atm.distanceKm ?? atm.distance_km ?? "-";

          return (
            <button
              type="button"
              key={atmKey}
              onClick={() => setSelectedId(atmKey)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                textAlign: "right",
                border: isSelected ? "1.5px solid #22C55E" : "1px solid rgba(139,152,172,0.25)",
                background: isSelected ? "rgba(34,197,94,0.08)" : "#fff",
                borderRadius: "12px",
                padding: "11px 12px",
                cursor: "pointer",
                width: "100%",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#101B2D", marginBottom: "3px" }}>
                  {branchName}
                </div>
                <div style={{ fontSize: "11px", color: "#57657C" }}>
                  {eta} دقيقة · {dist} كم
                </div>
              </div>
              <div
                style={{
                  padding: "4px 9px",
                  borderRadius: "8px",
                  border: "1px solid rgba(34,197,94,0.4)",
                  background: "rgba(34,197,94,0.1)",
                  fontSize: "10.5px",
                  fontWeight: "600",
                  color: "#15803D",
                  whiteSpace: "nowrap",
                }}
              >
                متاحة
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!selectedId || isSubmitting}
        style={{
          marginTop: "14px",
          background: "#101B2D",
          color: "#fff",
          padding: "13px",
          borderRadius: "13px",
          border: "none",
          fontSize: "13px",
          fontWeight: "600",
          cursor: "pointer",
          opacity: !selectedId || isSubmitting ? 0.6 : 1,
        }}
      >
        {isSubmitting ? "جارٍ المتابعة..." : "إرسال التفاصيل عبر رسالة نصية"}
      </button>

      <button
        type="button"
        onClick={() => resetSession(true)}
        style={{
          marginTop: "8px",
          background: "transparent",
          color: "#101B2D",
          padding: "11px",
          borderRadius: "13px",
          border: "1px solid rgba(16,27,45,0.15)",
          fontSize: "12px",
          fontWeight: "600",
          cursor: "pointer",
        }}
      >
        العودة إلى القائمة الرئيسية
      </button>
    </div>
  );
}
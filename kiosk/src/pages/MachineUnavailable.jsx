import React from "react";
import { useSessionStore } from "../store/sessionSlice";

const REASONS = {
  INSUFFICIENT_CASH: {
    title: "الرصيد النقدي غير كافٍ حالياً",
    desc: "لا يتوفر في هذه الماكينة رصيد نقدي كافٍ للمبلغ المطلوب. سنقوم بتوجيهكم إلى أقرب ماكينة بديلة متاحة.",
  },
  NO_CASH: {
    title: "الرصيد النقدي غير متوفر حالياً",
    desc: "نفد الرصيد النقدي في هذه الماكينة. سنقوم بتوجيهكم إلى أقرب ماكينة بديلة متاحة.",
  },
  SERVICE_UNAVAILABLE: {
    title: "الخدمة غير متوفرة على هذه الماكينة",
    desc: "هذه الماكينة لا تدعم نوع الخدمة المطلوبة. سنقوم بترشيح أقرب الماكينات التي توفر هذه الخدمة.",
  },
  UNSUPPORTED_SERVICE: {
    title: "الخدمة غير متوفرة على هذه الماكينة",
    desc: "هذه الماكينة لا تدعم نوع الخدمة المطلوبة. سنقوم بترشيح أقرب الماكينات التي توفر هذه الخدمة.",
  },
  MAINTENANCE: {
    title: "الماكينة قيد الصيانة حالياً",
    desc: "تخضع هذه الماكينة لأعمال صيانة دورية. سنقوم بتوجيهكم إلى أقرب ماكينة بديلة.",
  },
  OFFLINE: {
    title: "الماكينة غير متاحة مؤقتاً",
    desc: "نعتذر، يوجد عطل مؤقت في هذه الماكينة. سنقوم بتوجيهكم إلى أقرب ماكينة بديلة متاحة.",
  },
};

export default function MachineUnavailable() {
  const { redirectReason, alternatives, setStep, resetSession } =
    useSessionStore();

  const reason = REASONS[redirectReason] || REASONS.OFFLINE;
  const altCount = alternatives?.length || 0;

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
      <div
        style={{
          width: "44px",
          height: "44px",
          borderRadius: "13px",
          background: "#FEE2E2",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "14px",
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="6" width="20" height="13" rx="2.5" stroke="#EF4444" strokeWidth="1.8" />
          <line x1="2" y1="10.5" x2="22" y2="10.5" stroke="#EF4444" strokeWidth="1.8" />
          <line x1="3" y1="3" x2="21" y2="21" stroke="#EF4444" strokeWidth="1.8" />
        </svg>
      </div>

      <div style={{ fontSize: "16px", fontWeight: "700", color: "#101B2D", marginBottom: "8px" }}>
        {reason.title}
      </div>
      <div style={{ fontSize: "12.5px", color: "#57657C", lineHeight: "1.65", marginBottom: "16px" }}>
        {reason.desc}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "12px",
          color: "#101B2D",
          fontWeight: "600",
          background: "rgba(16,27,45,0.05)",
          borderRadius: "10px",
          padding: "11px 12px",
          marginBottom: "auto",
        }}
      >
        <span
          style={{
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            background: "#22C55E",
            flexShrink: 0,
          }}
        />
        <span>
          {altCount > 0
            ? `تم العثور على ${altCount} ماكينات بديلة قريبة تدعم طلبكم.`
            : "جارٍ البحث عن أقرب ماكينة بديلة متاحة."}
        </span>
      </div>

      <button
        onClick={() => setStep(4)}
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
        }}
      >
        عرض الماكينات البديلة
      </button>
      <button
        onClick={() => resetSession(true)}
        style={{
          marginTop: "8px",
          background: "transparent",
          color: "#101B2D",
          padding: "12px",
          borderRadius: "13px",
          border: "1px solid rgba(16,27,45,0.15)",
          fontSize: "12.5px",
          fontWeight: "600",
          cursor: "pointer",
        }}
      >
        إلغاء العملية
      </button>
    </div>
  );
}
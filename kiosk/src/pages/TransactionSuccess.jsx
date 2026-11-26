import React from "react";
import { CheckCircle2 } from "lucide-react";
import { useSessionStore } from "../store/sessionSlice";

const SERVICE_LABELS = {
  WITHDRAWAL: "سحب نقدي",
  DEPOSIT: "إيداع نقدي",
  CURRENCY_EXCHANGE: "تحويل عملة",
  CHECK_DEPOSIT: "إيداع شيك",
};

export default function TransactionSuccess() {
  const {
    currentAtmName,
    requestedService,
    requestedAmount,
    resetSession,
  } = useSessionStore();

  const serviceLabel = SERVICE_LABELS[requestedService] || "عملية بنكية";

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.92)",
        padding: "20px",
        borderRadius: "16px",
        minHeight: "420px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          background: "rgba(34,197,94,0.14)",
          color: "#15803D",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "14px",
        }}
      >
        <CheckCircle2 size={30} />
      </div>

      <div style={{ fontSize: "17px", fontWeight: "700", color: "#101B2D", marginBottom: "6px" }}>
        تم تنفيذ العملية بنجاح
      </div>
      <div style={{ fontSize: "12.5px", color: "#57657C", marginBottom: "18px", lineHeight: 1.6 }}>
        {requestedService === "WITHDRAWAL"
          ? "يرجى استلام المبلغ النقدي والبطاقة البنكية."
          : "تم تسجيل طلبكم بنجاح، يرجى استلام الإيصال والبطاقة البنكية."}
      </div>

      <div
        style={{
          width: "100%",
          background: "#F8FAFC",
          border: "1px solid rgba(16,27,45,0.1)",
          borderRadius: "12px",
          padding: "12px 14px",
          marginBottom: "20px",
          textAlign: "right",
          fontSize: "12.5px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#64748B" }}>الفرع</span>
          <span style={{ fontWeight: "700", color: "#101B2D" }}>
            {currentAtmName || "ماكينة الصراف الآلي"}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#64748B" }}>نوع العملية</span>
          <span style={{ fontWeight: "700", color: "#101B2D" }}>{serviceLabel}</span>
        </div>
        {requestedService === "WITHDRAWAL" && requestedAmount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748B" }}>المبلغ</span>
            <span style={{ fontWeight: "700", color: "#15803D" }}>
              {Number(requestedAmount).toLocaleString()} ج.م
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => resetSession(true)}
        style={{
          width: "100%",
          background: "#101B2D",
          color: "#fff",
          padding: "13px",
          borderRadius: "13px",
          border: "none",
          fontSize: "13px",
          fontWeight: "600",
          cursor: "pointer",
          marginBottom: "8px",
        }}
      >
        تنفيذ عملية أخرى
      </button>

      <button
        type="button"
        onClick={() => resetSession(false)}
        style={{
          width: "100%",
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
        إنهاء والعودة إلى الخريطة
      </button>
    </div>
  );
}
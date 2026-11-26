import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { getSmsStatus, requestSms } from "../services/api";

const PHONE_REGEX = /^\+?[0-9]{8,15}$/;

export default function SendSms() {
  const store = useSessionStore();
  const chosenAtmId =
    store.chosenAtmId ||
    store.alternatives?.[0]?.atmId ||
    store.alternatives?.[0]?.id ||
    "";

  const selectedAtm = (store.alternatives || []).find(
    (a) => (a.atmId ?? a.id ?? a.atm_id) === chosenAtmId,
  );
  const branchName =
    selectedAtm?.branchName ?? selectedAtm?.branch_name ?? "الماكينة البديلة";

  const requestedService = store.requestedService || "WITHDRAWAL";
  const requestedAmount = store.requestedAmount ?? null;

  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const pollStatus = async (id) => {
    setStatus("polling");
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      try {
        const res = await getSmsStatus(id);
        const current = (res?.status || "").toUpperCase();
        if (current === "SENT") {
          setStatus("sent");
          return;
        }
        if (current === "FAILED") {
          setStatus("failed");
          setErrorMsg("تعذر إرسال الرسالة النصية في الوقت الحالي.");
          return;
        }
      } catch {}
    }
    setStatus("queued");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleaned = phone.replace(/[\s\-()]/g, "");
    if (!PHONE_REGEX.test(cleaned)) {
      setErrorMsg("يرجى إدخال رقم هاتف محمول صحيح (مثال: 01012345678).");
      return;
    }

    setStatus("sending");
    try {
      const res = await requestSms(cleaned, chosenAtmId, requestedService, requestedAmount);
      const id = res?.taskId ?? res?.task_id ?? "";
      if (id) {
        await pollStatus(id);
      } else {
        setStatus("sent");
      }
    } catch {
      setErrorMsg("حدث خطأ أثناء إرسال الرسالة، يرجى المحاولة مرة أخرى.");
      setStatus("failed");
    }
  };

  const isFinished = status === "sent" || status === "queued";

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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <span style={{ fontSize: "12px", fontWeight: "700", color: "#101B2D" }}>توجيه العميل</span>
        {!isFinished && (
          <button
            type="button"
            onClick={() => useSessionStore.setState({ step: 4 })}
            style={{
              background: "transparent",
              border: "none",
              color: "#57657C",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            العودة إلى البدائل
          </button>
        )}
      </div>

      <div
        style={{
          background: "rgba(34,197,94,0.08)",
          border: "1px solid rgba(34,197,94,0.3)",
          borderRadius: "12px",
          padding: "10px 12px",
          marginBottom: "16px",
        }}
      >
        <div style={{ fontSize: "11px", color: "#15803D", fontWeight: "600" }}>الماكينة المختارة</div>
        <div style={{ fontSize: "13.5px", fontWeight: "700", color: "#101B2D", marginTop: "2px" }}>
          {branchName}
        </div>
      </div>

      {isFinished ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
            gap: "10px",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              background: "rgba(34,197,94,0.15)",
              color: "#15803D",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: "700",
            }}
          >
            ✓
          </div>
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#101B2D" }}>
            {status === "sent" ? "تم إرسال التفاصيل إلى هاتفكم" : "تم استلام الطلب وجارٍ الإرسال"}
          </div>
          <div style={{ fontSize: "12px", color: "#57657C", lineHeight: 1.6 }}>
            تم إرسال عنوان الفرع ورابط الاتجاهات في رسالة نصية. لا يتم الاحتفاظ برقم الهاتف حفاظاً على خصوصيتكم.
          </div>

          <button
            type="button"
            onClick={() => store.resetSession(false)}
            style={{
              marginTop: "18px",
              width: "100%",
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
            إنهاء والعودة إلى الخريطة
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "15.5px", fontWeight: "700", color: "#101B2D" }}>
            إرسال تفاصيل الماكينة عبر رسالة نصية
          </div>
          <div style={{ fontSize: "12px", color: "#57657C", marginTop: "4px", marginBottom: "14px" }}>
            يرجى إدخال رقم الهاتف المحمول لإرسال العنوان ورابط الخريطة فوراً
          </div>

          <input
            dir="ltr"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01012345678"
            disabled={status === "sending" || status === "polling"}
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: "12px",
              border: "1.5px solid rgba(16,27,45,0.2)",
              background: "#fff",
              color: "#101B2D",
              fontSize: "15px",
              fontFamily: '"IBM Plex Mono", monospace',
              textAlign: "center",
              letterSpacing: "1px",
              boxSizing: "border-box",
            }}
          />

          {errorMsg && (
            <div
              style={{
                marginTop: "10px",
                fontSize: "11.5px",
                color: "#B91C1C",
                background: "rgba(185,28,28,0.08)",
                padding: "8px 10px",
                borderRadius: "8px",
              }}
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={status === "sending" || status === "polling" || !phone.trim()}
            style={{
              marginTop: "auto",
              background: "#101B2D",
              color: "#fff",
              padding: "13px",
              borderRadius: "13px",
              border: "none",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              opacity: status === "sending" || status === "polling" || !phone.trim() ? 0.6 : 1,
            }}
          >
            {status === "sending"
              ? "جارٍ الإرسال..."
              : status === "polling"
                ? "جارٍ تأكيد وصول الرسالة..."
                : "إرسال الرسالة"}
          </button>
        </form>
      )}
    </div>
  );
}
import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { getSmsStatus, requestSms } from "../services/api";
import { formatBranchName } from "../i18n";

const PHONE_REGEX = /^\+?[0-9]{8,15}$/;
const GREEN = "#006547";
const VELVET_LIGHT = "#0C784D";
const DARK = "#09331F";
const ORANGE = "#F79C1E";
const CHARCOAL = "#64665D";

export default function SendSms() {
  const store = useSessionStore();
  const isEn = store.lang === "en";

  const chosenAtmId =
    store.chosenAtmId ||
    store.alternatives?.[0]?.atmId ||
    store.alternatives?.[0]?.id ||
    "";

  const selectedAtm = (store.alternatives || []).find(
    (a) => (a.atmId ?? a.id ?? a.atm_id) === chosenAtmId,
  );
  const rawBranchName =
    selectedAtm?.branchName ??
    selectedAtm?.branch_name ??
    (isEn ? "Alternative ATM" : "الماكينة البديلة");
  const branchName = formatBranchName(rawBranchName, store.lang);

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
          setErrorMsg(
            isEn
              ? "Unable to send SMS at the moment."
              : "تعذر إرسال الرسالة النصية في الوقت الحالي.",
          );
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
      setErrorMsg(
        isEn
          ? "Please enter a valid mobile number (e.g. 01012345678)."
          : "يرجى إدخال رقم هاتف محمول صحيح (مثال: 01012345678).",
      );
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
      setErrorMsg(
        isEn
          ? "An error occurred while sending the SMS. Please try again."
          : "حدث خطأ أثناء إرسال الرسالة، يرجى المحاولة مرة أخرى.",
      );
      setStatus("failed");
    }
  };

  const isFinished = status === "sent" || status === "queued";

  return (
    <div
      dir={isEn ? "ltr" : "rtl"}
      style={{
        background: "rgba(255, 255, 255, 0.88)",
        backdropFilter: "blur(8px)",
        padding: "16px 18px",
        borderRadius: "16px",
        border: "1px solid rgba(0, 101, 71, 0.16)",
        boxShadow: "0 6px 20px rgba(9, 51, 31, 0.06)",
        minHeight: "410px",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
          <span
            style={{
              width: "4px",
              height: "14px",
              borderRadius: "99px",
              background: ORANGE,
              display: "inline-block",
            }}
          />
          <span style={{ fontSize: "12px", fontWeight: 800, color: DARK }}>
            {isEn ? "Customer Routing" : "توجيه العميل"}
          </span>
        </div>
        {!isFinished && (
          <button
            type="button"
            onClick={() => useSessionStore.setState({ step: 4 })}
            style={{
              background: "transparent",
              border: "none",
              color: CHARCOAL,
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {isEn ? "Back to Alternatives" : "العودة إلى البدائل"}
          </button>
        )}
      </div>

      <div
        style={{
          background: "rgba(0, 101, 71, 0.07)",
          border: "1px solid rgba(0, 101, 71, 0.25)",
          borderRadius: "12px",
          padding: "10px 12px",
          marginBottom: "14px",
        }}
      >
        <div style={{ fontSize: "11px", color: GREEN, fontWeight: 700 }}>
          {isEn ? "Selected ATM" : "الماكينة المختارة"}
        </div>
        <div style={{ fontSize: "13.5px", fontWeight: 800, color: DARK, marginTop: "2px" }}>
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
              background: "rgba(0, 101, 71, 0.14)",
              color: GREEN,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            ✓
          </div>
          <div style={{ fontSize: "16px", fontWeight: 800, color: DARK }}>
            {status === "sent"
              ? (isEn ? "Details Sent to Your Phone" : "تم إرسال التفاصيل إلى هاتفكم")
              : (isEn ? "Request Queued for Delivery" : "تم استلام الطلب وجارٍ الإرسال")}
          </div>
          <div style={{ fontSize: "12px", color: CHARCOAL, lineHeight: 1.6 }}>
            {isEn
              ? "Branch address and map directions have been sent via SMS. Your phone number is not stored."
              : "تم إرسال عنوان الفرع ورابط الاتجاهات في رسالة نصية. لا يتم الاحتفاظ برقم الهاتف حفاظاً على خصوصيتكم."}
          </div>

          <button
            type="button"
            onClick={() => store.resetSession(false)}
            style={{
              marginTop: "16px",
              width: "100%",
              background: `linear-gradient(135deg, ${VELVET_LIGHT} 0%, ${DARK} 100%)`,
              color: "#fff",
              padding: "12px",
              borderRadius: "12px",
              border: "1px solid rgba(230, 210, 135, 0.35)",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {isEn ? "Finish & Return to Map" : "إنهاء والعودة إلى الخريطة"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: "15.5px", fontWeight: 800, color: DARK }}>
            {isEn ? "Send ATM Details via SMS" : "إرسال تفاصيل الماكينة عبر رسالة نصية"}
          </div>
          <div style={{ fontSize: "12px", color: CHARCOAL, marginTop: "4px", marginBottom: "14px" }}>
            {isEn
              ? "Enter your mobile number to receive the address and map link immediately"
              : "يرجى إدخال رقم الهاتف المحمول لإرسال العنوان ورابط الخريطة فوراً"}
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
              border: "1.5px solid rgba(0, 101, 71, 0.25)",
              background: "#fff",
              color: DARK,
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
                background: "rgba(185, 28, 28, 0.08)",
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
              background: `linear-gradient(135deg, ${VELVET_LIGHT} 0%, ${DARK} 100%)`,
              color: "#fff",
              padding: "12px",
              borderRadius: "12px",
              border: "1px solid rgba(230, 210, 135, 0.35)",
              fontSize: "13px",
              fontWeight: 700,
              cursor: status === "sending" || status === "polling" || !phone.trim() ? "default" : "pointer",
              opacity: status === "sending" || status === "polling" || !phone.trim() ? 0.6 : 1,
            }}
          >
            {status === "sending"
              ? (isEn ? "Sending..." : "جارٍ الإرسال...")
              : status === "polling"
                ? (isEn ? "Confirming delivery..." : "جارٍ تأكيد وصول الرسالة...")
                : (isEn ? "Send SMS" : "إرسال الرسالة")}
          </button>
        </form>
      )}
    </div>
  );
}
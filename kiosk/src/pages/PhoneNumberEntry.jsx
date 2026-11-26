// SCR-05: phone entry. The number lives only in this component's state and the
// request body. It is never put in the store or any storage (NFR 4).
import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { requestSms } from "../services/api";
import Atm, { title, sub } from "../components/Atm";

const valid = (p) => /^\+?[0-9]{8,15}$/.test(p);

export default function PhoneNumberEntry() {
  const { chosenAtmId, requestedService, requestedAmount, redirectReason, setStep, setSmsResult } = useSessionStore();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const digit = (d) => {
    setError("");
    setPhone((p) => (p.length < 15 ? p + d : p));
  };
  const clear = () => setPhone((p) => p.slice(0, -1));

  const send = async () => {
    if (busy) return;
    if (!valid(phone)) return setError("رقم الموبايل غير صحيح");
    setBusy(true);
    setError("");
    try {
      await requestSms(phone, chosenAtmId, requestedService, requestedAmount, redirectReason);
      setSmsResult("SENT");
      setStep(6);
    } catch (e) {
      setBusy(false);
      setError("تعذر إرسال الرسالة، حاول مرة أخرى");
    }
  };
  const back = () => !busy && setStep(4);

  return (
    <Atm
      right={[
        null,
        null,
        { label: "تخطي", onClick: () => setStep(6), disabled: busy },
        { label: busy ? "جاري الإرسال..." : "إرسال", onClick: send, disabled: busy || !phone, active: true },
      ]}
      left={[null, null, null, { label: "رجوع", onClick: back, disabled: busy }]}
      keypad={{ onDigit: digit, onClear: clear, onEnter: send, onCancel: back }}
    >
      <div style={title}>رقم الموبايل</div>
      <p style={sub}>هنبعتلك تفاصيل الماكينة واتجاهاتها برسالة. مش بنحفظ رقمك.</p>
      <div
        dir="ltr"
        style={{
          marginTop: "14px",
          minWidth: "300px",
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: "26px",
          fontWeight: 600,
          letterSpacing: "2px",
          background: "#fff",
          border: `2px solid ${error ? "#c8102e" : "#0F7511"}`,
          borderRadius: "10px",
          padding: "10px 14px",
        }}
      >
        {phone || <span style={{ color: "#b8c2b8" }}>01XXXXXXXXX</span>}
      </div>
      <div style={{ minHeight: "20px", fontSize: "13px", color: "#c8102e", marginTop: "6px" }}>{error}</div>
      <p style={{ ...sub, fontSize: "11.5px" }}>اكتب الرقم من لوحة المفاتيح ثم اضغط تأكيد</p>
    </Atm>
  );
}

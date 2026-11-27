import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { requestSms } from "../services/api";
import Atm, { title, sub } from "../components/Atm";
import { translations } from "../i18n";

const valid = (p) => /^\+?[0-9]{8,15}$/.test(p);

export default function PhoneNumberEntry() {
  const { lang, chosenAtmId, requestedService, requestedAmount, redirectReason, setStep, setSmsResult } = useSessionStore();
  const t = translations[lang];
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
    if (!valid(phone)) return setError(t.errPhone);
    setBusy(true);
    setError("");
    try {
      await requestSms(phone, chosenAtmId, requestedService, requestedAmount, redirectReason);
      setSmsResult("SENT");
      setStep(6);
    } catch (e) {
      setBusy(false);
      setError(t.errSend);
    }
  };
  const back = () => !busy && setStep(4);

  return (
    <Atm
      right={[
        null,
        null,
        { label: t.skip, onClick: () => setStep(6), disabled: busy },
        { label: busy ? t.sending : t.send, onClick: send, disabled: busy || !phone, active: true },
      ]}
      left={[null, null, null, { label: t.back, onClick: back, disabled: busy }]}
      keypad={{ onDigit: digit, onClear: clear, onEnter: send, onCancel: back }}
    >
      <div style={title}>{t.phoneTitle}</div>
      <p style={sub}>{t.phoneSub}</p>
      <div
        dir="ltr"
        style={{
          marginTop: "14px",
          minWidth: "290px",
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: "26px",
          fontWeight: 600,
          letterSpacing: "2px",
          background: "#fff",
          border: `2px solid ${error ? "#c8102e" : "#006547"}`,
          borderRadius: "10px",
          padding: "10px 14px",
        }}
      >
        {phone || <span style={{ color: "#b8c2b8" }}>01XXXXXXXXX</span>}
      </div>
      <div style={{ minHeight: "20px", fontSize: "12.5px", color: "#c8102e", marginTop: "6px" }}>{error}</div>
      <p style={{ ...sub, fontSize: "11.5px" }}>{t.phoneHint}</p>
    </Atm>
  );
}
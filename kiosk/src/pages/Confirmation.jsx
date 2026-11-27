import React, { useEffect, useState } from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";
import { translations } from "../i18n";

const AUTO_RESET_SECONDS = 15;

export default function Confirmation() {
  const { lang, alternatives, chosenAtmId, smsResult, resetSession } = useSessionStore();
  const t = translations[lang];
  const [left, setLeft] = useState(AUTO_RESET_SECONDS);
  const atm = alternatives.find((a) => a.atmId === chosenAtmId);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0) resetSession();
  }, [left, resetSession]);

  return (
    <Atm
      right={[null, null, null, { label: `${t.done} (${Math.max(left, 0)})`, onClick: resetSession, active: true }]}
      keypad={{ onEnter: resetSession, onCancel: resetSession }}
    >
      <div style={{ width: "68px", height: "68px", borderRadius: "50%", background: "rgba(0,101,71,0.14)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px", animation: "sars-pop .5s ease-out" }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#006547" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={title}>{smsResult === "SENT" ? t.sentTitle : t.readyTitle}</div>
      {atm && (
        <p style={{ ...sub, fontSize: "15px" }}>
          {t.goTo} <b style={{ color: "#09331F" }}>{atm.branchName}</b>
          <br />
          {atm.etaMinutes} {t.min} · {atm.distanceKm} {t.km}
        </p>
      )}
      <p style={{ ...sub, fontSize: "12px", marginTop: "8px" }}>{t.thanks}</p>
      <style>{`@keyframes sars-pop { 0% { transform: scale(.4); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }`}</style>
    </Atm>
  );
}
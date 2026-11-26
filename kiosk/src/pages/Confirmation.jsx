// SCR-06: success. Auto-resets the session so the next customer starts clean.
import React, { useEffect, useState } from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";

const AUTO_RESET_SECONDS = 15;

export default function Confirmation() {
  const { alternatives, chosenAtmId, smsResult, resetSession } = useSessionStore();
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
      right={[null, null, null, { label: `تم (${Math.max(left, 0)})`, onClick: resetSession, active: true }]}
      keypad={{ onEnter: resetSession, onCancel: resetSession }}
    >
      <div style={{ width: "68px", height: "68px", borderRadius: "50%", background: "rgba(15,117,17,0.15)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px", animation: "sars-pop .5s ease-out" }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0F7511" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={title}>{smsResult === "SENT" ? "تم إرسال التفاصيل" : "اتجاهك جاهز"}</div>
      {atm && (
        <p style={{ ...sub, fontSize: "15px" }}>
          توجه إلى <b style={{ color: "#0A3D1C" }}>{atm.branchName}</b>
          <br />
          {atm.etaMinutes} دقيقة · {atm.distanceKm} km
        </p>
      )}
      <p style={{ ...sub, fontSize: "12px", marginTop: "8px" }}>شكراً لاستخدامك البنك الأهلي المصري · SARS</p>
      <style>{`@keyframes sars-pop { 0% { transform: scale(.4); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }`}</style>
    </Atm>
  );
}

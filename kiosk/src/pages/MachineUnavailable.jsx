import React from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";
import { translations } from "../i18n";

export default function MachineUnavailable() {
  const { lang, redirectReason, alternatives, setStep, resetSession } = useSessionStore();
  const t = translations[lang];
  const reason = t.reasons[redirectReason] || t.reasons.OFFLINE;
  const altCount = alternatives?.length || 0;
  const next = () => (altCount > 0 ? setStep(4) : resetSession());

  return (
    <Atm
      right={[null, null, null, { label: altCount > 0 ? t.showAlts : t.back, onClick: next, active: true }]}
      left={[null, null, null, { label: t.cancelOp, onClick: resetSession, danger: true }]}
      keypad={{ onEnter: next, onCancel: resetSession }}
    >
      <div style={{ width: "54px", height: "54px", borderRadius: "14px", background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="6" width="20" height="13" rx="2.5" stroke="#c8102e" strokeWidth="1.8" />
          <line x1="2" y1="10.5" x2="22" y2="10.5" stroke="#c8102e" strokeWidth="1.8" />
          <line x1="3" y1="3" x2="21" y2="21" stroke="#c8102e" strokeWidth="1.8" />
        </svg>
      </div>
      <div style={{ ...title, fontSize: "20px" }}>{reason.title}</div>
      <p style={{ ...sub, fontSize: "13.5px" }}>{reason.desc}</p>
      <div style={{ marginTop: "12px", fontSize: "13px", fontWeight: 700, color: "#006547", background: "rgba(0,101,71,.09)", borderRadius: "10px", padding: "7px 14px" }}>
        {altCount > 0 ? t.altAvailable(altCount) : t.noAlt}
      </div>
    </Atm>
  );
}
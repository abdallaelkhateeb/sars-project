import React, { useState } from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";
import { translations } from "../i18n";

export default function AlternativeMachines() {
  const { lang, alternatives, setChosenAtm, resetSession } = useSessionStore();
  const t = translations[lang];
  const [selectedId, setSelectedId] = useState(alternatives.length > 0 ? alternatives[0].atmId : null);
  const [busy, setBusy] = useState(false);
  const shown = alternatives.slice(0, 3);
  const selected = alternatives.find((a) => a.atmId === selectedId);

  const submit = () => {
    if (!selectedId || busy) return;
    setBusy(true);
    setChosenAtm(selectedId);
  };

  const right = shown.map((a) => ({
    label: a.branchName,
    sub: `${a.etaMinutes} ${t.min} · ${a.distanceKm} ${t.km}`,
    onClick: () => setSelectedId(a.atmId),
    active: a.atmId === selectedId,
  }));
  while (right.length < 3) right.push(null);
  right.push({ label: busy ? t.sending : t.sendDetails, onClick: submit, disabled: !selectedId || busy, active: true });

  return (
    <Atm
      right={right}
      left={[null, null, null, { label: t.cancelOp, onClick: resetSession, danger: true }]}
      keypad={{ onEnter: submit, onCancel: resetSession }}
    >
      <div style={title}>{t.chooseAlt}</div>
      {alternatives.length === 0 && <p style={sub}>{t.noAlt}</p>}
      {selected && (
        <div style={{ marginTop: "12px", background: "#fff", border: "2px solid #006547", borderRadius: "12px", padding: "12px 18px" }}>
          <div style={{ fontSize: "12px", color: "#006547", fontWeight: 700 }}>{t.available}</div>
          <div style={{ fontSize: "18px", fontWeight: 800 }}>{selected.branchName}</div>
          <div style={{ fontSize: "13px", color: "#4b5f4f" }}>
            {selected.etaMinutes} {t.min} · {selected.distanceKm} {t.km}
          </div>
        </div>
      )}
      <p style={{ ...sub, fontSize: "12px", marginTop: "10px" }}>{t.pressToSelect}</p>
    </Atm>
  );
}
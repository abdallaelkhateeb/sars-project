import React, { useState } from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";

export default function AlternativeMachines() {
  const { alternatives, setChosenAtm, resetSession } = useSessionStore();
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
    sub: `${a.etaMinutes} دقيقة · ${a.distanceKm} km`,
    onClick: () => setSelectedId(a.atmId),
    active: a.atmId === selectedId,
  }));
  while (right.length < 3) right.push(null);
  right.push({ label: busy ? "جاري الإرسال..." : "إرسال التفاصيل على الموبايل", onClick: submit, disabled: !selectedId || busy, active: true });

  return (
    <Atm
      right={right}
      left={[null, null, null, { label: "إلغاء العملية", onClick: resetSession, danger: true }]}
      keypad={{ onEnter: submit, onCancel: resetSession }}
    >
      <div style={title}>اختار الماكينة الأقرب ليك</div>
      {alternatives.length === 0 && <p style={sub}>مفيش ماكينات بديلة متاحة حالياً</p>}
      {selected && (
        <div style={{ marginTop: "12px", background: "#fff", border: "2px solid #0F7511", borderRadius: "12px", padding: "12px 18px" }}>
          <div style={{ fontSize: "12px", color: "#0F7511", fontWeight: 700 }}>متاح</div>
          <div style={{ fontSize: "19px", fontWeight: 800 }}>{selected.branchName}</div>
          <div style={{ fontSize: "13px", color: "#4b5f4f" }}>{selected.etaMinutes} دقيقة · {selected.distanceKm} km</div>
        </div>
      )}
      <p style={{ ...sub, fontSize: "12px", marginTop: "10px" }}>اضغط الزر بجانب الماكينة لاختيارها</p>
    </Atm>
  );
}

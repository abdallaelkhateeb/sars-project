import React from "react";
import Atm, { title, sub } from "../components/Atm";
import { useSessionStore } from "../store/sessionSlice";

const REASONS = {
  INSUFFICIENT_CASH: {
    title: "الماكينة دي مش متاحة دلوقتي",
    desc: "رصيد الكاش الحالي مش كافي لمبلغ السحب اللي طلبته. متقلقش، فلوسك في أمان — هنوجهك لأقرب ماكينة تقدر تخدمك حالاً.",
  },
  OFFLINE: {
    title: "الماكينة دي مش شغالة دلوقتي",
    desc: "في عطل مؤقت في الاتصال بالماكينة. هنوجهك لأقرب ماكينة تانية شغالة.",
  },
  MAINTENANCE: {
    title: "الماكينة دي تحت الصيانة حالياً",
    desc: "فريقنا بيصلح الماكينة دي دلوقتي. هنوجهك لأقرب ماكينة بديلة.",
  },
  NO_CASH: {
    title: "الماكينة دي من غير رصيد كاش",
    desc: "الماكينة خلصت رصيدها النقدي. هنوجهك لأقرب ماكينة فيها كاش كافي.",
  },
};

export default function MachineUnavailable() {
  const { redirectReason, alternatives, setStep, resetSession } = useSessionStore();
  const reason = REASONS[redirectReason] || REASONS.OFFLINE;
  const altCount = alternatives?.length || 0;
  const next = () => (altCount > 0 ? setStep(4) : resetSession());

  return (
    <Atm
      right={[null, null, null, { label: altCount > 0 ? "عرض الماكينات البديلة" : "رجوع", onClick: next, active: true }]}
      left={[null, null, null, { label: "إلغاء العملية", onClick: resetSession, danger: true }]}
      keypad={{ onEnter: next, onCancel: resetSession }}
    >
      <div style={{ width: "54px", height: "54px", borderRadius: "14px", background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="6" width="20" height="13" rx="2.5" stroke="#c8102e" strokeWidth="1.8" />
          <line x1="2" y1="10.5" x2="22" y2="10.5" stroke="#c8102e" strokeWidth="1.8" />
          <line x1="3" y1="3" x2="21" y2="21" stroke="#c8102e" strokeWidth="1.8" />
        </svg>
      </div>
      <div style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: "11px", color: "#c8102e", border: "1px solid rgba(200,16,46,.3)", background: "rgba(200,16,46,.06)", borderRadius: "8px", padding: "3px 9px", marginBottom: "8px" }}>
        reason: {redirectReason || "OFFLINE"}
      </div>
      <div style={{ ...title, fontSize: "21px" }}>{reason.title}</div>
      <p style={{ ...sub, fontSize: "13.5px" }}>{reason.desc}</p>
      <div style={{ marginTop: "10px", fontSize: "13px", fontWeight: 700, background: "rgba(15,117,17,.08)", borderRadius: "10px", padding: "7px 12px" }}>
        {altCount > 0 ? `جهزنالك أقرب ${altCount} ماكينات بديلة` : "مفيش ماكينات بديلة قريبة حالياً"}
      </div>
    </Atm>
  );
}

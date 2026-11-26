import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { attemptTransaction } from "../services/api";
import Atm, { title, sub } from "../components/Atm";

const MIN_LOADING_MS = 1200; // أقل مدة تفضل فيها شاشة اللود ظاهرة
const QUICK_RIGHT = [200, 500, 1000, 2000];
const QUICK_LEFT = [3000, 5000, 10000];

export default function SelectService() {
  // welcome -> pin -> menu -> amount (welcome and PIN are look-and-feel only:
  // the PIN is never validated, stored or sent anywhere)
  const [view, setView] = useState("welcome");
  const [pin, setPin] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [approved, setApproved] = useState(false);

  const { setRequestDetails, setRedirect, resetSession } = useSessionStore();

  const submit = async (service, amt) => {
    if (busy) return;
    setBusy(true);
    // نقل الـ state لشاشة التحميل فوراً عشان نحقق الـ NFR الخاص بالـ 3 ثواني
    setRequestDetails(service, Number(amt));
    const startTime = Date.now();
    const pad = async () => {
      const remaining = MIN_LOADING_MS - (Date.now() - startTime);
      if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
    };
    try {
      const response = await attemptTransaction(service, Number(amt));
      await pad();
      if (response.outcome === "REDIRECT") {
        setRedirect(response.reason, response.alternatives);
      } else {
        setApproved(true);
      }
    } catch (error) {
      console.error("Transaction failed:", error);
      await pad();
      setRedirect("OFFLINE", []);
    }
  };

  const toMenu = () => setView("menu");

  if (approved) {
    return (
      <Atm
        right={[null, null, null, { label: "رجوع", onClick: resetSession, active: true }]}
        keypad={{ onEnter: resetSession, onCancel: resetSession }}
      >
        <div style={{ fontSize: "44px" }}>✅</div>
        <div style={title}>الماكينة متاحة</div>
        <p style={sub}>تقدر تكمل العملية على هذه الماكينة</p>
      </Atm>
    );
  }

  if (view === "welcome") {
    return (
      <Atm
        tone="dark"
        right={[null, null, null, { label: "ابدأ", onClick: () => setView("pin"), active: true }]}
        keypad={{ onEnter: () => setView("pin") }}
      >
        <div style={{ background: "#fff", borderRadius: "16px", padding: "14px 26px", boxShadow: "0 10px 30px rgba(0,0,0,.35)", borderBottom: "5px solid #F9C60E" }}>
          <img src="/nbe-logo.svg" alt="National Bank of Egypt" style={{ height: "78px", display: "block" }} />
        </div>
        <div style={{ fontSize: "28px", fontWeight: 800, marginTop: "20px" }}>أهلاً بك</div>
        <div style={{ fontSize: "15px", opacity: 0.9, marginTop: "4px" }}>من فضلك أدخل البطاقة أو اضغط «ابدأ»</div>
        <div style={{ fontSize: "12px", opacity: 0.7, marginTop: "4px" }}>Welcome · Please insert your card</div>
      </Atm>
    );
  }

  if (view === "pin") {
    const digit = (d) => setPin((p) => (p.length < 4 ? p + d : p));
    const ok = () => pin.length === 4 && setView("menu");
    return (
      <Atm
        right={[null, null, null, { label: "متابعة", onClick: ok, disabled: pin.length < 4, active: true }]}
        left={[null, null, null, { label: "إلغاء", onClick: () => { setPin(""); setView("welcome"); }, danger: true }]}
        keypad={{ onDigit: digit, onClear: () => setPin((p) => p.slice(0, -1)), onEnter: ok, onCancel: () => { setPin(""); setView("welcome"); } }}
      >
        <div style={title}>أدخل الرقم السري</div>
        <p style={sub}>Please enter your PIN</p>
        <div dir="ltr" style={{ display: "flex", gap: "14px", margin: "18px 0 8px" }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ width: "46px", height: "54px", borderRadius: "8px", background: "#fff", border: "2px solid #0F7511", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "30px", color: "#0A3D1C" }}>
              {i < pin.length ? "●" : ""}
            </div>
          ))}
        </div>
        <p style={{ ...sub, fontSize: "11.5px" }}>نسخة تجريبية: الرقم السري لا يتم التحقق منه ولا حفظه</p>
      </Atm>
    );
  }

  if (view === "amount") {
    const digit = (d) => setAmount((a) => (a.length < 6 ? a + d : a));
    const go = () => Number(amount) > 0 && submit("WITHDRAWAL", amount);
    const quick = (n) => ({ label: `${n.toLocaleString("en-US")} جنيه`, onClick: () => submit("WITHDRAWAL", n) });
    return (
      <Atm
        right={QUICK_RIGHT.map(quick)}
        left={[...QUICK_LEFT.map(quick), { label: "رجوع", onClick: toMenu, danger: true }]}
        keypad={{ onDigit: digit, onClear: () => setAmount((a) => a.slice(0, -1)), onEnter: go, onCancel: () => { setAmount(""); toMenu(); } }}
      >
        <div style={title}>سحب نقدي</div>
        <p style={sub}>اختار المبلغ من الأزرار أو اكتبه ثم اضغط تأكيد</p>
        <div dir="ltr" style={{ marginTop: "14px", minWidth: "230px", background: "#fff", border: "2px solid #0F7511", borderRadius: "10px", padding: "8px 16px", display: "flex", alignItems: "baseline", justifyContent: "center", gap: "8px" }}>
          <span data-testid="amount" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: "30px", fontWeight: 600 }}>
            {amount || <span style={{ color: "#b8c2b8" }}>0</span>}
          </span>
          <span style={{ fontSize: "13px", color: "#4b5f4f" }}>EGP</span>
        </div>
      </Atm>
    );
  }

  // main menu
  const svc = (label, id) => ({ label, onClick: () => (id === "WITHDRAWAL" ? setView("amount") : submit(id, 0)) });
  return (
    <Atm
      right={[svc("سحب نقدي", "WITHDRAWAL"), svc("إيداع نقدي", "DEPOSIT")]}
      left={[svc("تحويل عملة", "CURRENCY_EXCHANGE"), svc("إيداع شيك", "CHECK_DEPOSIT"), null, { label: "إنهاء", onClick: () => { setPin(""); setView("welcome"); }, danger: true }]}
      keypad={{ onCancel: () => { setPin(""); setView("welcome"); } }}
    >
      <div style={title}>اختار الخدمة</div>
      <p style={sub}>من فضلك اختار نوع العملية اللي عايز تعملها</p>
      <p style={{ ...sub, fontSize: "12px", marginTop: "10px" }}>SARS · فرع المهندسين</p>
    </Atm>
  );
}

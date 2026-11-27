import React, { useState } from "react";
import { useSessionStore } from "../store/sessionSlice";
import { attemptTransaction } from "../services/api";
import Atm, { title, sub } from "../components/Atm";
import { translations } from "../i18n";

const MIN_LOADING_MS = 1200;
const MAX_WITHDRAWAL = 8000;
const QUICK_RIGHT = [200, 500, 1000, 2000];
const QUICK_LEFT = [3000, 5000, 8000];

export default function SelectService() {
  const [view, setView] = useState("welcome");
  const [pin, setPin] = useState("");
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [busy, setBusy] = useState(false);

  const { lang, selectedAtm, setRequestDetails, setRedirect, setApproved, resetSession } =
    useSessionStore();
  const t = translations[lang];

  const submit = async (service, amt) => {
    if (busy) return;
    if (service === "WITHDRAWAL") {
      const n = Number(amt);
      if (!n || n < 50) return setAmountError(t.errMinAmount);
      if (n > MAX_WITHDRAWAL) return setAmountError(t.errMaxLimit);
      if (n % 50 !== 0) return setAmountError(t.errMultiple50);
    }
    setAmountError("");
    setBusy(true);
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
        setApproved();
      }
    } catch (error) {
      console.error("Transaction failed:", error);
      await pad();
      setRedirect("OFFLINE", []);
    }
  };

  const toMenu = () => {
    setAmount("");
    setAmountError("");
    setView("menu");
  };

  if (view === "welcome") {
    return (
      <Atm
        tone="dark"
        right={[null, null, null, { label: t.start, onClick: () => setView("pin"), active: true }]}
        left={[null, null, null, { label: t.changeAtm, onClick: resetSession }]}
        keypad={{ onEnter: () => setView("pin"), onCancel: resetSession }}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: "16px",
            padding: "14px 26px",
            boxShadow: "0 10px 30px rgba(0,0,0,.35)",
            borderBottom: "5px solid #F89C1C",
          }}
        >
          <img src="/nbe-logo.svg" alt="National Bank of Egypt" style={{ height: "76px", display: "block" }} />
        </div>
        <div style={{ fontSize: "27px", fontWeight: 800, marginTop: "18px" }}>{t.welcome}</div>
        <div style={{ fontSize: "14px", color: "#F89C1C", fontWeight: 700, marginTop: "4px" }}>
          {selectedAtm?.name || t.defaultBranch}
        </div>
        <div style={{ fontSize: "14.5px", opacity: 0.92, marginTop: "6px" }}>{t.welcomeSub}</div>
      </Atm>
    );
  }

  if (view === "pin") {
    const digit = (d) => setPin((p) => (p.length < 4 ? p + d : p));
    const ok = () => pin.length === 4 && setView("menu");
    return (
      <Atm
        right={[null, null, null, { label: t.continueBtn, onClick: ok, disabled: pin.length < 4, active: true }]}
        left={[null, null, null, { label: t.cancelBtn, onClick: () => { setPin(""); setView("welcome"); }, danger: true }]}
        keypad={{
          onDigit: digit,
          onClear: () => setPin((p) => p.slice(0, -1)),
          onEnter: ok,
          onCancel: () => { setPin(""); setView("welcome"); },
        }}
      >
        <div style={title}>{t.enterPin}</div>
        <p style={sub}>{t.pinSub}</p>
        <div dir="ltr" style={{ display: "flex", gap: "14px", margin: "18px 0 8px" }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                width: "46px",
                height: "54px",
                borderRadius: "8px",
                background: "#fff",
                border: "2px solid #006547",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                color: "#09331F",
              }}
            >
              {i < pin.length ? "●" : ""}
            </div>
          ))}
        </div>
        <p style={{ ...sub, fontSize: "11.5px" }}>{t.pinDemo}</p>
      </Atm>
    );
  }

  if (view === "amount") {
    const digit = (d) => {
      setAmountError("");
      setAmount((a) => (a.length < 5 ? a + d : a));
    };
    const go = () => submit("WITHDRAWAL", amount);
    const quick = (n) => ({
      label: `${n.toLocaleString("en-US")} ${t.egp}`,
      onClick: () => submit("WITHDRAWAL", n),
    });
    return (
      <Atm
        right={QUICK_RIGHT.map(quick)}
        left={[...QUICK_LEFT.map(quick), { label: t.back, onClick: toMenu, danger: true }]}
        keypad={{
          onDigit: digit,
          onClear: () => { setAmountError(""); setAmount((a) => a.slice(0, -1)); },
          onEnter: go,
          onCancel: toMenu,
        }}
      >
        <div style={title}>{t.cashWithdrawal}</div>
        <p style={sub}>{t.amountSub}</p>
        <div
          dir="ltr"
          style={{
            marginTop: "12px",
            minWidth: "230px",
            background: "#fff",
            border: `2px solid ${amountError ? "#c8102e" : "#006547"}`,
            borderRadius: "10px",
            padding: "8px 16px",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <span data-testid="amount" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: "30px", fontWeight: 600 }}>
            {amount || <span style={{ color: "#b8c2b8" }}>0</span>}
          </span>
          <span style={{ fontSize: "13px", color: "#4b5f4f" }}>EGP</span>
        </div>
        <div style={{ minHeight: "20px", fontSize: "12px", color: "#c8102e", fontWeight: 600, marginTop: "6px" }}>
          {amountError}
        </div>
        <p style={{ ...sub, fontSize: "11.5px" }}>{t.amountLimitHint}</p>
      </Atm>
    );
  }

  const svc = (label, id) => ({
    label,
    onClick: () => (id === "WITHDRAWAL" ? setView("amount") : submit(id, 0)),
  });
  return (
    <Atm
      right={[svc(t.withdrawal, "WITHDRAWAL"), svc(t.deposit, "DEPOSIT")]}
      left={[
        svc(t.currencyExchange, "CURRENCY_EXCHANGE"),
        null,
        null,
        { label: t.endSession, onClick: () => { setPin(""); setView("welcome"); }, danger: true },
      ]}
      keypad={{ onCancel: () => { setPin(""); setView("welcome"); } }}
    >
      <div style={title}>{t.selectService}</div>
      <p style={sub}>{t.selectServiceSub}</p>
      <p style={{ ...sub, fontSize: "12px", marginTop: "10px", fontWeight: 600, color: "#006547" }}>
        {selectedAtm?.name || t.defaultBranch}
      </p>
    </Atm>
  );
}
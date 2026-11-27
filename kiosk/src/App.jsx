import React from "react";
import { useSessionStore } from "./store/sessionSlice";
import SelectAtmMap from "./pages/SelectAtmMap";
import SelectService from "./pages/SelectService";
import CheckingStatus from "./pages/CheckingStatus";
import MachineUnavailable from "./pages/MachineUnavailable";
import AlternativeMachines from "./pages/AlternativeMachines";
import PhoneNumberEntry from "./pages/PhoneNumberEntry";
import Confirmation from "./pages/Confirmation";
import Atm, { title, sub } from "./components/Atm";
import useIdleReset from "./hooks/useIdleReset";
import { translations } from "./i18n";

function SelectLanguageScreen() {
  const { selectLang } = useSessionStore();

  return (
    <Atm
      tone="dark"
      showHeader={false}
      left={[
        null,
        {
          label: "English",
          sub: "Continue in English",
          onClick: () => selectLang("en"),
        },
        null,
        null,
      ]}
      right={[
        null,
        {
          label: "العربية",
          sub: "المتابعة باللغة العربية",
          onClick: () => selectLang("ar"),
          active: true,
        },
        null,
        null,
      ]}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            borderRadius: "11px",
            padding: "7px 16px",
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.3)",
            marginBottom: "2px",
          }}
        >
          <img src="/nbe-logo.svg" alt="National Bank of Egypt" style={{ height: "34px", display: "block" }} />
        </div>

        <div style={{ fontSize: "18.5px", fontWeight: 800, color: "#ffffff" }}>
          أهلاً بك في البنك الأهلي المصري
        </div>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#E6D287" }}>
          Welcome to National Bank of Egypt
        </div>
        <div style={{ fontSize: "11.5px", color: "rgba(255,255,255,0.8)", lineHeight: 1.5 }}>
          يرجى اختيار اللغة للمتابعة · Please select your language
        </div>
      </div>
    </Atm>
  );
}

function ApprovedScreen() {
  const { lang, resetSession } = useSessionStore();
  const t = translations[lang] || translations.ar;
  return (
    <Atm
      right={[null, null, null, { label: t.newTransaction, onClick: resetSession, active: true }]}
      keypad={{ onEnter: resetSession, onCancel: resetSession }}
    >
      <div
        style={{
          width: "64px",
          height: "64px",
          borderRadius: "50%",
          background: "rgba(0,101,71,0.14)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "8px",
        }}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#006547" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={title}>{t.approvedTitle}</div>
      <p style={sub}>{t.approvedSub}</p>
    </Atm>
  );
}

function App() {
  const step = useSessionStore((state) => state.step);
  const langSelected = useSessionStore((state) => state.langSelected);
  useIdleReset();

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "10px 14px",
        background: "radial-gradient(circle at 50% 0%, #006547, #09331F 72%)",
        fontFamily: '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif',
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "100%" }}>
        {step === 0 && <SelectAtmMap />}
        {step === 1 && !langSelected && <SelectLanguageScreen />}
        {step === 1 && langSelected && <SelectService />}
        {step === 2 && <CheckingStatus />}
        {step === 3 && <MachineUnavailable />}
        {step === 4 && <AlternativeMachines />}
        {step === 5 && <PhoneNumberEntry />}
        {step === 6 && <Confirmation />}
        {step === 7 && <ApprovedScreen />}
      </div>
    </div>
  );
}

export default App;
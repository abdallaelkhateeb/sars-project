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

function ApprovedScreen() {
  const { lang, resetSession, selectedAtm } = useSessionStore();
  const t = translations[lang];
  return (
    <Atm
      right={[null, null, null, { label: t.newTransaction, onClick: resetSession, active: true }]}
      keypad={{ onEnter: resetSession, onCancel: resetSession }}
    >
      <div style={{ width: "68px", height: "68px", borderRadius: "50%", background: "rgba(0,101,71,0.14)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#006547" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={title}>{t.approvedTitle}</div>
      <p style={sub}>
        {t.approvedSub} <b style={{ color: "#09331F" }}>{selectedAtm?.name || ""}</b>
      </p>
    </Atm>
  );
}

function App() {
  const step = useSessionStore((state) => state.step);
  useIdleReset();

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
        background: "radial-gradient(circle at 50% 0%,#006547,#09331F 72%)",
        fontFamily: '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif',
      }}
    >
      <div style={{ width: "100%" }}>
        {step === 0 && <SelectAtmMap />}
        {step === 1 && <SelectService />}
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
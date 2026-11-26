import React from "react";
import { useSessionStore } from "./store/sessionSlice";
import SelectAtmMap from "./pages/SelectAtmMap";
import SelectService from "./pages/SelectService";
import CheckingStatus from "./pages/CheckingStatus";
import MachineUnavailable from "./pages/MachineUnavailable";
import AlternativeMachines from "./pages/AlternativeMachines";
import SendSms from "./pages/SendSms";
import TransactionSuccess from "./pages/TransactionSuccess";

function App() {
  const step = useSessionStore((state) => state.step);

  return (
    <div
      dir="rtl"
      style={{
        minHeight: "100vh",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #09331F 0%, #006547 55%, #0C784D 100%)",
        padding: "20px 16px",
        boxSizing: "border-box",
        fontFamily: '"Cairo", "Segoe UI", Tahoma, sans-serif',
      }}
    >
      {/* Windows of Life - Decorative Elements */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "-110px",
          left: "-90px",
          width: "340px",
          height: "340px",
          borderRadius: "48px",
          border: "1.5px solid rgba(248, 156, 28, 0.28)",
          transform: "rotate(18deg)",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: "-120px",
          right: "-80px",
          width: "360px",
          height: "360px",
          borderRadius: "52px",
          background: "rgba(255, 255, 255, 0.04)",
          border: "1.5px solid rgba(230, 210, 135, 0.22)",
          transform: "rotate(-15deg)",
          pointerEvents: "none",
        }}
      />

      {/* Brandmark Header */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: step === 0 ? "640px" : "420px",
          marginBottom: "14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#FFFFFF",
          padding: "10px 18px",
          borderRadius: "16px",
          boxShadow: "0 10px 28px rgba(9, 51, 31, 0.25)",
          borderBottom: "3px solid #F89C1C",
          boxSizing: "border-box",
        }}
      >
        <img
          src="/nbe-logo.png"
          alt="البنك الأهلي المصري - National Bank of Egypt"
          style={{ height: "42px", width: "auto", objectFit: "contain" }}
        />
        <span
          style={{
            fontSize: "11px",
            fontWeight: "700",
            color: "#006547",
            background: "rgba(0, 101, 71, 0.08)",
            padding: "4px 10px",
            borderRadius: "999px",
          }}
        >
          خدمة الصراف الآلي الذكي
        </span>
      </div>

      {/* Main Kiosk Card */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: step === 0 ? "640px" : "420px",
        }}
      >
        {step === 0 && <SelectAtmMap />}
        {step === 1 && <SelectService />}
        {step === 2 && <CheckingStatus />}
        {step === 3 && <MachineUnavailable />}
        {step === 4 && <AlternativeMachines />}
        {step === 5 && <SendSms />}
        {step === 6 && <TransactionSuccess />}
      </div>
    </div>
  );
}

export default App;
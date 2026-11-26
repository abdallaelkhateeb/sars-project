import React from "react";
import { useSessionStore } from "./store/sessionSlice";
import SelectService from "./pages/SelectService";
import CheckingStatus from "./pages/CheckingStatus";
import MachineUnavailable from "./pages/MachineUnavailable";
import AlternativeMachines from "./pages/AlternativeMachines";
import PhoneNumberEntry from "./pages/PhoneNumberEntry";
import Confirmation from "./pages/Confirmation";
import useIdleReset from "./hooks/useIdleReset";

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
        background: "radial-gradient(circle at 50% 0%,#0d4a22,#052313 70%)",
        fontFamily: '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif',
      }}
    >
      <div style={{ width: "100%" }}>
        {step === 1 && <SelectService />}
        {step === 2 && <CheckingStatus />}
        {step === 3 && <MachineUnavailable />}
        {step === 4 && <AlternativeMachines />}
        {step === 5 && <PhoneNumberEntry />}
        {step === 6 && <Confirmation />}
      </div>
    </div>
  );
}

export default App;

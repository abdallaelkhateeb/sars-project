import React from "react";
import Atm, { title, sub } from "../components/Atm";

export default function CheckingStatus() {
  return (
    <Atm>
      <div style={{ position: "relative", width: "64px", height: "64px", marginBottom: "18px" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "4px solid rgba(15,117,17,0.15)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "4px solid transparent", borderTopColor: "#0F7511", borderRightColor: "#F9C60E", animation: "sars-spin 0.9s linear infinite" }} />
      </div>
      <div style={title}>جار التحقق من توفر الخدمة</div>
      <p style={sub}>على هذه الماكينة... من فضلك انتظر</p>
      <div style={{ width: "240px", height: "6px", borderRadius: "3px", background: "rgba(15,117,17,.15)", overflow: "hidden", marginTop: "18px" }}>
        <div style={{ height: "100%", borderRadius: "3px", background: "linear-gradient(90deg,#0F7511,#F9C60E)", animation: "sars-progress 1.6s ease-in-out infinite" }} />
      </div>
      <style>{`
        @keyframes sars-spin { to { transform: rotate(360deg); } }
        @keyframes sars-progress { 0% { width: 15%; } 50% { width: 85%; } 100% { width: 15%; } }
      `}</style>
    </Atm>
  );
}

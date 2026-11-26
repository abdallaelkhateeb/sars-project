// ATM cabinet: dark bezel, screen with soft-key labels on both edges, soft keys
// beside the screen, and a physical-style keypad underneath. Pages describe
// their options as left/right arrays (top to bottom, 4 rows each).
import React, { useEffect, useRef } from "react";
import Clock from "./Clock";

const GREEN = "#0F7511";
const DARK = "#0A3D1C";
const GOLD = "#F9C60E";
const ROWS = 4;
const SCREEN_H = 474;
const ROW = 107;

function SoftKey({ item, side }) {
  const enabled = item && item.onClick && !item.disabled;
  return (
    <div style={{ height: ROW, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <button
        type="button"
        aria-label={item ? item.label : undefined}
        data-softkey={item ? `${side}-${item.label}` : undefined}
        onClick={enabled ? item.onClick : undefined}
        disabled={!enabled}
        style={{
          width: "58px",
          height: "38px",
          borderRadius: "6px",
          border: "1px solid #6b7075",
          background: enabled
            ? "linear-gradient(#c9ced3,#8d939a)"
            : "linear-gradient(#5b6066,#44484d)",
          boxShadow: "0 2px 0 #1a1c1e, inset 0 1px 0 rgba(255,255,255,.5)",
          cursor: enabled ? "pointer" : "default",
        }}
      />
    </div>
  );
}

function EdgeLabel({ item, side }) {
  const enabled = item && item.onClick && !item.disabled;
  const isRight = side === "right";
  return (
    <div style={{ height: ROW, display: "flex", alignItems: "center", justifyContent: isRight ? "flex-end" : "flex-start" }}>
      {item && (
        <div
          dir="rtl"
          onClick={enabled ? item.onClick : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            flexDirection: isRight ? "row-reverse" : "row",
            gap: "8px",
            cursor: enabled ? "pointer" : "default",
            opacity: item.disabled ? 0.4 : 1,
            maxWidth: "100%",
          }}
        >
          <div
            style={{
              padding: "9px 14px",
              minWidth: "150px",
              textAlign: "center",
              fontWeight: 700,
              fontSize: "15px",
              lineHeight: 1.35,
              borderRadius: "6px",
              color: item.active ? "#fff" : DARK,
              background: item.active
                ? `linear-gradient(${GREEN},${DARK})`
                : "linear-gradient(#ffffff,#eef3ea)",
              border: item.danger ? "1.5px solid #c8102e" : `1.5px solid ${item.active ? DARK : "rgba(15,117,17,.45)"}`,
              boxShadow: "0 1px 2px rgba(0,0,0,.15)",
            }}
          >
            {item.label}
            {item.sub && <div style={{ fontSize: "11px", fontWeight: 500, opacity: 0.8 }}>{item.sub}</div>}
          </div>
          <span style={{ color: GOLD, fontSize: "22px", textShadow: "0 1px 0 #7a5d00" }}>{isRight ? "▶" : "◀"}</span>
        </div>
      )}
    </div>
  );
}

const keyBase = {
  height: "42px",
  borderRadius: "6px",
  border: "1px solid #5a5f64",
  background: "linear-gradient(#d4d8dc,#9aa0a7)",
  boxShadow: "0 2px 0 #1a1c1e, inset 0 1px 0 rgba(255,255,255,.6)",
  fontWeight: 700,
  fontSize: "18px",
  color: "#1b1d1f",
  fontFamily: '"IBM Plex Mono", monospace',
};

function Keypad({ keypad }) {
  const on = !!keypad;
  const press = (fn, ...a) => on && fn && fn(...a);
  const digit = (d) => (
    <button key={d} type="button" data-key={d} disabled={!on} onClick={() => press(keypad.onDigit, d)}
      style={{ ...keyBase, cursor: on ? "pointer" : "default", opacity: on ? 1 : 0.75 }}>
      {d}
    </button>
  );
  const action = (name, label, bg, fn) => (
    <button key={name} type="button" data-key={name} disabled={!on} onClick={() => press(fn)}
      style={{ ...keyBase, fontFamily: "inherit", fontSize: "13px", color: name === "CLEAR" ? "#1b1d1f" : "#fff", background: bg, cursor: on ? "pointer" : "default", opacity: on ? 1 : 0.7 }}>
      {label}
    </button>
  );
  return (
    <div dir="ltr" style={{ display: "grid", gridTemplateColumns: "repeat(3,64px) 18px 92px", gap: "8px", justifyContent: "center" }}>
      {["1", "2", "3"].map(digit)}
      <span />
      {action("CANCEL", "إلغاء", "linear-gradient(#e0364f,#a30d25)", keypad && keypad.onCancel)}
      {["4", "5", "6"].map(digit)}
      <span />
      {action("CLEAR", "تصحيح", "linear-gradient(#ffd84a,#e0a800)", keypad && keypad.onClear)}
      {["7", "8", "9"].map(digit)}
      <span />
      {action("ENTER", "تأكيد", "linear-gradient(#22a02a,#0A5a12)", keypad && keypad.onEnter)}
      <span /> {digit("0")} <span /> <span /> <span />
    </div>
  );
}

export default function Atm({ left = [], right = [], keypad = null, children, tone = "light", showHeader = true }) {
  const kp = useRef(keypad);
  kp.current = keypad;
  useEffect(() => {
    const h = (e) => {
      const k = kp.current;
      if (!k || e.target.tagName === "INPUT") return;
      if (/^[0-9]$/.test(e.key)) k.onDigit && k.onDigit(e.key);
      else if (e.key === "Backspace") k.onClear && k.onClear();
      else if (e.key === "Enter") k.onEnter && k.onEnter();
      else if (e.key === "Escape") k.onCancel && k.onCancel();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const L = Array.from({ length: ROWS }, (_, i) => left[i] || null);
  const R = Array.from({ length: ROWS }, (_, i) => right[i] || null);
  const dark = tone === "dark";

  return (
    <div
      dir="ltr"
      style={{
        width: "100%",
        maxWidth: "980px",
        margin: "0 auto",
        padding: "18px 20px 22px",
        borderRadius: "26px",
        background: "linear-gradient(160deg,#2b2e31,#141516 60%,#1e2022)",
        boxShadow: "0 30px 60px -20px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.12)",
        border: "1px solid #3a3d40",
      }}
    >
      {/* top fascia */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 8px 12px", color: "#c9ced3" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 8px #22c55e" }} />
          <span style={{ fontSize: "12px", letterSpacing: "2px", fontWeight: 700 }}>ATM</span>
        </div>
        <div style={{ background: "#fff", borderRadius: "8px", padding: "4px 14px", display: "flex" }}>
          <img src="/nbe-logo.svg" alt="National Bank of Egypt" style={{ height: "34px" }} />
        </div>
        <span style={{ fontSize: "11px", opacity: 0.7, letterSpacing: "1px" }}>SARS</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "76px 1fr 76px", alignItems: "start" }}>
        <div style={{ paddingTop: "46px" }}>{L.map((it, i) => <SoftKey key={i} item={it} side="left" />)}</div>

        {/* screen */}
        <div
          style={{
            height: SCREEN_H,
            boxSizing: "border-box",
            borderRadius: "12px",
            overflow: "hidden",
            border: "6px solid #050505",
            boxShadow: "inset 0 0 0 2px #2a2d30, 0 0 0 2px #3a3d40",
            background: dark
              ? "radial-gradient(circle at 50% 30%,#14902a,#0A3D1C 70%)"
              : "linear-gradient(180deg,#fdfbf4,#eef4e8)",
            position: "relative",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {showHeader && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "7px 14px",
                background: `linear-gradient(90deg,${DARK},${GREEN})`,
                borderBottom: `3px solid ${GOLD}`,
                color: "#fff",
                fontSize: "12px",
                zIndex: 2,
              }}
            >
              <span style={{ fontFamily: '"IBM Plex Mono", monospace', opacity: 0.9 }}><Clock /></span>
              <span style={{ fontWeight: 700, letterSpacing: "1px" }}>البنك الأهلي المصري · SARS</span>
            </div>
          )}
          <div style={{ position: "absolute", inset: "40px 0 0 0", display: "grid", gridTemplateColumns: "1fr 1fr", pointerEvents: "none", zIndex: 3 }}>
            <div style={{ pointerEvents: "auto", paddingLeft: "8px" }}>{L.map((it, i) => <EdgeLabel key={i} item={it} side="left" />)}</div>
            <div style={{ pointerEvents: "auto", paddingRight: "8px" }}>{R.map((it, i) => <EdgeLabel key={i} item={it} side="right" />)}</div>
          </div>
          <div dir="rtl" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "10px 200px", textAlign: "center", color: dark ? "#fff" : DARK }}>
            {children}
          </div>
        </div>

        <div style={{ paddingTop: "46px" }}>{R.map((it, i) => <SoftKey key={i} item={it} side="right" />)}</div>
      </div>

      {/* lower panel */}
      <div style={{ marginTop: "18px", display: "grid", gridTemplateColumns: "150px 1fr 150px", alignItems: "center", gap: "10px" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ height: "8px", borderRadius: "4px", background: "#000", boxShadow: "inset 0 1px 3px #000, 0 1px 0 #444" }} />
          <div style={{ fontSize: "10px", color: "#8b9096", marginTop: "6px" }}>أدخل البطاقة</div>
        </div>
        <Keypad keypad={keypad} />
        <div style={{ textAlign: "center" }}>
          <div style={{ height: "10px", borderRadius: "4px", background: "#000", boxShadow: "inset 0 1px 3px #000, 0 1px 0 #444" }} />
          <div style={{ fontSize: "10px", color: "#8b9096", marginTop: "6px" }}>الإيصال</div>
        </div>
      </div>
    </div>
  );
}

export const title = { fontSize: "24px", fontWeight: 800, margin: "0 0 6px" };
export const sub = { fontSize: "14px", color: "#4b5f4f", lineHeight: 1.7, margin: 0 };

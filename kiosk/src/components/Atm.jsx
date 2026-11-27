import React, { useEffect, useRef, useState } from "react";
import Clock from "./Clock";
import { useSessionStore } from "../store/sessionSlice";
import { listAtms } from "../services/api";
import { translations, formatBranchName } from "../i18n";

const GREEN = "#006547";
const VELVET_LIGHT = "#0C784D";
const DARK = "#09331F";
const ORANGE = "#F79C1E";
const GOLD_DARK = "#BE8C2D";
const GOLD_LIGHT = "#E6D287";
const CHARCOAL = "#64665D";

const ROWS = 4;
const SCREEN_H = 430;
const ROW = 96;

let cachedAtms = null;

const ATM_STYLES = `
  .nbe-softkey {
    transition: transform 0.14s ease, box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
  }
  .nbe-softkey:not(:disabled):hover {
    border-color: ${GREEN} !important;
    background: linear-gradient(180deg, #ffffff 0%, #eef5f1 100%) !important;
    box-shadow: 0 5px 12px rgba(9, 51, 31, 0.14), inset 0 1px 0 #ffffff !important;
  }
  .nbe-softkey:not(:disabled):active {
    transform: scale(0.95);
  }
  .nbe-edge-btn {
    transition: transform 0.15s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }
  .nbe-edge-btn.enabled:hover {
    transform: translateY(-1px);
    box-shadow: 0 7px 18px rgba(9, 51, 31, 0.18) !important;
    border-color: ${ORANGE} !important;
  }
  .nbe-edge-btn.enabled:active {
    transform: scale(0.985);
  }
  .nbe-key {
    transition: transform 0.1s ease, box-shadow 0.15s ease, filter 0.15s ease;
  }
  .nbe-key:not(:disabled):hover {
    transform: translateY(-1px);
    filter: brightness(1.03);
  }
  .nbe-key:not(:disabled):active {
    transform: translateY(1.5px) scale(0.97);
  }
  @keyframes nbePulse {
    0%, 100% { opacity: 1; box-shadow: 0 0 0 3px rgba(0, 101, 71, 0.22); }
    50% { opacity: 0.65; box-shadow: 0 0 0 6px rgba(0, 101, 71, 0.06); }
  }
  .nbe-led-pulse {
    animation: nbePulse 2.4s ease-in-out infinite;
  }
`;

function NbeScreenArtwork({ dark }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0 }}
    >
      <defs>
        <pattern id="nbe-house-pattern" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect
            x="6"
            y="6"
            width="32"
            height="32"
            rx="8"
            fill="none"
            stroke={dark ? GOLD_LIGHT : GREEN}
            strokeWidth="1"
            strokeOpacity={dark ? "0.055" : "0.035"}
          />
        </pattern>
      </defs>
      <rect width="800" height="450" fill="url(#nbe-house-pattern)" />
      <rect x="615" y="-85" width="220" height="220" rx="44" transform="rotate(14 725 25)" fill={dark ? VELVET_LIGHT : GREEN} fillOpacity={dark ? "0.2" : "0.05"} />
      <rect x="595" y="-65" width="220" height="220" rx="44" transform="rotate(24 705 45)" fill="none" stroke={dark ? GOLD_LIGHT : ORANGE} strokeWidth="1.5" strokeOpacity="0.25" />
      <rect x="-85" y="265" width="205" height="205" rx="40" transform="rotate(-16 20 370)" fill={ORANGE} fillOpacity={dark ? "0.09" : "0.05"} />
      <rect x="-65" y="250" width="205" height="205" rx="40" transform="rotate(-6 40 355)" fill="none" stroke={dark ? GOLD_LIGHT : GREEN} strokeWidth="1.5" strokeOpacity="0.2" />
    </svg>
  );
}

function SoftKey({ item, side }) {
  const enabled = item && item.onClick && !item.disabled;
  const isLeft = side === "left";
  return (
    <div style={{ height: ROW, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <button
        type="button"
        className="nbe-softkey"
        aria-label={item ? item.label : undefined}
        data-softkey={item ? `${side}-${item.label}` : undefined}
        onClick={enabled ? item.onClick : undefined}
        disabled={!enabled}
        style={{
          width: "48px",
          height: "34px",
          borderRadius: "10px",
          border: enabled ? "1.5px solid rgba(0, 101, 71, 0.35)" : "1px solid #d5d8d4",
          background: enabled
            ? "linear-gradient(180deg, #ffffff 0%, #f0f4f2 100%)"
            : "linear-gradient(180deg, #eceee9 0%, #dfe2dd 100%)",
          boxShadow: enabled
            ? "0 4px 10px rgba(9, 51, 31, 0.12), inset 0 1px 0 #ffffff"
            : "inset 0 1px 2px rgba(0, 0, 0, 0.06)",
          cursor: enabled ? "pointer" : "default",
          display: "flex",
          alignItems: "center",
          justifyContent: isLeft ? "flex-end" : "flex-start",
          padding: "0 6px",
        }}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: enabled ? ORANGE : "#c5c9c3",
            boxShadow: enabled ? `0 0 7px ${ORANGE}` : "none",
          }}
        />
      </button>
    </div>
  );
}

function EdgeLabel({ item, side, dir, dark }) {
  const enabled = item && item.onClick && !item.disabled;
  const isRight = side === "right";
  return (
    <div style={{ height: ROW, display: "flex", alignItems: "center", justifyContent: isRight ? "flex-end" : "flex-start" }}>
      {item && (
        <div
          dir={dir}
          onClick={enabled ? item.onClick : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            flexDirection: isRight ? (dir === "rtl" ? "row" : "row-reverse") : (dir === "rtl" ? "row-reverse" : "row"),
            gap: "5px",
            cursor: enabled ? "pointer" : "default",
            opacity: item.disabled ? 0.42 : 1,
            maxWidth: "100%",
          }}
        >
          <div
            className={`nbe-edge-btn ${enabled ? "enabled" : ""}`}
            style={{
              padding: "8px 10px",
              minWidth: "120px",
              maxWidth: "136px",
              textAlign: "center",
              fontWeight: 700,
              fontSize: "12.5px",
              lineHeight: 1.25,
              borderRadius: "11px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              color: item.active ? "#ffffff" : item.danger ? "#9f1239" : dark ? "#ffffff" : DARK,
              background: item.active
                ? `linear-gradient(135deg, ${VELVET_LIGHT} 0%, ${DARK} 100%)`
                : item.danger
                  ? "linear-gradient(180deg, #fff5f5 0%, #fee2e2 100%)"
                  : dark
                    ? "rgba(255, 255, 255, 0.14)"
                    : "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(242,246,244,0.94) 100%)",
              border: item.danger
                ? "1.5px solid #dc2626"
                : item.active
                  ? `1.5px solid ${GOLD_LIGHT}`
                  : dark
                    ? "1.5px solid rgba(230, 210, 135, 0.45)"
                    : "1.5px solid rgba(0, 101, 71, 0.24)",
              boxShadow: item.active
                ? "0 6px 14px rgba(0, 0, 0, 0.24)"
                : dark
                  ? "0 4px 12px rgba(0, 0, 0, 0.18)"
                  : "0 3px 10px rgba(9, 51, 31, 0.08)",
              backdropFilter: "blur(6px)",
            }}
          >
            {item.label}
            {item.sub && (
              <div style={{ fontSize: "10px", fontWeight: 500, opacity: item.active || dark ? 0.88 : 0.72, marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {item.sub}
              </div>
            )}
          </div>
          <span
            style={{
              width: "4px",
              height: "20px",
              borderRadius: "99px",
              background: item.danger ? "#dc2626" : `linear-gradient(180deg, ${GOLD_LIGHT}, ${ORANGE})`,
              flexShrink: 0,
            }}
          />
        </div>
      )}
    </div>
  );
}

const keyBase = {
  height: "38px",
  borderRadius: "10px",
  border: "1px solid #d5dad6",
  background: "linear-gradient(180deg, #ffffff 0%, #f1f4f2 100%)",
  boxShadow: "0 3px 8px rgba(9, 51, 31, 0.08), inset 0 1px 0 #ffffff",
  fontWeight: 700,
  fontSize: "16px",
  color: DARK,
  fontFamily: '"IBM Plex Mono", monospace',
};

function Keypad({ keypad, t }) {
  const on = !!keypad;
  const press = (fn, ...a) => on && fn && fn(...a);
  const digit = (d) => (
    <button
      key={d}
      type="button"
      className="nbe-key"
      data-key={d}
      disabled={!on}
      onClick={() => press(keypad.onDigit, d)}
      style={{ ...keyBase, cursor: on ? "pointer" : "default", opacity: on ? 1 : 0.65 }}
    >
      {d}
    </button>
  );
  const action = (name, label, bg, color, borderCol, fn) => (
    <button
      key={name}
      type="button"
      className="nbe-key"
      data-key={name}
      disabled={!on}
      onClick={() => press(fn)}
      style={{
        ...keyBase,
        fontFamily: "inherit",
        fontSize: "12.5px",
        color,
        background: bg,
        border: `1px solid ${borderCol}`,
        cursor: on ? "pointer" : "default",
        opacity: on ? 1 : 0.6,
      }}
    >
      {label}
    </button>
  );
  return (
    <div
      dir="ltr"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3,58px) 14px 90px",
        gap: "7px",
        justifyContent: "center",
        padding: "10px 14px",
        borderRadius: "16px",
        background: "linear-gradient(180deg, #e7ebe8 0%, #f1f4f2 100%)",
        border: "1px solid #d2d8d4",
        boxShadow: "inset 0 2px 6px rgba(9, 51, 31, 0.07)",
      }}
    >
      {["1", "2", "3"].map(digit)}
      <span />
      {action("CANCEL", t.cancelKey, "linear-gradient(135deg, #ef4444, #b91c1c)", "#ffffff", "#dc2626", keypad && keypad.onCancel)}
      {["4", "5", "6"].map(digit)}
      <span />
      {action("CLEAR", t.clearKey, `linear-gradient(135deg, ${GOLD_LIGHT}, ${ORANGE})`, DARK, GOLD_DARK, keypad && keypad.onClear)}
      {["7", "8", "9"].map(digit)}
      <span />
      {action("ENTER", t.enterKey, `linear-gradient(135deg, ${VELVET_LIGHT}, ${DARK})`, "#ffffff", GREEN, keypad && keypad.onEnter)}
      <span /> {digit("0")} <span /> <span /> <span />
    </div>
  );
}

export default function Atm({ left = [], right = [], keypad = null, children, tone = "light", showHeader = true }) {
  const { lang, selectedAtm, setSelectedAtm } = useSessionStore();
  const [atms, setAtms] = useState(cachedAtms || []);
  const t = translations[lang] || translations.ar;
  const kp = useRef(keypad);
  kp.current = keypad;

  useEffect(() => {
    if (cachedAtms) return;
    listAtms()
      .then((data) => {
        const raw = Array.isArray(data) ? data : data?.atms ?? data?.results ?? [];
        const normalized = raw
          .map((a) => ({
            atmId: a.atm_id ?? a.atmId ?? a.id,
            name: a.branch_name ?? a.branchName ?? a.name ?? "",
          }))
          .filter((a) => a.atmId)
          .sort((a, b) => a.atmId.localeCompare(b.atmId));
        cachedAtms = normalized;
        setAtms(normalized);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const h = (e) => {
      const k = kp.current;
      if (!k || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (/^[0-9]$/.test(e.key)) k.onDigit && k.onDigit(e.key);
      else if (e.key === "Backspace") k.onClear && k.onClear();
      else if (e.key === "Enter") k.onEnter && k.onEnter();
      else if (e.key === "Escape") k.onCancel && k.onCancel();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const handleSwitchAtm = (e) => {
    const chosen = atms.find((a) => a.atmId === e.target.value);
    if (chosen) setSelectedAtm(chosen);
  };

  const L = Array.from({ length: ROWS }, (_, i) => left[i] || null);
  const R = Array.from({ length: ROWS }, (_, i) => right[i] || null);
  const dark = tone === "dark";

  return (
    <div
      dir="ltr"
      style={{
        width: "100%",
        maxWidth: "960px",
        margin: "0 auto",
        padding: "16px 20px 18px",
        borderRadius: "28px",
        background: "linear-gradient(160deg, #ffffff 0%, #f3f5f3 55%, #e5e8e4 100%)",
        boxShadow:
          "0 36px 70px -18px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.75), inset 0 1px 0 #ffffff",
        border: "1px solid #d5dbd7",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      <style>{ATM_STYLES}</style>

      {/* Top Velvet Green + Deep Orange Brand Accent */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "18%",
          right: "18%",
          height: "3px",
          borderRadius: "0 0 99px 99px",
          background: `linear-gradient(90deg, ${GREEN}, ${ORANGE}, ${GREEN})`,
        }}
      />

      {/* Top Hardware Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 6px 12px", gap: "10px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(0, 101, 71, 0.08)",
            border: "1px solid rgba(0, 101, 71, 0.18)",
            padding: "5px 12px",
            borderRadius: "999px",
          }}
        >
          <span className="nbe-led-pulse" style={{ width: "8px", height: "8px", borderRadius: "50%", background: GREEN }} />
          <span style={{ fontSize: "11px", letterSpacing: "1.3px", fontWeight: 800, color: DARK }}>
            NBE · SARS
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          <img src="/nbe-logo.svg" alt="National Bank of Egypt" style={{ height: "34px", display: "block" }} />
        </div>

        <div style={{ minWidth: "160px", display: "flex", justifyContent: "flex-end" }}>
          <select
            dir={lang === "ar" ? "rtl" : "ltr"}
            value={selectedAtm?.atmId || ""}
            onChange={handleSwitchAtm}
            aria-label="Switch ATM"
            style={{
              maxWidth: "235px",
              background: "#ffffff",
              color: DARK,
              border: "1.5px solid rgba(0, 101, 71, 0.25)",
              borderRadius: "999px",
              padding: "5px 12px",
              fontSize: "11.5px",
              fontWeight: 700,
              fontFamily: "inherit",
              cursor: "pointer",
              outline: "none",
            }}
          >
            {atms.map((a) => (
              <option key={a.atmId} value={a.atmId}>
                {a.atmId} · {formatBranchName(a.name, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Screen + SoftKeys */}
      <div style={{ display: "grid", gridTemplateColumns: "62px 1fr 62px", alignItems: "start" }}>
        <div style={{ paddingTop: "36px" }}>{L.map((it, i) => <SoftKey key={i} item={it} side="left" />)}</div>

        <div
          style={{
            height: SCREEN_H,
            boxSizing: "border-box",
            borderRadius: "18px",
            overflow: "hidden",
            border: `3.5px solid ${DARK}`,
            boxShadow: "0 16px 32px -10px rgba(9, 51, 31, 0.32), 0 0 0 1px rgba(0, 101, 71, 0.16)",
            background: dark
              ? `radial-gradient(circle at 50% 25%, ${VELVET_LIGHT} 0%, ${DARK} 75%, #051c11 100%)`
              : "linear-gradient(180deg, #FFFFFF 0%, #F5F8F6 60%, #EBF0EC 100%)",
            position: "relative",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <NbeScreenArtwork dark={dark} />

          {showHeader && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "7px 16px",
                background: `linear-gradient(90deg, ${DARK} 0%, ${GREEN} 65%, ${VELVET_LIGHT} 100%)`,
                borderBottom: `2.5px solid ${ORANGE}`,
                color: "#fff",
                fontSize: "12px",
                zIndex: 4,
              }}
            >
              <span
                style={{
                  fontFamily: '"IBM Plex Mono", monospace',
                  background: "rgba(0,0,0,0.22)",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                }}
              >
                <Clock />
              </span>
              <span style={{ fontWeight: 700 }}>{t.bankTitle}</span>
            </div>
          )}

          {/* Edge Labels Overlay */}
          <div style={{ position: "absolute", inset: "38px 0 0 0", display: "grid", gridTemplateColumns: "1fr 1fr", pointerEvents: "none", zIndex: 3 }}>
            <div style={{ pointerEvents: "auto", paddingLeft: "8px" }}>
              {L.map((it, i) => <EdgeLabel key={i} item={it} side="left" dir={t.dir} dark={dark} />)}
            </div>
            <div style={{ pointerEvents: "auto", paddingRight: "8px" }}>
              {R.map((it, i) => <EdgeLabel key={i} item={it} side="right" dir={t.dir} dark={dark} />)}
            </div>
          </div>

          {/* Center Content Area */}
          <div
            dir={t.dir}
            style={{
              position: "relative",
              zIndex: 2,
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "10px 180px",
              textAlign: "center",
              color: dark ? "#fff" : DARK,
            }}
          >
            {children}
          </div>
        </div>

        <div style={{ paddingTop: "36px" }}>{R.map((it, i) => <SoftKey key={i} item={it} side="right" />)}</div>
      </div>

      {/* Bottom Hardware Panel */}
      <div style={{ marginTop: "12px", display: "grid", gridTemplateColumns: "130px 1fr 130px", alignItems: "center", gap: "10px" }}>
        <div style={{ textAlign: "center", padding: "0 8px" }}>
          <div style={{ height: "9px", borderRadius: "999px", background: "#1c2420", border: "1px solid #cbd3ce", position: "relative" }}>
            <div style={{ position: "absolute", inset: "0 20%", height: "2px", top: "3.5px", background: "#22c55e", borderRadius: "99px" }} />
          </div>
          <div style={{ fontSize: "10px", color: CHARCOAL, marginTop: "5px", fontWeight: 700 }}>
            {t.insertCardSlot}
          </div>
        </div>

        <Keypad keypad={keypad} t={t} />

        <div style={{ textAlign: "center", padding: "0 8px" }}>
          <div style={{ height: "9px", borderRadius: "999px", background: "#1c2420", border: "1px solid #cbd3ce", position: "relative" }}>
            <div style={{ position: "absolute", inset: "0 25%", height: "2px", top: "3.5px", background: ORANGE, opacity: 0.8, borderRadius: "99px" }} />
          </div>
          <div style={{ fontSize: "10px", color: CHARCOAL, marginTop: "5px", fontWeight: 700 }}>
            {t.receiptSlot}
          </div>
        </div>
      </div>
    </div>
  );
}

export const title = { fontSize: "21px", fontWeight: 800, margin: "0 0 6px" };
export const sub = { fontSize: "13px", color: CHARCOAL, lineHeight: 1.65, margin: 0 };
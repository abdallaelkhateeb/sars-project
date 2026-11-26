import React, { useEffect, useState } from "react";
import { MapPin, ArrowRight } from "lucide-react";
import { useSessionStore } from "../store/sessionSlice";
import {
  attemptTransaction,
  getAlternatives,
  listAtms,
} from "../services/api";
import ServiceGrid from "../components/ServiceGrid";
import AmountPad from "../components/AmountPad";

const MIN_LOADING_MS = 1200;

const normalizeAtm = (raw) => ({
  id: raw.atm_id ?? raw.atmId ?? raw.id,
  branchName: raw.branch_name ?? raw.branchName ?? raw.name ?? "",
  latitude: raw.latitude ?? null,
  longitude: raw.longitude ?? null,
});

export default function SelectService() {
  const [selectedService, setSelectedService] = useState("WITHDRAWAL");
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [atms, setAtms] = useState([]);
  const [proceedMsg, setProceedMsg] = useState("");

  const {
    currentAtmId,
    currentAtmName,
    selectMachine,
    setStep,
    setRequestDetails,
    setRedirect,
  } = useSessionStore();

  useEffect(() => {
    let active = true;
    listAtms()
      .then((items) => {
        if (!active) return;
        setAtms(items.map(normalizeAtm).filter((a) => a.id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentAtm = atms.find((a) => a.id === currentAtmId);
  const displayBranch =
    currentAtmName || currentAtm?.branchName || "ماكينة الصراف الآلي";

  const handleSubmit = async () => {
    setProceedMsg("");
    setIsSubmitting(true);
    setRequestDetails(selectedService, Number(amount));

    const startTime = Date.now();

    try {
      const response = await attemptTransaction(
        selectedService,
        Number(amount),
        currentAtmId,
      );

      const elapsed = Date.now() - startTime;
      const remaining = MIN_LOADING_MS - elapsed;
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      if (response.outcome === "REDIRECT") {
        let alts = Array.isArray(response.alternatives)
          ? response.alternatives
          : [];

        if (alts.length === 0) {
          try {
            const routingRes = await getAlternatives(
              selectedService,
              Number(amount) || null,
              currentAtm?.latitude ?? 30.0444,
              currentAtm?.longitude ?? 31.2357,
              currentAtmId,
            );
            alts =
              routingRes?.alternatives ??
              routingRes?.results ??
              routingRes?.data ??
              (Array.isArray(routingRes) ? routingRes : []);
          } catch (e) {
            console.error("Fallback routing failed:", e);
          }
        }

        setRedirect(response.reason || "OFFLINE", alts);
      } else {
        useSessionStore.setState({ step: 6 });
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error("Transaction failed:", error);

      const elapsed = Date.now() - startTime;
      const remaining = MIN_LOADING_MS - elapsed;
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      setRedirect("OFFLINE", []);
    }
  };

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.96)",
        padding: "18px",
        borderRadius: "20px",
        minHeight: "440px",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        overflow: "hidden",
        boxShadow: "0 14px 34px rgba(9, 51, 31, 0.22)",
      }}
    >
      {/* قائمة التبديل السريع بين الماكينات + زرار الخريطة */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "#F7F8F6",
          border: "1px solid rgba(0, 101, 71, 0.18)",
          borderRadius: "12px",
          padding: "8px 10px",
          marginBottom: "16px",
        }}
      >
        <MapPin size={16} color="#006547" style={{ flexShrink: 0 }} />

        <select
          dir="ltr"
          value={currentAtmId}
          onChange={(e) => {
            const chosen = atms.find((a) => a.id === e.target.value);
            setProceedMsg("");
            selectMachine(e.target.value, chosen?.branchName || "");
          }}
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: "12px",
            fontWeight: "600",
            padding: "6px 8px",
            borderRadius: "8px",
            border: "1px solid rgba(0, 101, 71, 0.2)",
            background: "#fff",
            color: "#09331F",
            cursor: "pointer",
            textOverflow: "ellipsis",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          {atms.length > 0 ? (
            atms.map((a) => (
              <option key={a.id} value={a.id}>
                {a.branchName || displayBranch}
              </option>
            ))
          ) : (
            <option value={currentAtmId}>{displayBranch}</option>
          )}
        </select>

        <button
          type="button"
          onClick={() => setStep(0)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            background: "#fff",
            color: "#006547",
            border: "1px solid rgba(0, 101, 71, 0.25)",
            borderRadius: "8px",
            padding: "6px 10px",
            fontSize: "11px",
            fontWeight: "700",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <ArrowRight size={13} />
          <span>الخريطة</span>
        </button>
      </div>

      {proceedMsg && (
        <div
          style={{
            background: "rgba(0, 101, 71, 0.1)",
            border: "1px solid rgba(0, 101, 71, 0.3)",
            color: "#006547",
            fontSize: "11.5px",
            fontWeight: "600",
            padding: "8px 10px",
            borderRadius: "10px",
            marginBottom: "12px",
          }}
        >
          {proceedMsg}
        </div>
      )}

      {/* العنوان مع The Bullet */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <span
          style={{
            width: "4px",
            height: "32px",
            borderRadius: "4px",
            background: "#F89C1C",
            flexShrink: 0,
          }}
        />
        <div>
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#09331F" }}>
            اختر الخدمة
          </div>
          <div style={{ fontSize: "11.5px", color: "#64665D" }}>
            يرجى اختيار نوع العملية المطلوبة
          </div>
        </div>
      </div>

      <ServiceGrid
        selectedService={selectedService}
        onSelect={setSelectedService}
      />

      {selectedService === "WITHDRAWAL" ? (
        <AmountPad
          amount={amount}
          setAmount={setAmount}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      ) : (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          style={{
            marginTop: "auto",
            background: "#006547",
            color: "#fff",
            padding: "13px",
            borderRadius: "13px",
            border: "none",
            fontSize: "13px",
            fontWeight: "600",
            cursor: "pointer",
            opacity: isSubmitting ? 0.7 : 1,
          }}
        >
          {isSubmitting ? "جارٍ المعالجة..." : "متابعة"}
        </button>
      )}
    </div>
  );
}
import axios from "axios";
import { useSessionStore } from "../store/sessionSlice";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1",
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": import.meta.env.VITE_ATM_API_KEY || "sars-local-test-key",
  },
});

const getActiveAtmId = () =>
  useSessionStore.getState().selectedAtm?.atmId ||
  import.meta.env.VITE_ATM_ID ||
  "ATM-001";

export const listAtms = async () => {
  const response = await api.get("/atms/kiosk-directory");
  return response.data;
};

// POST /atms/{id}/transactions/attempt -> { outcome: PROCEED | REDIRECT, reason?, alternatives? }
export const attemptTransaction = async (requestedService, requestedAmount) => {
  const payload = { requestedService };
  if (requestedAmount) payload.requestedAmount = requestedAmount;
  const response = await api.post(`/atms/${getActiveAtmId()}/transactions/attempt`, payload);
  return response.data;
};

// POST /routing/alternatives -> { alternatives: [...] }
export const getAlternatives = async (requestedService, requestedAmount) => {
  const payload = { originAtmId: getActiveAtmId(), requestedService };
  if (requestedAmount) payload.requestedAmount = requestedAmount;
  const response = await api.post("/routing/alternatives", payload);
  return response.data;
};

// POST /notifications/sms. The phone number is only sent, never stored.
export const requestSms = async (phoneNumber, chosenAtmId, requestedService, requestedAmount, reason) => {
  const payload = { phoneNumber, atmId: chosenAtmId, requestedService };
  if (requestedAmount) payload.requestedAmount = requestedAmount;
  if (reason) payload.reason = reason;
  const response = await api.post("/notifications/sms", payload);
  return response.data;
};

export default api;
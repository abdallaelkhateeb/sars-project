import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": import.meta.env.VITE_ATM_API_KEY,
  },
});

export const atmId = import.meta.env.VITE_ATM_ID;

// POST /atms/{id}/transactions/attempt -> { outcome: PROCEED | REDIRECT, reason?, alternatives? }
export const attemptTransaction = async (requestedService, requestedAmount) => {
  const payload = { requestedService };
  if (requestedAmount) payload.requestedAmount = requestedAmount;
  const response = await api.post(`/atms/${atmId}/transactions/attempt`, payload);
  return response.data;
};

// POST /routing/alternatives -> { alternatives: [...] }
export const getAlternatives = async (requestedService, requestedAmount) => {
  const payload = { originAtmId: atmId, requestedService };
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

import axios from "axios";
import { useSessionStore } from "../store/sessionSlice";

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const apiKey =
  import.meta.env.VITE_ATM_API_KEY || "sars-local-test-key";

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": apiKey,
  },
});

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  if (!config.headers["X-API-Key"]) {
    config.headers["X-API-Key"] = apiKey;
  }
  return config;
});

const getActiveAtmId = (overrideId) =>
  overrideId ||
  useSessionStore.getState().currentAtmId ||
  import.meta.env.VITE_ATM_ID ||
  "ATM-001";

export const listAtms = async () => {
  const response = await api.get("/atms/kiosk-directory");
  const data = response.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

export const attemptTransaction = async (
  requestedService,
  requestedAmount,
  atmIdOverride,
) => {
  const atmId = getActiveAtmId(atmIdOverride);
  const payload = { requestedService };
  if (requestedAmount) {
    payload.requestedAmount = requestedAmount;
  }
  const response = await api.post(
    `/atms/${atmId}/transactions/attempt`,
    payload,
  );
  return response.data;
};

export const getAlternatives = async (
  requestedService,
  requestedAmount,
  latitude,
  longitude,
  atmIdOverride,
) => {
  const atmId = getActiveAtmId(atmIdOverride);
  const payload = {
    atmId,
    requestedService,
    latitude,
    longitude,
  };
  if (requestedAmount) {
    payload.requestedAmount = requestedAmount;
  }
  const response = await api.post("/routing/alternatives", payload);
  return response.data;
};

export const requestSms = async (
  phoneNumber,
  atmId,
  requestedService,
  requestedAmount = null,
) => {
  const payload = {
    atmId,
    phoneNumber,
    requestedService,
  };
  if (requestedAmount !== null && requestedAmount !== "" && Number(requestedAmount) > 0) {
    payload.requestedAmount = Number(requestedAmount);
  }
  const response = await api.post("/notifications/sms", payload);
  return response.data;
};

export const getSmsStatus = async (taskId) => {
  const response = await api.get(`/notifications/sms/${taskId}/status`);
  return response.data;
};

export default api;
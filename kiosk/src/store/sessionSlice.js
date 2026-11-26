import { create } from "zustand";

const defaultAtmId = import.meta.env.VITE_ATM_ID || "ATM-001";

const initialState = {
  step: 0, // 0: Map, 1: SelectService, 2: Checking, 3: Unavailable, 4: Alternatives, 5: SendSms
  currentAtmId: defaultAtmId,
  currentAtmName: "",
  requestedService: null,
  requestedAmount: null,
  redirectReason: null,
  alternatives: [],
  chosenAtmId: null,
  phoneNumber: null,
};

export const useSessionStore = create((set) => ({
  ...initialState,

  selectMachine: (atmId, branchName = "") =>
    set({
      currentAtmId: (atmId || defaultAtmId).trim().toUpperCase(),
      currentAtmName: branchName,
      step: 1,
    }),

  setCurrentAtmId: (atmId) =>
    set({
      currentAtmId: (atmId || defaultAtmId).trim().toUpperCase(),
    }),

  setStep: (step) => set({ step }),

  setRequestDetails: (service, amount) =>
    set({
      requestedService: service,
      requestedAmount: amount,
      step: 2,
    }),

  setRedirect: (reason, alternatives) =>
    set({
      redirectReason: reason,
      alternatives: alternatives,
      step: 3,
    }),

  setChosenAtm: (atmId) =>
    set({
      chosenAtmId: atmId,
      step: 5,
    }),

  setPhoneNumber: (phone) => set({ phoneNumber: phone }),

  resetSession: (keepCurrentAtm = true) =>
    set((state) => ({
      ...initialState,
      step: keepCurrentAtm ? 1 : 0,
      currentAtmId: keepCurrentAtm ? state.currentAtmId : defaultAtmId,
      currentAtmName: keepCurrentAtm ? state.currentAtmName : "",
    })),
}));
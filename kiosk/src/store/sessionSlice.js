import { create } from "zustand";

const initialState = {
  step: 0,
  langSelected: false,
  selectedAtm: null,
  requestedService: null,
  requestedAmount: null,
  redirectReason: null,
  alternatives: [],
  chosenAtmId: null,
  smsResult: null,
};

export const useSessionStore = create((set) => ({
  ...initialState,
  lang: "ar",

  selectLang: (lang) => set({ lang, langSelected: true }),

  toggleLang: () => set((s) => ({ lang: s.lang === "ar" ? "en" : "ar" })),

  setStep: (step) => set({ step }),

  setSelectedAtm: (atm) => set({ selectedAtm: atm, step: 1, langSelected: false }),

  setRequestDetails: (service, amount) =>
    set({ requestedService: service, requestedAmount: amount, step: 2 }),

  setRedirect: (reason, alternatives) =>
    set({ redirectReason: reason, alternatives, step: 3 }),

  setApproved: () => set({ step: 7 }),

  setChosenAtm: (atmId) => set({ chosenAtmId: atmId, step: 5 }),

  setSmsResult: (smsResult) => set({ smsResult }),

  resetSession: () => set((s) => ({ ...initialState, lang: s.lang, langSelected: true })),
}));
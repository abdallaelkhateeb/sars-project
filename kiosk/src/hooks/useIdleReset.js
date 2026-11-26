import { useEffect } from "react";
import { useSessionStore } from "../store/sessionSlice";

// Kiosk privacy: after 60s with no touch, drop back to the first screen.
export default function useIdleReset(ms = 60000) {
  useEffect(() => {
    let t;
    const arm = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (useSessionStore.getState().step !== 1) useSessionStore.getState().resetSession();
      }, ms);
    };
    const events = ["pointerdown", "keydown"];
    events.forEach((e) => window.addEventListener(e, arm));
    arm();
    return () => {
      clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, arm));
    };
  }, [ms]);
}

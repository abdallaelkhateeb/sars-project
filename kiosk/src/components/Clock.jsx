import React, { useEffect, useState } from "react";

const fmt = () =>
  new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Clock() {
  const [now, setNow] = useState(fmt());
  useEffect(() => {
    const id = setInterval(() => setNow(fmt()), 15000);
    return () => clearInterval(id);
  }, []);
  return <>{now}</>;
}

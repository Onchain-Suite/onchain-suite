import { useEffect, useState } from "react";

/** The time, re-read every few seconds while `on`, so "checked 2 min ago" stays true. */
export function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const tick = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(tick);
  }, [on]);
  return now;
}

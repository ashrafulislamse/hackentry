"use client";

import { useEffect, useState } from "react";

export function CountUp({
  to,
  duration = 900,
  suffix = "",
}: {
  to: number;
  duration?: number;
  suffix?: string;
}) {
  const [v, setV] = useState(0);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setV(Math.round(to * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);

  return (
    <span className="tabular-nums">
      {v}
      {suffix}
    </span>
  );
}

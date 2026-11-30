"use client";

/* Simulated run engine — replays the scripted mission entry by entry,
   pausing at human-approval gates. Replace with a Coasty run poller
   (getRun in lib/coasty.ts) for the live version. */

import { useCallback, useEffect, useState } from "react";
import type { TimelineEntry } from "./mission";

export function useRun(run: TimelineEntry[]) {
  const [index, setIndex] = useState(0);
  const [needsApproval, setNeedsApproval] = useState(false);

  useEffect(() => {
    if (index >= run.length || needsApproval) return;
    const entry = run[index];
    if (entry.requiresApproval) {
      const raise = setTimeout(() => setNeedsApproval(true), 550);
      return () => clearTimeout(raise);
    }
    const t = setTimeout(() => setIndex((i) => i + 1), entry.dwell);
    return () => clearTimeout(t);
  }, [index, needsApproval, run]);

  const approve = useCallback(() => {
    setNeedsApproval(false);
    setIndex((i) => i + 1);
  }, []);

  const done = index >= run.length;
  const current = run[Math.min(index, run.length - 1)];

  return { index, needsApproval, approve, done, current };
}

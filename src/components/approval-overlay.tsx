"use client";

import { motion } from "framer-motion";
import { ArrowRight, Lock, TriangleAlert } from "lucide-react";

/* The human-in-the-loop moment. Maps to the runner's "awaiting_human" status:
   the run reports status "awaiting_human", the UI raises this overlay,
   and onResume() calls POST /api/coasty/resume/[runId] to continue.

   This is NOT a fake CAPTCHA animation. It only appears when the agent
   actually pauses and requests human help. The agent is frozen
   on the runner until the user clicks resume. */

export function ApprovalOverlay({
  onResume,
  reason,
}: {
  onResume: () => void;
  reason?: string | null;
}) {
  const displayReason = reason || "The agent needs your approval before proceeding.";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="absolute inset-0 bg-canvas/75 backdrop-blur-md" />

      <motion.div
        className="relative w-full max-w-lg space-y-5 rounded-panel border border-warn/30 bg-surface-3 p-6 shadow-floating"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-card border border-warn/30 bg-warn/10">
            <TriangleAlert className="size-5 text-warn" />
          </span>
          <div>
            <h2 className="font-display text-[22px] font-semibold leading-6 text-ink-1">
              Your turn
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-warn">
              agent paused — human required
            </p>
          </div>
        </div>

        <p className="text-sm leading-6 text-ink-2">
          {displayReason}
        </p>

        <div className="rounded-card border border-line bg-canvas p-4">
          <p className="font-mono text-[11px] leading-5 text-ink-3">
            The agent has stopped and is waiting. Review the browser screenshot
            on the left — if everything looks correct, click resume and the agent
            will continue from exactly where it paused.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-ink-2">
            <Lock className="size-2.5" /> agent frozen
          </span>
          <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-ink-2">
            nothing runs while you review
          </span>
        </div>

        <button
          onClick={onResume}
          className="press w-full rounded-btn bg-ink-1 py-2.5 text-sm font-semibold text-canvas transition-colors hover:bg-ink-2"
        >
          Review & resume agent →
        </button>

        <p className="text-center font-mono text-[10px] text-ink-3">
          the agent is frozen on the runner until you resume — nothing will be typed while you review
        </p>
      </motion.div>
    </motion.div>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { Square, AlertCircle, Loader, Search, Zap } from "lucide-react";
import { ApprovalOverlay } from "@/components/approval-overlay";
import { RealBrowserPane } from "@/components/real-browser-pane";
import { RealTimeline } from "@/components/real-timeline";
import { SplitPane } from "@/components/split-pane";
import { Kbd, StatusBadge } from "@/components/ui";
import { useCoastyRun, type CoastyRunConfig } from "@/lib/use-coasty";
import { useMissionConfig } from "@/lib/mission-store";

export default function LiveReal() {
  const router = useRouter();

  // Load config reactively from localStorage (saved by the mission brief page)
  const { config: stored, ready } = useMissionConfig();
  const config: CoastyRunConfig = {
    mode: stored.mode,
    devpostEmail: stored.devpostEmail,
    devpostPassword: stored.devpostPassword,
    preferences: stored.preferences,
    maxHackathons: stored.maxHackathons,
    name: stored.name,
    github: stored.github,
    portfolio: stored.portfolio,
    resumeId: stored.resumeId,
  };

  // Only auto-start once localStorage config is loaded — otherwise the
  // default config (discover mode) gets sent to the API before the real
  // config is available, causing apply mode to run as discover.
  const { state, resume, stop } = useCoastyRun(ready, config);

  // Derived: current step from the latest timeline entry or status.
  const latestStep = state.timeline[state.timeline.length - 1];

  const isTerminal = ["succeeded", "failed", "cancelled", "timed_out"].includes(state.status);
  const isPaused = state.status === "awaiting_human" || state.awaitingHuman;
  const isProvisioning = state.status === "provisioning" || state.status === "idle";
  const isDiscover = state.mode === "discover";

  useEffect(() => {
    if (!isTerminal) return;
    // Give the polling loop time to save the result to localStorage
    // before navigating to the complete page
    const t = setTimeout(() => router.push("/mission/complete"), 4000);
    return () => clearTimeout(t);
  }, [isTerminal, router]);

  const currentAction = state.timeline.length > 0
    ? state.timeline[state.timeline.length - 1]?.label
    : isProvisioning
      ? "provisioning linux desktop vm…"
      : "agent starting…";

  // Estimate progress: ~8 steps per hackathon + 10 overhead
  const estimatedTotalSteps = Math.max(20, (stored.maxHackathons || 2) * 8 + 10);
  const progressPct = Math.min(95, Math.round((state.stepsCompleted / estimatedTotalSteps) * 100));

  // Phase detection for the progress bar
  const phase = isProvisioning
    ? { label: "provisioning", pct: 5 }
    : isTerminal
      ? { label: state.status, pct: 100 }
      : isPaused
        ? { label: "awaiting approval", pct: progressPct }
        : { label: "working", pct: progressPct };

  const statusBadge = isProvisioning ? (
    <StatusBadge tone="idle" live>Provisioning</StatusBadge>
  ) : isPaused ? (
    <StatusBadge tone="warn" live>Paused — needs you</StatusBadge>
  ) : isTerminal ? (
    state.status === "succeeded" ? (
      <StatusBadge tone="success">Complete</StatusBadge>
    ) : (
      <StatusBadge tone="danger">{state.status}</StatusBadge>
    )
  ) : (
    <StatusBadge tone="idle" live>Running</StatusBadge>
  );

  return (
    <div className="flex h-dvh flex-col gap-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface-1 px-4 py-2.5">
        <span className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${isPaused ? "bg-warn" : isTerminal ? "bg-success" : "bg-ink-1 animate-pulse-dot"}`} />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            Hackathon Hunter
          </span>
          <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] ${
            isDiscover
              ? "border-info/20 bg-info/5 text-info"
              : "border-line bg-surface-2 text-ink-2"
          }`}>
            {isDiscover ? <Search className="size-2.5" /> : <Zap className="size-2.5" />}
            {isDiscover ? "discover" : "apply"}
          </span>
        </span>

        {statusBadge}

        <span className="ml-auto font-mono text-[12px] text-ink-2 tabular-nums">
          {state.stepsCompleted} steps
        </span>

        {state.runId && (
          <span className="hidden font-mono text-[11px] text-ink-3 sm:block">
            run {state.runId.slice(0, 8)}…
          </span>
        )}

        <span className="hidden items-center gap-1.5 md:flex">
          <Kbd>esc</Kbd>
          <span className="font-mono text-[10px] text-ink-3">stop</span>
        </span>

        <button
          aria-label="Stop mission"
          onClick={() => { stop(); router.push("/"); }}
          className="rounded-input border border-line bg-surface-2 p-1.5 text-ink-3 transition-colors hover:text-danger"
        >
          <Square className="size-3.5" />
        </button>
      </header>

      {/* Error banner */}
      {state.startError && (
        <div className="flex items-center gap-3 rounded-panel border border-danger/30 bg-danger/5 px-4 py-3">
          <AlertCircle className="size-4 shrink-0 text-danger" />
          <div className="flex-1">
            <span className="font-mono text-[12px] text-danger">{state.startError}</span>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="rounded-btn border border-line bg-surface-1 px-3 py-1.5 text-[12px] text-ink-2 hover:bg-surface-2"
          >
            retry
          </button>
        </div>
      )}

      {/* Provisioning overlay */}
      {isProvisioning && !state.startError && (
        <div className="flex items-center gap-3 rounded-panel border border-line bg-surface-2 px-4 py-3">
          <Loader className="size-4 shrink-0 animate-spin-slow text-ink-1" />
          <div className="flex-1">
            <span className="font-mono text-[12px] text-ink-1">
              Coasty is provisioning a Linux desktop VM…
            </span>
            <span className="ml-2 font-mono text-[11px] text-ink-3">
              (this takes ~30s, then the agent starts automatically)
            </span>
          </div>
        </div>
      )}

      {/* Progress bar — always visible once running */}
      {!isProvisioning && (
        <div className="flex items-center gap-3 rounded-card border border-line bg-surface-1 px-4 py-2.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3 shrink-0">
            {phase.label}
          </span>
          <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-ink-1 transition-all duration-500"
              style={{ width: `${phase.pct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] text-ink-2 tabular-nums shrink-0">
            {phase.pct}%
          </span>
        </div>
      )}

      {/* Current step pill — human-readable */}
      {latestStep && (
        <div className="flex items-center gap-2 rounded-card border border-line bg-surface-1 px-4 py-2.5">
          <span className="size-1.5 rounded-full bg-ink-1 animate-pulse-dot" />
          <span className="font-mono text-[11px] text-ink-2">current step:</span>
          <span className="text-[12.5px] text-ink-1">{latestStep.label}</span>
        </div>
      )}

      <div className="min-h-0 flex-1">
        <SplitPane
          left={
            <RealBrowserPane
              runId={state.runId}
              screenshotUrl={state.screenshotUrl}
              action={latestStep?.label || currentAction}
              live={!isTerminal}
              paused={isPaused}
            />
          }
          right={<RealTimeline items={state.timeline} className="h-full" />}
        />
      </div>

      {/* Approval overlay — only appears when Coasty reports awaiting_human.
           In discover mode this shouldn't happen (agent doesn't submit forms).
           In apply mode it appears when the agent hits CAPTCHA or needs final submit approval. */}
      <AnimatePresence>
        {isPaused && (
          <ApprovalOverlay onResume={resume} reason={state.awaitingHumanReason} />
        )}
      </AnimatePresence>
    </div>
  );
}

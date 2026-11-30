"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Lock, RefreshCw, AlertCircle } from "lucide-react";

function extractUrlFromAction(action?: string): string | null {
  if (!action) return null;
  const match = action.match(/https?:\/\/[^\s)"']+/);
  return match ? match[0] : null;
}

function extractUrlFromLabel(label?: string): string | null {
  if (!label) return null;
  const match = label.match(/https?:\/\/[^\s)"']+/);
  return match ? match[0] : null;
}

/* Real browser pane — shows the actual runner browser screenshot.
   Polls /api/coasty/screenshot/[runId] every 2s and swaps the image.
   When the agent is paused (awaiting_human), the screenshot freezes.

   UI: clean chrome bar with a dynamic URL + live indicator. Screenshot
   fills the space. Current action floats at the bottom as a minimal overlay. */

export function RealBrowserPane({
  runId,
  screenshotUrl,
  live = true,
  action,
  paused = false,
}: {
  runId: string | null;
  screenshotUrl?: string | null;
  live?: boolean;
  action?: string;
  paused?: boolean;
}) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // The parent status feed is the authoritative screenshot source (it already
  // fetches it successfully). Fall back to our own polling/manual refresh.
  const displayedSrc = screenshotUrl || imgSrc;

  const urlFromAction = extractUrlFromAction(action);
  const urlFromLabel = extractUrlFromLabel(action);
  const currentUrl = urlFromAction || urlFromLabel || (runId ? `runner/runs/${runId.slice(0, 8)}` : "waiting for agent…");

  // Auto-refresh screenshot every 2s while live and not paused
  useEffect(() => {
    if (!runId || paused || !live) {
      if (refreshTimer.current) clearInterval(refreshTimer.current);
      return;
    }

    const fetchScreenshot = async () => {
      try {
        const res = await fetch(`/api/coasty/screenshot/${runId}`);
        if (!res.ok) {
          if (res.status === 404) {
            const body = await res.json().catch(() => ({}));
            // A run may exist but not have captured a screenshot yet.
            // Keep polling in that case; only stop if the run itself is gone.
            if (body.error === "run not found") {
              setError("Run not found or expired");
              if (refreshTimer.current) clearInterval(refreshTimer.current);
            }
          }
          return;
        }
        const data = await res.json();
        if (data.src) {
          setImgSrc(data.src);
          setError(null);
        }
      } catch {}
    };

    fetchScreenshot();
    refreshTimer.current = setInterval(fetchScreenshot, 2000);
    return () => {
      if (refreshTimer.current) clearInterval(refreshTimer.current);
    };
  }, [runId, paused, live]);

  const manualRefresh = async () => {
    if (!runId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/coasty/screenshot/${runId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.src) setImgSrc(data.src);
      } else if (res.status === 404) {
        const body = await res.json().catch(() => ({}));
        if (body.error === "run not found") {
          setError("Run not found or expired");
        }
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-line bg-surface-1">
      {/* Browser chrome — minimal, professional */}
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <span className="flex gap-1.5">
          <span className="size-2 rounded-full bg-surface-3" />
          <span className="size-2 rounded-full bg-surface-3" />
          <span className="size-2 rounded-full bg-surface-3" />
        </span>
        <span className="ml-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-input border border-line bg-canvas px-2.5 py-1">
          {paused ? (
            <AlertCircle className="size-2.5 shrink-0 text-warn" />
          ) : (
            <Lock className="size-2.5 shrink-0 text-success" />
          )}
          <span className="truncate font-mono text-[11px] text-ink-2">
            {currentUrl}
          </span>
        </span>
        {live && (
          <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2">
            <span
              className={`size-1.5 rounded-full ${paused ? "bg-warn" : "bg-ink-1 animate-pulse-dot"}`}
            />
            {paused ? "paused" : "live"}
          </span>
        )}
        <button
          onClick={manualRefresh}
          aria-label="Refresh screenshot"
          className="rounded-input border border-line bg-surface-2 p-1 text-ink-3 transition-colors hover:text-ink-1"
        >
          <RefreshCw className={`size-3 ${loading ? "animate-spin-slow" : ""}`} />
        </button>
      </div>

      {/* Screenshot area */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-canvas">
        {displayedSrc ? (
          <motion.img
            key={displayedSrc.slice(0, 50)}
            src={displayedSrc}
            alt="Agent browser screenshot"
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="size-8 rounded-full border-2 border-accent border-t-transparent animate-spin-slow" />
            <span className="font-mono text-[11px] text-ink-3">
              {runId ? "waiting for first screenshot…" : "starting browser on the runner…"}
            </span>
            <span className="font-mono text-[10px] text-ink-3/70">
              (~30s boot · the agent starts automatically)
            </span>
          </div>
        )}

        {/* Subtle scan line when live */}
        {!paused && live && displayedSrc && (
          <span
            className="pointer-events-none absolute inset-x-0 h-14 animate-[scan_0.6s_linear_forwards] bg-gradient-to-b from-transparent via-ink-1/5 to-transparent"
            style={{ top: "-14%" }}
          />
        )}

        {/* Current action — minimal overlay at bottom */}
        {action && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-input border border-line bg-surface-1/95 px-3 py-1.5 backdrop-blur-sm">
            <span
              className={`size-2 shrink-0 rounded-full ${
                paused ? "bg-warn" : "bg-ink-1 animate-pulse-dot"
              }`}
            />
            <span className="truncate font-mono text-[11px] text-ink-1">{action}</span>
          </div>
        )}

        {/* Paused indicator */}
        {paused && (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/40">
            <span className="font-mono text-[11px] text-warn">agent frozen — awaiting human</span>
          </div>
        )}

        {/* Error indicator */}
        {error && !displayedSrc && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-canvas/80 p-6 text-center">
            <AlertCircle className="size-6 text-danger" />
            <span className="font-mono text-[11px] text-danger">{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}

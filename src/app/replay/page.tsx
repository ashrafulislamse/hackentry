"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";

async function fetchScreenshot(runId: string, index?: number | null): Promise<string | null> {
  const qs = index != null ? `?index=${index}` : "";
  const res = await fetch(`/api/coasty/screenshot/${runId}${qs}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.src ?? null;
}
import { RealBrowserPane } from "@/components/real-browser-pane";
import { RealTimeline } from "@/components/real-timeline";
import { SplitPane } from "@/components/split-pane";
import { Kbd, StatusBadge } from "@/components/ui";
import { loadResult, type RunResult } from "@/lib/mission-store";

/* Clean raw Coasty XML from timeline labels */
function cleanLabel(raw: string): string {
  if (raw.startsWith("agent.") || raw.includes("agent.complete_subtask")) return "Finalizing task";
  if (raw.startsWith("Remember ")) {
    const m = raw.match(/Remember "([^"]+)"/);
    if (m) return m[1].slice(0, 120);
  }
  return raw.replace(/<[^>]+>/g, "").slice(0, 120);
}

export default function Replay() {
  const router = useRouter();
  const [result, setResult] = useState<RunResult | null>(null);
  const [head, setHead] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);

  useEffect(() => {
    setResult(loadResult());
  }, []);

  // Redirect if no data
  useEffect(() => {
    if (result === null) return;
    if (!result) {
      const t = setTimeout(() => router.push("/"), 3000);
      return () => clearTimeout(t);
    }
  }, [result, router]);

  // Auto-play through the timeline
  useEffect(() => {
    if (!result || !playing) return;
    if (head >= result.timeline.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setHead((h) => h + 1), 1500 / speed);
    return () => clearTimeout(t);
  }, [playing, head, speed, result]);

  // Load the screenshot for the current replay step.
  // Each timeline entry stores the screenshotIndex the agent saw at that step.
  useEffect(() => {
    if (!result) return;
    const entry = result.timeline[Math.min(head, result.timeline.length - 1)];
    if (!entry) return;
    let cancelled = false;
    fetchScreenshot(result.runId, entry.screenshotIndex).then((src) => {
      if (!cancelled) setScreenshotUrl(src);
    });
    return () => {
      cancelled = true;
    };
  }, [result, head]);

  if (result === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className="size-8 rounded-full border-2 border-ink-1 border-t-transparent animate-spin-slow" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-bold">No replay data found</h1>
        <p className="mt-2 font-mono text-[12px] text-ink-3">
          Run a mission first — the replay will appear here.
        </p>
        <Link
          href="/mission"
          className="press mt-6 rounded-btn bg-ink-1 px-5 py-2.5 text-sm font-semibold text-canvas"
        >
          Start new mission
        </Link>
      </div>
    );
  }

  // Clean timeline data for display
  const items = result.timeline.map((t) => ({ ...t, label: cleanLabel(t.label) }));
  const LAST = items.length - 1;
  const pct = LAST > 0 ? (head / LAST) * 100 : 100;
  const currentItem = items[Math.min(head, LAST)];

  const jump = (i: number) => {
    setHead(i);
    setPlaying(false);
  };

  return (
    <div className="flex h-dvh flex-col gap-3 p-3 sm:p-4">
      <header className="flex items-center gap-3 rounded-panel border border-line bg-surface-1 px-4 py-2.5">
        <Link href="/mission/complete" className="font-mono text-[11px] text-ink-3 transition-colors hover:text-ink-2">
          ← mission
        </Link>
        <span className="font-display text-[15px] font-semibold tracking-tight">Replay</span>
        <StatusBadge tone={result.status === "succeeded" ? "success" : "warn"}>
          {result.mode === "discover" ? "discover" : "apply"} · {result.runId.slice(0, 8)}
        </StatusBadge>

        <span className="ml-auto font-mono text-[12px] text-ink-2 tabular-nums">
          step {head + 1} / {items.length}
        </span>

        <div className="flex items-center gap-1 rounded-input border border-line bg-surface-2 p-0.5">
          {[1, 2, 4].map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`rounded-[4px] px-2 py-1 font-mono text-[10px] transition-colors ${
                speed === s ? "bg-ink-1 font-semibold text-canvas" : "text-ink-3 hover:text-ink-1"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>

        <button
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (head >= LAST) {
              setHead(0);
              setPlaying(true);
            } else {
              setPlaying((p) => !p);
            }
          }}
          className="rounded-input border border-line bg-surface-2 p-1.5 text-ink-1 transition-colors hover:border-line-strong"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>
      </header>

      <div className="min-h-0 flex-1">
        <SplitPane
          left={
            <RealBrowserPane
              runId={result.runId}
              screenshotUrl={screenshotUrl}
              action={currentItem?.label ?? "—"}
              live={false}
              paused={false}
            />
          }
          right={
            <RealTimeline
              items={items.slice(0, head + 1)}
              className="h-full"
            />
          }
        />
      </div>

      <div className="rounded-panel border border-line bg-surface-1 px-4 py-3">
        <div className="relative h-1.5 rounded-full bg-surface-3">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-ink-1 transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
          {items.length > 1 &&
            items.map((m, i) => {
              const p = (i / LAST) * 100;
              return (
                <button
                  key={i}
                  aria-label={m.label}
                  title={m.label}
                  onClick={() => jump(i)}
                  className={`absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-colors ${
                    i <= head
                      ? "border-ink-1 bg-ink-1"
                      : "border-ink-3 bg-surface-2 hover:border-ink-1"
                  }`}
                  style={{ left: `${p}%` }}
                />
              );
            })}
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="font-mono text-[10px] text-ink-3">
            {currentItem?.label ?? "—"}
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
            <Kbd>space</Kbd>
          </span>
        </div>
      </div>
    </div>
  );
}

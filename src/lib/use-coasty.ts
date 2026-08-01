"use client";

/* ── useCoastyRun hook ────────────────────────────────────────────
   Real Coasty polling loop. Supports two modes:
   - "discover": no credentials, agent browses + analyzes publicly
   - "apply": full registration with credentials + human approval

   Deployment fix: the start endpoint provisions a Coasty machine and
   returns a machineId immediately. The client then polls the same
   endpoint with that machineId until the VM reaches "running", at which
   point the Coasty run is created and normal status polling begins.
   This keeps every Cloudflare Pages Function call short, avoiding the
   30–50s request timeout. */

import { useCallback, useEffect, useRef, useState } from "react";
import { saveResult, clearCredsIfNeeded, parseHackathonsFromTimeline, saveDiscovered, syncDiscoveries, type MissionMode, type RunResult } from "./mission-store";

export type CoastyStatus =
  | "idle"
  | "provisioning"
  | "running"
  | "awaiting_human"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "timed_out";

export interface CoastyTimelineEntry {
  step: number;
  label: string;
  reasoning?: string;
  action?: string;
  screenshotIndex?: number;
}

export interface CoastyRunState {
  status: CoastyStatus;
  runId: string | null;
  machineId: string | null;
  mode: MissionMode;
  stepsCompleted: number;
  timeline: CoastyTimelineEntry[];
  awaitingHuman: boolean;
  awaitingHumanReason: string | null;
  result: { passed: boolean; status: string; summary?: string } | null;
  error: { code: string; message: string } | null;
  screenshotUrl: string | null;
  startError: string | null;
}

export interface CoastyRunConfig {
  mode: MissionMode;
  devpostEmail?: string;
  devpostPassword?: string;
  preferences?: string[];
  maxHackathons?: number;
  name?: string;
  github?: string;
  portfolio?: string;
  resumeId?: string | null;
}

function isTerminal(status: CoastyStatus): boolean {
  return ["succeeded", "failed", "cancelled", "timed_out"].includes(status);
}

export function useCoastyRun(autoStart = true, config: CoastyRunConfig | null = null) {
  const [state, setState] = useState<CoastyRunState>({
    status: "idle",
    runId: null,
    machineId: null,
    mode: config?.mode ?? "discover",
    stepsCompleted: 0,
    timeline: [
      {
        step: 0,
        label: "Provisioning Coasty Linux desktop VM",
        reasoning: "Booting the VM and starting the browser. This takes ~30 seconds.",
      },
    ],
    awaitingHuman: false,
    awaitingHumanReason: null,
    result: null,
    error: null,
    screenshotUrl: null,
    startError: null,
  });

  const runIdRef = useRef<string | null>(null);
  const machineIdRef = useRef<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef<number>(0);
  const configRef = useRef(config);
  const statusRef = useRef<CoastyStatus>(state.status);
  const pollRef = useRef<(id: string) => Promise<void>>(async () => {});

  configRef.current = config;
  statusRef.current = state.status;

  const runLoop = useCallback(() => {
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    if (!runIdRef.current || isTerminal(statusRef.current)) {
      if (isTerminal(statusRef.current)) runIdRef.current = null;
      return;
    }
    pollTimerRef.current = setTimeout(async () => {
      if (!runIdRef.current) return;
      await pollRef.current(runIdRef.current);
      if (!isTerminal(statusRef.current)) {
        runLoop();
      } else {
        runIdRef.current = null;
      }
    }, 2500);
  }, []);

  const poll = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/coasty/status/${id}`);

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        let message = body;
        try {
          const parsed = JSON.parse(body);
          message = parsed.error || body;
        } catch {}
        const error = res.status === 404 ? "Run not found or expired" : `Status error ${res.status}: ${message}`;
        setState((prev) => ({
          ...prev,
          status: "failed",
          startError: error,
        }));
        statusRef.current = "failed";
        return;
      }

      const raw = await res.text().catch(() => "");
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        // Ignore malformed status responses; the next poll will retry
        return;
      }

      const status: CoastyStatus =
        data.status === "queued" || data.status === "running"
          ? "running"
          : (data.status as CoastyStatus);

      const serverTimeline = (data.timeline as CoastyTimelineEntry[] | undefined) ?? [];
      const screenshot = (data.screenshot as { src: string } | null | undefined)?.src ?? null;

      setState((prev) => ({
        ...prev,
        status,
        stepsCompleted: (data.stepsCompleted as number) ?? prev.stepsCompleted,
        // Prefer server timeline; if empty, keep what we have so the panel
        // never sits blank while the VM is running.
        timeline: serverTimeline.length > 0 ? serverTimeline : prev.timeline,
        awaitingHuman: (data.awaitingHuman as boolean) ?? false,
        awaitingHumanReason: (data.awaitingHumanReason as string | null) ?? null,
        result: (data.result as { passed: boolean; status: string; summary?: string }) ?? null,
        error: (data.error as { code: string; message: string }) ?? null,
        screenshotUrl: screenshot ?? prev.screenshotUrl,
      }));

      statusRef.current = status;

      // Stop polling on terminal states + save result
      if (isTerminal(status)) {
        if (pollTimerRef.current) {
          clearTimeout(pollTimerRef.current);
          pollTimerRef.current = null;
        }
        const mode: MissionMode = (data.mode as MissionMode) ?? configRef.current?.mode ?? "discover";
        const timeline = serverTimeline;
        const discoveredHackathons = parseHackathonsFromTimeline(timeline);
        if (discoveredHackathons.length > 0) {
          saveDiscovered(discoveredHackathons);
          syncDiscoveries(discoveredHackathons).catch(() => {});
        }
        const runResult: RunResult = {
          runId: id,
          machineId: (data.machineId as string | undefined) ?? machineIdRef.current ?? "",
          mode,
          status: data.status as string,
          stepsCompleted: (data.stepsCompleted as number | undefined) ?? 0,
          result: (data.result as { passed: boolean; status: string; summary?: string } | undefined) ?? null,
          timeline,
          startedAt: startedAtRef.current,
          completedAt: Date.now(),
          discoveredHackathons,
        };
        saveResult(runResult);
        // Background sync to real database
        fetch("/api/missions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": localStorage.getItem("relayo:user-id") ?? "",
          },
          body: JSON.stringify({
            runId: id,
            mode,
            status: data.status as string,
            steps: (data.stepsCompleted as number | undefined) ?? 0,
            summary: ((data.result as { summary?: string } | undefined)?.summary) ?? "",
            timeline,
            completedAt: Date.now(),
          }),
        }).catch(() => {});
        // Clear credentials from localStorage if user chose not to remember them
        clearCredsIfNeeded();
      }
    } catch (e) {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: e instanceof Error ? e.message : "network error",
      }));
      statusRef.current = "failed";
    }
  }, []);

  pollRef.current = poll;

  const processStartResponseRef = useRef<(data: Record<string, unknown>) => Promise<void>>(async () => {});
  const continueLaunchRef = useRef<(machineId: string) => Promise<void>>(async () => {});

  const processStartResponse = useCallback(async (data: Record<string, unknown>) => {
    const cfg = configRef.current;
    const runId = data.runId as string | undefined;
    const machineId = data.machineId as string | undefined;
    const mode = (data.mode as MissionMode) ?? cfg?.mode ?? "discover";

    if (runId) {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      runIdRef.current = runId;
      if (machineId) machineIdRef.current = machineId;
      setState((prev) => ({
        ...prev,
        status: "running",
        runId,
        machineId: machineId ?? prev.machineId,
        mode,
        startError: null,
      }));
      statusRef.current = "running";
      // Seed a provisioning step so the reasoning panel isn't blank during boot.
      setState((prev) => ({
        ...prev,
        timeline: prev.timeline.length > 0 ? prev.timeline : [
          { step: 0, label: "Provisioning Coasty Linux desktop VM", reasoning: "Booting the VM and starting the browser. This takes ~30 seconds." },
        ],
      }));
      await pollRef.current(runId);
      if (!isTerminal(statusRef.current)) runLoop();
    } else if (machineId) {
      machineIdRef.current = machineId;
      setState((prev) => ({
        ...prev,
        machineId,
        status: "provisioning",
        mode,
        startError: null,
      }));
      statusRef.current = "provisioning";
      pollTimerRef.current = setTimeout(() => {
        continueLaunchRef.current(machineId);
      }, 3000);
    } else {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: (data.error as string) ?? "Invalid response from server",
      }));
      statusRef.current = "failed";
    }
  }, [runLoop]);

  const continueLaunch = useCallback(async (machineId: string) => {
    const cfg = configRef.current;
    if (!cfg || !machineId) return;
    try {
      const res = await fetch("/api/coasty/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: cfg.mode,
          devpostEmail: cfg.devpostEmail,
          devpostPassword: cfg.devpostPassword,
          preferences: cfg.preferences,
          maxHackathons: cfg.maxHackathons,
          name: cfg.name,
          github: cfg.github,
          portfolio: cfg.portfolio,
          resumeId: cfg.resumeId ?? undefined,
          machineId,
        }),
      });

      const raw = await res.text().catch(() => "");
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        setState((prev) => ({
          ...prev,
          status: "failed",
          startError: `Server error ${res.status}. The Coasty API may be unavailable or the request timed out.`,
        }));
        statusRef.current = "failed";
        return;
      }

      if (!res.ok) {
        setState((prev) => ({
          ...prev,
          status: "failed",
          startError: (data.error as string) ?? `failed to launch (status ${res.status})`,
        }));
        statusRef.current = "failed";
        return;
      }

      await processStartResponseRef.current(data);
    } catch (e) {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: e instanceof Error ? e.message : "network error",
      }));
      statusRef.current = "failed";
    }
  }, []);

  processStartResponseRef.current = processStartResponse;
  continueLaunchRef.current = continueLaunch;

  const start = useCallback(async () => {
    const cfg = configRef.current;
    if (!cfg) {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: "Missing mission configuration.",
      }));
      statusRef.current = "failed";
      return;
    }

    if (cfg.mode === "apply" && (!cfg.devpostEmail || !cfg.devpostPassword)) {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: "Apply mode requires Devpost credentials. Go back to the mission brief.",
      }));
      statusRef.current = "failed";
      return;
    }

    setState((prev) => ({
      ...prev,
      status: "provisioning",
      startError: null,
    }));
    statusRef.current = "provisioning";
    startedAtRef.current = Date.now();

    try {
      const res = await fetch("/api/coasty/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: cfg.mode,
          devpostEmail: cfg.devpostEmail,
          devpostPassword: cfg.devpostPassword,
          preferences: cfg.preferences,
          maxHackathons: cfg.maxHackathons,
          name: cfg.name,
          github: cfg.github,
          portfolio: cfg.portfolio,
          resumeId: cfg.resumeId ?? undefined,
        }),
      });

      const raw = await res.text().catch(() => "");
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        setState((prev) => ({
          ...prev,
          status: "failed",
          startError: `Server error ${res.status}. The Coasty API may be unavailable or the request timed out.`,
        }));
        statusRef.current = "failed";
        return;
      }

      if (!res.ok) {
        setState((prev) => ({
          ...prev,
          status: "failed",
          startError: (data.error as string) ?? `failed to start (status ${res.status})`,
        }));
        statusRef.current = "failed";
        return;
      }

      await processStartResponseRef.current(data);
    } catch (e) {
      setState((prev) => ({
        ...prev,
        status: "failed",
        startError: e instanceof Error ? e.message : "network error",
      }));
      statusRef.current = "failed";
    }
  }, []);

  const resume = useCallback(async () => {
    if (!runIdRef.current) return;
    try {
      await fetch(`/api/coasty/resume/${runIdRef.current}`, { method: "POST" });
      setState((prev) => ({ ...prev, awaitingHuman: false, status: "running" }));
      statusRef.current = "running";
    } catch {}
  }, []);

  const stop = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    runIdRef.current = null;
    machineIdRef.current = null;
    setState((prev) => ({ ...prev, status: "idle" }));
    statusRef.current = "idle";
  }, []);

  useEffect(() => {
    if (autoStart) start();
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, [autoStart, start]);

  return { state, start, resume, stop };
}

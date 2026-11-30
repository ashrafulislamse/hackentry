/* ── HackEntry Runner client (self-hosted browser-use on the VPS) ──
   Same logical surface as src/lib/coasty.ts. When RUNNER_URL is set the
   Pages Functions route to the VPS runner instead of Coasty.

   Runner endpoints (auth via X-Runner-Key):
     POST /runs                      -> {runId, status, mode}
     GET  /runs/{id}                 -> {status, stepsCompleted, timeline, result, error, awaitingHuman, awaitingHumanReason}
     GET  /runs/{id}/screenshot      -> {screenshot: {src, index} | null}
     POST /runs/{id}/resume          -> {ok}
     DELETE /runs/{id}               -> {ok}
     GET  /health                    -> {ok, llmSet, keySet}  (no auth)
*/

import type { CoastyTimelineEntry } from "./use-coasty";

export function runnerUrl(): string | null {
  const url = process.env.RUNNER_URL;
  return url ? url.replace(/\/$/, "") : null;
}

function headers(key: string | undefined) {
  return {
    "Content-Type": "application/json",
    "X-Runner-Key": key ?? "",
  };
}

export interface RunnerStatus {
  status: "queued" | "running" | "awaiting_human" | "succeeded" | "failed" | "stopped";
  mode: "discover" | "apply";
  stepsCompleted: number;
  timeline: CoastyTimelineEntry[];
  awaitingHuman: boolean;
  awaitingHumanReason: string | null;
  result: { passed: boolean; status: string; summary?: string } | null;
  error: { code: string; message: string } | null;
}

export async function runnerStart(
  key: string | undefined,
  body: Record<string, unknown>,
): Promise<{ runId: string; status: string; mode: string }> {
  const res = await fetch(`${runnerUrl()}/runs`, {
    method: "POST",
    headers: headers(key),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`runner start failed: ${res.status} ${err.slice(0, 200)}`);
  }
  return res.json();
}

export async function runnerStatus(key: string | undefined, runId: string): Promise<RunnerStatus | null> {
  const res = await fetch(`${runnerUrl()}/runs/${runId}`, { headers: headers(key) });
  if (!res.ok) return null;
  return res.json();
}

export async function runnerScreenshot(
  key: string | undefined,
  runId: string,
): Promise<{ src: string; index: number } | null> {
  const res = await fetch(`${runnerUrl()}/runs/${runId}/screenshot`, { headers: headers(key) });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.screenshot ?? null;
}

export async function runnerResume(key: string | undefined, runId: string): Promise<boolean> {
  const res = await fetch(`${runnerUrl()}/runs/${runId}/resume`, { method: "POST", headers: headers(key) });
  return res.ok;
}

export async function runnerStop(key: string | undefined, runId: string): Promise<boolean> {
  const res = await fetch(`${runnerUrl()}/runs/${runId}`, { method: "DELETE", headers: headers(key) });
  return res.ok;
}

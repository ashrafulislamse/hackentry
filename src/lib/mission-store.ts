"use client";

/* ── Mission store ──────────────────────────────────────────────────
   Lightweight shared store for mission configuration + run results.
   Uses localStorage so the flow survives navigation between pages. */

import { useCallback, useEffect, useState } from "react";

export type MissionMode = "discover" | "apply";

export interface MissionConfig {
  mode: MissionMode;
  name: string;
  devpostEmail: string;
  devpostPassword: string;
  github: string;
  portfolio: string;
  platforms: string[];
  preferences: string[];
  resumeName: string | null;
  resumeId: string | null;
  maxHackathons: number;
  rememberCreds: boolean;
}

export interface DiscoveredHackathon {
  name: string;
  url?: string;
  prize?: string;
  deadline?: string;
  status?: string; // "eligible" | "not eligible" | "unknown"
  reason?: string;
}

export interface RunResult {
  runId: string;
  machineId: string;
  mode: MissionMode;
  status: string;
  stepsCompleted: number;
  result: { passed: boolean; status: string; summary?: string } | null;
  timeline: Array<{
    step: number;
    label: string;
    reasoning?: string;
    action?: string;
    screenshotIndex?: number;
  }>;
  startedAt: number;
  completedAt: number | null;
  discoveredHackathons?: DiscoveredHackathon[];
}

const CONFIG_KEY = "relayo:mission-config";
const RESULT_KEY = "relayo:run-result";
const DISCOVERED_KEY = "relayo:discovered-hackathons";
const USER_ID_KEY = "relayo:user-id";
const CONFIG_VERSION_KEY = "relayo:config-version";
const CONFIG_VERSION = 3;

export const DEFAULT_CONFIG: MissionConfig = {
  mode: "discover",
  name: "Asharful",
  devpostEmail: "",
  devpostPassword: "",
  github: "ashrafulislamse",
  portfolio: "",
  platforms: ["Devpost"],
  preferences: ["AI / ML focused", "Open to all regions", "Deadline within 60 days"],
  resumeName: null,
  resumeId: null,
  maxHackathons: 2,
  rememberCreds: true,
};

export function loadConfig(): MissionConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const stored = JSON.parse(raw) as Partial<MissionConfig>;
    const storedVersion = Number(localStorage.getItem(CONFIG_VERSION_KEY)) || 1;

    // If the stored config is from an older version, re-apply defaults for
    // values that changed in this version. This keeps user edits (email,
    // github, etc.) but resets the new default maxHackathons to 2.
    if (storedVersion < CONFIG_VERSION) {
      localStorage.setItem(CONFIG_VERSION_KEY, String(CONFIG_VERSION));
      // Reset stale testing profile when migrating from versions < 3
      const resetProfile = storedVersion < 3;
      return {
        ...DEFAULT_CONFIG,
        ...stored,
        name: resetProfile ? DEFAULT_CONFIG.name : (stored.name || DEFAULT_CONFIG.name),
        github: resetProfile ? DEFAULT_CONFIG.github : (stored.github || DEFAULT_CONFIG.github),
        devpostEmail: resetProfile ? DEFAULT_CONFIG.devpostEmail : (stored.devpostEmail ?? DEFAULT_CONFIG.devpostEmail),
        devpostPassword: resetProfile ? DEFAULT_CONFIG.devpostPassword : (stored.devpostPassword ?? DEFAULT_CONFIG.devpostPassword),
        resumeName: resetProfile ? DEFAULT_CONFIG.resumeName : (stored.resumeName ?? DEFAULT_CONFIG.resumeName),
        resumeId: resetProfile ? DEFAULT_CONFIG.resumeId : (stored.resumeId ?? DEFAULT_CONFIG.resumeId),
        maxHackathons: stored.maxHackathons && stored.maxHackathons >= 1 && stored.maxHackathons <= 20 ? stored.maxHackathons : DEFAULT_CONFIG.maxHackathons,
      };
    }

    return { ...DEFAULT_CONFIG, ...stored };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(config: MissionConfig) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  localStorage.setItem(CONFIG_VERSION_KEY, String(CONFIG_VERSION));
  // Sync profile fields to the real database in the background
  syncUserProfile(config).catch(() => {});
}



export function loadResult(): RunResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESULT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* Returns undefined while loading (SSR), null if no data, RunResult if data exists.
   Used by the complete page to distinguish "still loading" from "no data". */
export function loadResultSafe(): RunResult | null | undefined {
  if (typeof window === "undefined") return undefined;
  return loadResult();
}

export function saveResult(result: RunResult) {
  if (typeof window === "undefined") return;
  localStorage.setItem(RESULT_KEY, JSON.stringify(result));
}

export function clearResult() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(RESULT_KEY);
}

/* ── User identity ───────────────────────────────────────────────
   Every browser gets a UUID. All database records are keyed by this id. */

export function getUserId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem(USER_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(USER_ID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

async function api<T>(path: string, options?: RequestInit): Promise<T | null> {
  const userId = getUserId();
  if (!userId) return null;
  try {
    const res = await fetch(path, {
      ...options,
      headers: {
        ...(options?.headers ?? {}),
        "x-user-id": userId,
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function syncUserProfile(config: MissionConfig) {
  const userId = getUserId();
  if (!userId) return;
  await api("/api/user", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: config.devpostEmail || undefined,
      github: config.github || undefined,
      portfolio: config.portfolio || undefined,
      name: config.name || undefined,
    }),
  });
}

export async function loadDiscoveriesFromDB(): Promise<DiscoveredHackathon[]> {
  const rows = await api<Array<{
    name: string;
    url?: string;
    prize?: string;
    deadline?: string;
    status?: string;
    reason?: string;
  }>>("/api/discoveries");
  if (!rows) return [];
  return rows.map((r) => ({
    name: r.name,
    url: r.url,
    prize: r.prize,
    deadline: r.deadline,
    status: r.status,
    reason: r.reason,
  }));
}

export async function syncDiscoveries(hackathons: DiscoveredHackathon[]) {
  const userId = getUserId();
  if (!userId || hackathons.length === 0) return;
  await api("/api/discoveries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discoveries: hackathons }),
  });
}

export async function clearDiscoveriesDB() {
  await api("/api/discoveries", { method: "DELETE" });
}

export async function uploadResume(file: File): Promise<{ id: string; filename: string; size: number } | null> {
  const userId = getUserId();
  if (!userId) return null;
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await fetch("/api/resume", {
      method: "POST",
      headers: { "x-user-id": userId },
      body: formData,
    });
    if (!res.ok) return null;
    return (await res.json()) as { id: string; filename: string; size: number };
  } catch {
    return null;
  }
}

export async function listResumes(): Promise<Array<{ id: string; filename: string; size: number; createdAt: number }>> {
  return (await api("/api/resume")) ?? [];
}

/* ── Discovered hackathons persistence ──────────────────────────── */

export function loadDiscovered(): DiscoveredHackathon[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DISCOVERED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveDiscovered(hackathons: DiscoveredHackathon[]) {
  if (typeof window === "undefined") return;
  try {
    const existing = loadDiscovered();
    const seen = new Set(existing.map((h) => h.name.toLowerCase()));
    const merged = [...existing];
    for (const h of hackathons) {
      if (!seen.has(h.name.toLowerCase())) {
        merged.push(h);
        seen.add(h.name.toLowerCase());
      }
    }
    localStorage.setItem(DISCOVERED_KEY, JSON.stringify(merged.slice(0, 100)));
  } catch {}
  // Sync to real database in the background
  syncDiscoveries(hackathons).catch(() => {});
}

export function clearDiscovered() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(DISCOVERED_KEY);
  clearDiscoveriesDB().catch(() => {});
}

/* Parse hackathon data from timeline reasoning text.
   The agent's output format varies, so we extract from multiple patterns:
   1. "HACKATHON N:" blocks with name, URL, prize, deadline, eligibility
   2. Click events on hackathon listing titles (fallback for name)
   3. URLs with or without scheme (auto-add https:// when missing)
   */
export function parseHackathonsFromTimeline(timeline: RunResult["timeline"]): DiscoveredHackathon[] {
  const found: DiscoveredHackathon[] = [];

  function addName(name: string, extras: Partial<DiscoveredHackathon> = {}) {
    const clean = name
      .replace(/\*+/g, "")
      .replace(/^[-*•]+\s*/, "")
      .replace(/\s+\(.*$/, "")
      .trim()
      .slice(0, 80);
    if (!clean || clean.length < 4) return;
    const key = clean.toLowerCase();
    const existing = found.find((h) => h.name.toLowerCase() === key);
    if (existing) {
      if (extras.url && !existing.url) existing.url = extras.url;
      if (extras.prize && !existing.prize) existing.prize = extras.prize;
      if (extras.deadline && !existing.deadline) existing.deadline = extras.deadline;
      if (extras.status && extras.status !== "unknown" && existing.status === "unknown") existing.status = extras.status;
      return;
    }
    found.push({ name: clean, status: "unknown", ...extras });
  }

  function normalizeUrl(raw: string): string | undefined {
    if (!raw) return undefined;
    let url = raw.trim().replace(/[;,.]$/, "");
    if (!url.includes(".") && !url.startsWith("http")) return undefined;
    if (!url.startsWith("http")) url = `https://${url}`;
    return url;
  }

  for (const t of timeline) {
    const label = t.label;
    const reasoning = t.reasoning ?? "";
    const labelLower = label.toLowerCase();
    const text = `${label} ${reasoning}`;

    // --- Strategy 1: HACKATHON N: blocks in label or reasoning (agent reports) ---
    // Only run when the text actually contains hackathon/URL patterns to avoid
    // turning unrelated click-event reasoning into fake hackathons.
    if (/HACKATHON\s*\d+|URL|devpost\.com/i.test(text)) {
      const hackathonRegex = /HACKATHON\s*\d+\s*:\s*([^]*?)(?=\nHACKATHON\s*\d+\s*:|$)/gi;
      let m;
      while ((m = hackathonRegex.exec(text)) !== null) {
        const block = m[1];
        if (!block.trim()) continue;

        const name = block.split(/[;\n]/)[0].trim().replace(/\*+/g, "");
        if (!name || name.length < 5 || /report|generated|hackathons/i.test(name)) continue;

        const urlMatch = block.match(/(?:URL[\s:]+)?((?:https?:\/\/)?(?:[a-zA-Z0-9_-]+\.)*devpost\.com\/\S*)/i)
          || block.match(/(?:URL[\s:]+)((?:https?:\/\/)?\S+)/i);
        const prizeMatch = block.match(/\$[\d,]+/i);
        const deadlineMatch = block.match(/(\w{3}\s+\d{1,2},?\s+\d{4})/i);
        const eligibleMatch = block.match(/(eligible|not eligible)/i);
        const url = urlMatch ? normalizeUrl(urlMatch[1]) : undefined;

        addName(name, {
          url,
          prize: prizeMatch ? prizeMatch[0] : undefined,
          deadline: deadlineMatch ? deadlineMatch[1] : undefined,
          status: eligibleMatch
            ? eligibleMatch[1].toLowerCase() === "eligible" ? "eligible" : "not eligible"
            : "unknown",
        });
      }

      // --- Strategy 2: Generic "Name; URL: ..." blocks inside reports ---
      const genericBlocks = text.split(/(?:^|\n)\s*[-*•]\s*/);
      for (const block of genericBlocks) {
        if (!block.includes("URL")) continue;
        let name = block.split(/[;\n]/)[0].trim().replace(/\*+/g, "");
        name = name.replace(/^(?:Remember\s+)?HACKATHON\s*\d+\s*:\s*/, "").trim();
        if (!name || name.length < 5 || /report|generated|hackathons|url/i.test(name)) continue;
        const urlMatch = block.match(/URL[\s:]+((?:https?:\/\/)?\S+)/i);
        const prizeMatch = block.match(/\$[\d,]+/i);
        const deadlineMatch = block.match(/(\w{3}\s+\d{1,2},?\s+\d{4})/i);
        addName(name, {
          url: urlMatch ? normalizeUrl(urlMatch[1]) : undefined,
          prize: prizeMatch ? prizeMatch[0] : undefined,
          deadline: deadlineMatch ? deadlineMatch[1] : undefined,
        });
      }
    }

    // --- Strategy 3: Click events on hackathon listings (fallback) ---
    if (labelLower.includes("click") && labelLower.includes("hackathon")) {
      const clickMatch = label.match(/['"]([^'"]+)['"]\s*hackathon/i) || label.match(/Click the\s+['"]?([^'"]+)['"]?\s*hackathon/i);
      if (clickMatch) {
        addName(clickMatch[1].trim());
      }
    }
  }

  return found;
}

/* Clear credentials from localStorage when rememberCreds is false.
   Called after a run completes. */
export function clearCredsIfNeeded() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return;
    const config: MissionConfig = JSON.parse(raw);
    if (!config.rememberCreds) {
      config.devpostEmail = "";
      config.devpostPassword = "";
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    }
  } catch {}
}

/* React hook for reading/writing the config with reactivity.
   `ready` is false until the config has been loaded from localStorage. */
export function useMissionConfig() {
  const [config, setConfig] = useState<MissionConfig>(DEFAULT_CONFIG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setConfig(loadConfig());
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<MissionConfig>) => {
    const next = { ...loadConfig(), ...patch };
    saveConfig(next);
    setConfig(next);
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(CONFIG_KEY);
    setConfig(DEFAULT_CONFIG);
  }, []);

  return { config, update, reset, ready };
}

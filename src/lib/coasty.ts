/* ── Coasty API client ─────────────────────────────────────────────
   Real wrapper around https://coasty.ai/v1 endpoints.
   Key lives in .env (COASTY_API_KEY), server-side only. */

export const COASTY_BASE = "https://coasty.ai/v1";
const COASTY_TIMEOUT_MS = 15000;

function headers() {
  return {
    "X-API-Key": process.env.COASTY_API_KEY ?? "",
    "Content-Type": "application/json",
  };
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = COASTY_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/* ── Machines ── */

export async function provisionMachine(displayName = "hackentry-hackathon-hunter") {
  const res = await fetchWithTimeout(`${COASTY_BASE}/machines`, {
    method: "POST",
    headers: { ...headers(), "Idempotency-Key": `hackentry-${Date.now()}` },
    body: JSON.stringify({
      display_name: displayName,
      os_type: "linux",
      desktop_enabled: true,
      ttl_minutes: 30, // auto-destroy after 30 min as safety net
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`provision failed: ${res.status} ${JSON.stringify(err).slice(0, 200)}`);
  }
  const data = await res.json();
  return data.machine as {
    id: string;
    status: string;
    public_ip?: string | null;
  };
}

export async function getMachine(machineId: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/machines/${machineId}`, {
    headers: headers(),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.machine as { id: string; status: string; public_ip?: string | null };
}

export async function destroyMachine(machineId: string) {
  try {
    await fetchWithTimeout(`${COASTY_BASE}/machines/${machineId}`, {
      method: "DELETE",
      headers: headers(),
    });
  } catch {}
}

/* ── Runs (autonomous agent on a machine) ── */

export const HACKATHON_HUNTER_TASK = `You are the Hackathon Hunter, an AI employee for HackEntry. Your mission:

1. Open a browser and navigate to https://devpost.com/hackathons
2. In the search bar, type "AI" and press Enter
3. Read the search results. Identify the first 3 open hackathons. For each, note: name, prize amount, and deadline.
4. Navigate to https://httpbin.org/forms/post — this is a test registration form.
5. Fill in the form fields:
   - custname: Ashraf Rahman
   - custtel: 555-123-4567
   - custemail: ashraf@hackentry.dev
   - delivery: 12:00
   - comments: AI agents track
6. Before clicking the Submit button, STOP and request human approval. Do NOT submit until a human approves.
7. After the human approves and resumes you, click the Submit button.
8. Read the response page and report what you see.

Important rules:
- Be precise. Click the visual center of elements.
- Clear each field before typing.
- If a page is slow to load, wait for it.
- When you need human help, signal it clearly.`;

export async function createRun(machineId: string, task: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/runs`, {
    method: "POST",
    headers: { ...headers(), "Idempotency-Key": `hackentry-run-${Date.now()}` },
    body: JSON.stringify({
      machine_id: machineId,
      task,
      cua_version: "v5",
      max_steps: 200,
      on_awaiting_human: "pause",
      awaiting_human_timeout_seconds: 600,
      instructions:
        "You are operating a real browser on a Linux desktop. Be careful and precise. " +
        "When you encounter a step that requires human judgment (like a final submission), " +
        "request human assistance rather than proceeding on your own.",
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`createRun failed: ${res.status} ${JSON.stringify(err).slice(0, 300)}`);
  }
  return (await res.json()) as {
    id: string;
    status: string;
    machine_id: string;
    task: string;
  };
}

export async function getRun(runId: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/runs/${runId}`, {
    headers: headers(),
  });
  if (!res.ok) return null;
  return (await res.json()) as {
    id: string;
    status: "queued" | "running" | "awaiting_human" | "succeeded" | "failed" | "cancelled" | "timed_out";
    steps_completed: number;
    machine_id: string;
    task: string;
    result: { passed: boolean; status: string; summary?: string } | null;
    error: { code: string; message: string } | null;
    awaiting_human_reason: string | null;
  };
}

export async function getRunLog(runId: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/runs/${runId}/log?limit=200`, {
    headers: headers(),
  });
  if (!res.ok) return { data: [], lifecycle: [] };
  return (await res.json()) as {
    data: Array<{
      step: number;
      analysis: string | null;
      next_action: string | null;
      grounded_action: string | null;
      actions: Array<{ tool: string; args: Record<string, unknown>; ok: boolean | null }>;
      screenshot_index: number | null;
    }>;
    lifecycle: Array<{ seq: number; type: string; data: Record<string, unknown> }>;
  };
}

export async function getRunScreenshots(runId: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/runs/${runId}/screenshots?limit=1`, {
    headers: headers(),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.data as Array<{
    index: number;
    width: number;
    height: number;
    size_bytes: number;
  }>;
}

export async function getRunScreenshot(runId: string, index: number) {
  // after_index is inclusive on Coasty (>=), so request the exact index.
  const res = await fetchWithTimeout(
    `${COASTY_BASE}/runs/${runId}/screenshots?include_image=true&after_index=${index}&limit=1`,
    { headers: headers() },
  );
  if (!res.ok) return null;
  const data = await res.json();
  const frame = data.data?.[0];
  if (!frame?.image_b64) return null;
  return {
    image_b64: frame.image_b64 as string,
    mime_type: frame.mime_type as string,
    width: frame.width as number,
    height: frame.height as number,
    index: frame.index as number,
  };
}

export async function getLatestScreenshotIndex(runId: string): Promise<number | null> {
  let after = 0;
  let lastIndex: number | null = null;
  let hasMore = true;
  for (let page = 0; page < 10 && hasMore; page++) {
    const res = await fetchWithTimeout(
      `${COASTY_BASE}/runs/${runId}/screenshots?after_index=${after}&limit=200`,
      { headers: headers() },
    );
    if (!res.ok) return lastIndex;
    const data = await res.json();
    const frames = (data.data ?? []) as Array<{ index: number }>;
    if (!frames.length) break;
    lastIndex = frames[frames.length - 1].index;
    hasMore = !!data.has_more;
    after = lastIndex + 1;
  }
  return lastIndex;
}

/* Fetch the latest screenshot by finding the max index first, then fetching that
   frame. Coasty's after_index is inclusive, so after_index=0 returns the oldest
   frame, not the newest. */
export async function getRunLatestScreenshot(runId: string) {
  const idx = await getLatestScreenshotIndex(runId);
  if (idx == null) return null;
  return getRunScreenshot(runId, idx);
}

/* Fetch the latest screenshot that was captured during a real browser action.
   Coasty returns full-desktop frames, so the absolute latest frame may be
   just the desktop wallpaper after the agent closes the browser during the
   "Finalizing task" step. This walks back through the timeline and returns the
   screenshot from the last meaningful step instead. */
export async function getRunLatestMeaningfulScreenshot(
  runId: string,
  timeline: Array<{ screenshotIndex?: number | null; label?: string; action?: string }>,
) {
  const latest = await getRunLatestScreenshot(runId);
  if (!latest) return null;

  for (let i = timeline.length - 1; i >= 0; i--) {
    const entry = timeline[i];
    const idx = entry.screenshotIndex;
    if (idx == null) continue;
    if (entry.label === "Finalizing task") continue;
    if (entry.action?.startsWith("agent.")) continue;

    if (idx === latest.index) return latest;

    const meaningful = await getRunScreenshot(runId, idx);
    if (meaningful) return meaningful;
  }

  return latest;
}

export async function resumeRun(runId: string) {
  const res = await fetchWithTimeout(`${COASTY_BASE}/runs/${runId}/resume`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ note: "Human approved. Continue and submit." }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`resume failed: ${res.status} ${JSON.stringify(err).slice(0, 200)}`);
  }
  return (await res.json()) as { id: string; status: string };
}

export async function cancelRun(runId: string) {
  try {
    await fetchWithTimeout(`${COASTY_BASE}/runs/${runId}/cancel`, {
      method: "POST",
      headers: headers(),
    });
  } catch {}
}

/* ── Credential sanitization ───────────────────────────────────────
   The agent's task prompt contains the Devpost email/password, so the
   Coasty log/analysis can accidentally echo them. We extract the exact
   values from the task and redact them from anything streamed to the UI. */

export function extractCredentials(task: string): { email: string | null; password: string | null } {
  const email = task.match(/Enter the email:\s*([^\n]+)/)?.[1]?.trim() ?? null;
  const password = task.match(/Enter the password:\s*([^\n]+)/)?.[1]?.trim() ?? null;
  return { email, password };
}

export function redactCredentials(
  text: string,
  email: string | null,
  password: string | null,
): string {
  if (!text) return text;
  let out = text;
  if (password) {
    const esc = password.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(esc, "g"), "******");
  }
  if (email) {
    const esc = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(esc, "g"), "[email]");
  }
  // Fallback for JSON-style password fields and stray emails.
  out = out.replace(/"password"\s*:\s*"[^"]+"/gi, '"password":"******"');
  out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]");
  return out;
}

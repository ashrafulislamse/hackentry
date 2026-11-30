import {
  extractCredentials,
  getRun,
  getRunLog,
  getRunLatestMeaningfulScreenshot,
  redactCredentials,
} from "../../../../src/lib/coasty";
import { runnerScreenshot, runnerStatus, runnerUrl } from "../../../../src/lib/runner";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function cleanSummary(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  let text = raw.replace(/<cua-section[^>]*>/g, "").replace(/<\/cua-section>/g, "");
  const analysisMatch = raw.match(/type="analysis">([\s\S]*?)<\/cua-section>/);
  const nextActionMatch = raw.match(/type="next-action">([\s\S]*?)<\/cua-section>/);
  if (analysisMatch || nextActionMatch) {
    const parts: string[] = [];
    if (analysisMatch) parts.push(analysisMatch[1].trim());
    if (nextActionMatch) parts.push(`→ ${nextActionMatch[1].trim()}`);
    text = parts.join("\n");
  }
  text = text.replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return text.slice(0, 500) || undefined;
}

function cleanLabel(raw: string): string {
  if (!raw) return "Working";
  if (raw.startsWith("agent.") || raw.includes("agent.complete_subtask")) return "Finalizing task";
  if (raw.startsWith("Remember ")) {
    const match = raw.match(/Remember "([^"]+)"/);
    if (match) return match[1].slice(0, 120);
  }
  if (/^\d+\.\s*complete subtask/i.test(raw)) return "Finalizing task";
  return raw.slice(0, 120);
}

function deriveActionFromLog(log: Awaited<ReturnType<typeof getRunLog>>, runStatus: string): string | undefined {
  if (!log.data.length) return undefined;
  const last = log.data[log.data.length - 1];
  if (last.grounded_action) return last.grounded_action;
  if (last.next_action) return last.next_action;
  if (last.analysis) return last.analysis.slice(0, 120);
  return undefined;
}

function syntheticCurrentAction(status: string, mode: string, stepsCompleted: number): string {
  if (status === "queued") return "Queued — waiting for VM";
  if (status === "provisioning" || status === "idle") return "Provisioning Linux desktop VM";
  if (status === "awaiting_human") return "Paused — awaiting human approval";
  if (status === "succeeded") return "Mission complete";
  if (status === "failed") return "Mission failed";
  if (stepsCompleted === 0) return "Agent starting";
  if (mode === "apply" && stepsCompleted <= 3) return "Logging into Devpost";
  if (mode === "apply" && stepsCompleted <= 6) return "Searching for hackathons";
  if (stepsCompleted <= 4) return "Navigating to Devpost";
  return `Working on step ${stepsCompleted}`;
}

export const onRequestGet = async (context: {
  request: Request;
  env: { COASTY_API_KEY?: string; RUNNER_KEY?: string };
  params: { runId: string };
}) => {
  if (context.env.COASTY_API_KEY) {
    (process.env as Record<string, string>).COASTY_API_KEY = context.env.COASTY_API_KEY;
  }

  const { runId } = context.params;

  // Runner-backed run (self-hosted browser-use on the VPS)
  const runnerKey = context.env.RUNNER_KEY;
  if (runnerUrl() && runId.startsWith("runner:")) {
    const id = runId.slice("runner:".length);
    const s = await runnerStatus(runnerKey, id);
    if (!s) return jsonResponse({ error: "run not found" }, 404);
    // "stopped" isn't in the UI's terminal-status list — surface it as "cancelled"
    // so the client stops polling. Screenshot rides along in the status response
    // (same shape the Coasty branch returns), so the live-view panel updates.
    let screenshot: { src: string; index: number } | null = null;
    try {
      screenshot = await runnerScreenshot(runnerKey, id);
    } catch {
      screenshot = null;
    }
    return jsonResponse({
      status: s.status === "stopped" ? "cancelled" : s.status,
      mode: s.mode,
      stepsCompleted: s.stepsCompleted,
      timeline: s.timeline,
      awaitingHuman: s.awaitingHuman,
      awaitingHumanReason: s.awaitingHumanReason,
      result: s.result,
      error: s.error,
      screenshot,
    });
  }

  try {
    const run = await getRun(runId);
    if (!run) return jsonResponse({ error: "run not found" }, 404);

    const log = await getRunLog(runId);
    const { email, password } = extractCredentials(run.task ?? "");

    const mode = run.task?.toLowerCase().includes("log into devpost") ? "apply" : "discover";

    let timeline = log.data.map((step) => {
      const action = step.actions?.[0];
      const rawLabel = step.next_action ?? step.grounded_action ?? step.analysis?.slice(0, 80) ?? `step ${step.step}`;
      const rawReasoning = step.analysis?.slice(0, 220) ?? undefined;

      const safeLabel = cleanLabel(redactCredentials(rawLabel, email, password));
      const safeReasoning = rawReasoning ? redactCredentials(rawReasoning, email, password) : undefined;

      const safeAction = action
        ? redactCredentials(
            `${action.tool}(${Object.entries(action.args)
              .map(([k, v]) => {
                const val = JSON.stringify(v).slice(0, 40);
                if (/password|passwd|secret|token/i.test(k)) return `${k}="******"`;
                if (/email|mail/i.test(k)) return `${k}="[email]"`;
                return `${k}=${val}`;
              })
              .join(", ")})`,
            email,
            password,
          )
        : undefined;

      return {
        step: step.step,
        label: safeLabel,
        reasoning: safeReasoning,
        action: safeAction,
        screenshotIndex: step.screenshot_index,
      };
    });

    // Prefer the screenshot from the last real browser step. Coasty returns
    // full-desktop frames, so the absolute latest frame may just be the desktop
    // wallpaper after the agent closes the browser during finalization.
    const screenshot = await getRunLatestMeaningfulScreenshot(runId, timeline);

    // If Coasty hasn't written any log entries yet, show a synthetic step so the
    // reasoning panel never sits empty while the screenshot is already updating.
    if (timeline.length === 0) {
      const actionText = deriveActionFromLog(log, run.status) || syntheticCurrentAction(run.status, mode, run.steps_completed);
      timeline = [
        {
          step: run.steps_completed,
          label: cleanLabel(actionText),
          reasoning: `Coasty VM status: ${run.status}. ${actionText}.`,
          action: undefined,
          screenshotIndex: screenshot?.index ?? null,
        },
      ];
    }

    const result = run.result
      ? { ...run.result, summary: redactCredentials(cleanSummary(run.result.summary) ?? "", email, password) }
      : null;

    return jsonResponse({
      runId: run.id,
      status: run.status,
      stepsCompleted: run.steps_completed,
      awaitingHuman: run.status === "awaiting_human",
      awaitingHumanReason: run.awaiting_human_reason
        ? redactCredentials(run.awaiting_human_reason, email, password)
        : null,
      result,
      error: run.error,
      timeline,
      lifecycle: log.lifecycle,
      screenshot: screenshot
        ? {
            src: `data:${screenshot.mime_type};base64,${screenshot.image_b64}`,
            width: screenshot.width,
            height: screenshot.height,
            index: screenshot.index,
          }
        : null,
      mode,
    });
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : "unknown error" }, 500);
  }
};

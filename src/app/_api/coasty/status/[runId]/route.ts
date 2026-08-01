import { NextResponse } from "next/server";
import {
  extractCredentials,
  getRun,
  getRunLog,
  getRunLatestMeaningfulScreenshot,
  redactCredentials,
} from "@/lib/coasty";

/* Clean raw Coasty agent output — strips <cua-section> XML tags and
   extracts readable text from the agent's reasoning chain. */
function cleanSummary(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  // Strip all <cua-section ...>...</cua-section> wrapper tags but keep inner text
  let text = raw.replace(/<cua-section[^>]*>/g, "").replace(/<\/cua-section>/g, "");
  // Extract just the analysis + next-action content (the useful parts)
  const analysisMatch = raw.match(/type="analysis">([\s\S]*?)<\/cua-section>/);
  const nextActionMatch = raw.match(/type="next-action">([\s\S]*?)<\/cua-section>/);
  if (analysisMatch || nextActionMatch) {
    const parts: string[] = [];
    if (analysisMatch) parts.push(analysisMatch[1].trim());
    if (nextActionMatch) parts.push(`→ ${nextActionMatch[1].trim()}`);
    text = parts.join("\n");
  }
  // Clean up any remaining tags, excessive whitespace
  text = text.replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return text.slice(0, 500) || undefined;
}

/* Clean timeline labels — remove raw agent commands like agent.done(),
   agent.complete_subtask(), and other internal Coasty noise. */
function cleanLabel(raw: string): string {
  // Filter out internal agent commands that aren't real actions
  if (raw.startsWith("agent.") || raw.includes("agent.complete_subtask")) {
    return "Finalizing task";
  }
  // Remove "Remember " prefix — just show what was remembered
  if (raw.startsWith("Remember ")) {
    const match = raw.match(/Remember "([^"]+)"/);
    if (match) return match[1].slice(0, 120);
  }
  // Remove "complete subtask" noise
  if (/^\d+\.\s*complete subtask/i.test(raw)) {
    return "Finalizing task";
  }
  return raw.slice(0, 120);
}

/* GET /api/coasty/status/[runId]
   Returns the run state + recent log steps mapped to timeline entries. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;

  const run = await getRun(runId);
  if (!run) {
    return NextResponse.json({ error: "run not found" }, { status: 404 });
  }

  const log = await getRunLog(runId);
  const { email, password } = extractCredentials(run.task ?? "");

  // Map Coasty log steps → timeline entries for the UI
  const timeline = log.data.map((step) => {
    const action = step.actions?.[0];
    const rawLabel =
      step.next_action ?? step.grounded_action ?? step.analysis?.slice(0, 80) ?? `step ${step.step}`;

    const safeLabel = cleanLabel(redactCredentials(rawLabel, email, password));
    const rawReasoning = step.analysis?.slice(0, 200) ?? undefined;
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

  // Prefer the screenshot from the last real browser step, not the desktop
  // wallpaper that Coasty often returns once the agent starts finalizing.
  const screenshot = await getRunLatestMeaningfulScreenshot(runId, timeline);

  // Clean the summary if present
  const result = run.result
    ? {
        ...run.result,
        summary: redactCredentials(cleanSummary(run.result.summary) ?? "", email, password),
      }
    : null;

  return NextResponse.json({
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
  });
}

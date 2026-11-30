import { resumeRun } from "../../../../src/lib/coasty";
import { runnerResume, runnerUrl } from "../../../../src/lib/runner";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const onRequestPost = async (context: {
  request: Request;
  env: { COASTY_API_KEY?: string; RUNNER_KEY?: string };
  params: { runId: string };
}) => {
  if (context.env.COASTY_API_KEY) {
    (process.env as Record<string, string>).COASTY_API_KEY = context.env.COASTY_API_KEY;
  }

  const { runId } = context.params;

  // Runner-backed run (self-hosted browser-use on the VPS)
  if (runnerUrl() && runId.startsWith("runner:")) {
    const ok = await runnerResume(context.env.RUNNER_KEY, runId.slice("runner:".length));
    if (!ok) return jsonResponse({ error: "resume failed" }, 502);
    return jsonResponse({ ok: true, status: "running" });
  }

  try {
    const result = await resumeRun(runId);
    return jsonResponse(result);
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : "resume failed" }, 500);
  }
};

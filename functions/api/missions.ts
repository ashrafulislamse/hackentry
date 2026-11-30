import { Env, listMissions, saveMission } from "../lib/db";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  try {
    const userId = context.request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400);
    const rows = await listMissions(context.env.DB, userId);
    return jsonResponse(rows);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const userId = context.request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400);
    const body = (await context.request.json()) as Record<string, unknown>;
    const id = await saveMission(context.env.DB, userId, {
      run_id: body.runId ? String(body.runId) : null,
      mode: body.mode === "apply" ? "apply" : "discover",
      status: body.status ? String(body.status) : null,
      steps: typeof body.steps === "number" ? body.steps : null,
      summary: body.summary ? String(body.summary) : null,
      timeline: body.timeline ? String(body.timeline) : null,
      completed_at: typeof body.completedAt === "number" ? body.completedAt : null,
    });
    return jsonResponse({ id });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

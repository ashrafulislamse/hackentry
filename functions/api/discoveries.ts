import { clearDiscoveries, DiscoveryRow, Env, listDiscoveries, saveDiscoveries } from "../lib/db";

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
    const rows = await listDiscoveries(context.env.DB, userId);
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
    const body = (await context.request.json()) as { discoveries?: Array<Partial<DiscoveryRow>> };
    const discoveries = Array.isArray(body.discoveries) ? body.discoveries : [];
    await saveDiscoveries(
      context.env.DB,
      userId,
      discoveries.map((d) => ({
        name: d.name || "",
        url: d.url || null,
        prize: d.prize || null,
        deadline: d.deadline || null,
        status: d.status || null,
        reason: d.reason || null,
      })),
    );
    return jsonResponse({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  try {
    const userId = context.request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400);
    await clearDiscoveries(context.env.DB, userId);
    return jsonResponse({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

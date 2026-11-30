import { Env, getOrCreateUser, updateUser } from "../lib/db";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400);
    const user = await getOrCreateUser(env.DB, userId);
    return jsonResponse(user);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400);
    const body = (await request.json()) as Record<string, string>;
    await updateUser(env.DB, userId, {
      email: body.email,
      github: body.github,
      portfolio: body.portfolio,
    });
    return jsonResponse({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500);
  }
};

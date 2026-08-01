import { Env, getResume, getResumeById, getResumeBuffer, listResumes, saveResume } from "../lib/db";

function jsonResponse(body: unknown, status = 200, request?: Request) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (request) {
    const origin = request.headers.get("origin") || "*";
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, x-user-id";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export const onRequestOptions = async (context: { request: Request }) => {
  const origin = context.request.headers.get("origin") || "*";
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-user-id",
      "Access-Control-Max-Age": "86400",
    },
  });
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400, request);

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return jsonResponse({ error: "missing file" }, 400, request);

    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > 6 * 1024 * 1024) {
      return jsonResponse({ error: "file too large" }, 413, request);
    }

    const row = await saveResume(env.DB, env, userId, file.name, bytes);
    const url = `${new URL(request.url).origin}/api/resume?id=${encodeURIComponent(row.id)}`;
    return jsonResponse({ ...row, url }, 200, request);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500, request);
  }
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  try {
    const userId = request.headers.get("x-user-id");
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
      if (!userId) return jsonResponse({ error: "missing x-user-id header" }, 400, request);
      const rows = await listResumes(env.DB, userId);
      return jsonResponse(rows, 200, request);
    }

    const row = userId ? await getResume(env.DB, id, userId) : await getResumeById(env.DB, id);
    if (!row) return jsonResponse({ error: "not found" }, 404, request);

    const buffer = await getResumeBuffer(env, row);
    if (!buffer) return jsonResponse({ error: "file missing from storage" }, 500, request);

    const origin = request.headers.get("origin") || "*";
    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${row.filename}"`,
        "Access-Control-Allow-Origin": origin,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return jsonResponse({ error: message }, 500, request);
  }
};

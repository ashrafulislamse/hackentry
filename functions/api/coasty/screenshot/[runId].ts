import { getRun, getRunLatestScreenshot, getRunScreenshot } from "../../../../src/lib/coasty";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const onRequestGet = async (context: {
  request: Request;
  env: { COASTY_API_KEY?: string };
  params: { runId: string };
}) => {
  if (context.env.COASTY_API_KEY) {
    (process.env as Record<string, string>).COASTY_API_KEY = context.env.COASTY_API_KEY;
  }

  const { runId } = context.params;

  try {
    const run = await getRun(runId);
    if (!run) return jsonResponse({ error: "run not found" }, 404);

    const url = new URL(context.request.url);
    const indexParam = url.searchParams.get("index");
    const screenshot = indexParam
      ? await getRunScreenshot(runId, parseInt(indexParam, 10))
      : await getRunLatestScreenshot(runId);
    if (!screenshot) return jsonResponse({ error: "no screenshot available yet" }, 404);

    return jsonResponse({
      src: `data:${screenshot.mime_type};base64,${screenshot.image_b64}`,
      width: screenshot.width,
      height: screenshot.height,
      index: screenshot.index,
    });
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : "unknown error" }, 500);
  }
};

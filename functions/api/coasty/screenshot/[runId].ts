import { getRunLatestMeaningfulScreenshot } from "../../../../src/lib/coasty";
import { runnerScreenshot, runnerUrl } from "../../../../src/lib/runner";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/* Latest frame for a run. Runner-backed runs (runId prefixed "runner:") hit
   the self-hosted browser-use runner on the VPS; everything else falls
   through to the Coasty API. The main UI polls /status (which embeds the
   frame); this endpoint is the standalone equivalent for API parity. */
export const onRequestGet = async (context: {
  request: Request;
  env: { COASTY_API_KEY?: string; RUNNER_KEY?: string };
  params: { runId: string };
}) => {
  if (context.env.COASTY_API_KEY) {
    (process.env as Record<string, string>).COASTY_API_KEY = context.env.COASTY_API_KEY;
  }

  const { runId } = context.params;
  const runnerKey = context.env.RUNNER_KEY;

  if (runnerUrl() && runId.startsWith("runner:")) {
    try {
      const shot = await runnerScreenshot(runnerKey, runId.slice("runner:".length));
      if (!shot) return jsonResponse({ screenshot: null });
      return jsonResponse({ screenshot: { src: shot.src, index: shot.index } });
    } catch (e) {
      return jsonResponse({ error: e instanceof Error ? e.message : "runner unreachable" }, 502);
    }
  }

  try {
    const screenshot = await getRunLatestMeaningfulScreenshot(runId, []);
    if (!screenshot) return jsonResponse({ screenshot: null });
    return jsonResponse({
      screenshot: {
        src: `data:${screenshot.mime_type};base64,${screenshot.image_b64}`,
        width: screenshot.width,
        height: screenshot.height,
        index: screenshot.index,
      },
    });
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : "unknown error" }, 500);
  }
};

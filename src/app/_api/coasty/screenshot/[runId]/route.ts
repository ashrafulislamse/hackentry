import { NextResponse } from "next/server";
import { getRun, getRunLatestScreenshot, getRunScreenshot } from "@/lib/coasty";

/* GET /api/coasty/screenshot/[runId]
   Returns the latest screenshot as a base64 image (JPEG).
   The browser pane loads this as <img src="..."> and refreshes it. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;

  const run = await getRun(runId);
  if (!run) {
    return NextResponse.json({ error: "run not found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const indexParam = url.searchParams.get("index");
  const screenshot = indexParam
    ? await getRunScreenshot(runId, parseInt(indexParam, 10))
    : await getRunLatestScreenshot(runId);

  if (!screenshot) {
    return NextResponse.json(
      { error: "no screenshot available yet" },
      { status: 404 },
    );
  }

  // Return as a data URI so the <img> can render it directly
  return NextResponse.json({
    src: `data:${screenshot.mime_type};base64,${screenshot.image_b64}`,
    width: screenshot.width,
    height: screenshot.height,
    index: screenshot.index,
  });
}

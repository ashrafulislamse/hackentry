import { NextResponse } from "next/server";
import { getRun, getRunLatestScreenshot } from "@/lib/coasty";

/* GET /api/coasty/screenshot/[runId]
   Returns the latest screenshot as a base64 image (JPEG).
   The browser pane loads this as <img src="..."> and refreshes it. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;

  const run = await getRun(runId);
  if (!run) {
    return NextResponse.json({ error: "run not found" }, { status: 404 });
  }

  // Fetch the latest screenshot regardless of step index
  const screenshot = await getRunLatestScreenshot(runId);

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

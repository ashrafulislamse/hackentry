import { NextResponse } from "next/server";
import { resumeRun } from "@/lib/coasty";

/* POST /api/coasty/resume/[runId]
   Resumes the agent after a human takeover (CAPTCHA / approval). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;

  try {
    const result = await resumeRun(runId);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "resume failed" },
      { status: 500 },
    );
  }
}

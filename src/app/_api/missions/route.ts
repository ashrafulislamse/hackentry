import { NextRequest, NextResponse } from "next/server";
import { listMissions, saveMission } from "@/lib/db";

function getUserId(req: NextRequest): string | null {
  return req.headers.get("x-user-id");
}

export async function GET(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  return NextResponse.json(listMissions(userId));
}

export async function POST(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  const body = await req.json();
  const id = saveMission(userId, {
    runId: body.runId,
    mode: body.mode,
    status: body.status,
    steps: body.steps,
    summary: body.summary,
    timeline: body.timeline ? JSON.stringify(body.timeline) : undefined,
    completedAt: body.completedAt,
  });
  return NextResponse.json({ id });
}

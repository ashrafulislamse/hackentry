import { NextRequest, NextResponse } from "next/server";
import { clearDiscoveries, listDiscoveries, saveDiscoveries } from "@/lib/db";

function getUserId(req: NextRequest): string | null {
  return req.headers.get("x-user-id");
}

export async function GET(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  return NextResponse.json(listDiscoveries(userId));
}

export async function POST(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  const body = await req.json();
  const discoveries = Array.isArray(body.discoveries) ? body.discoveries : [];
  saveDiscoveries(userId, discoveries);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  clearDiscoveries(userId);
  return NextResponse.json({ ok: true });
}

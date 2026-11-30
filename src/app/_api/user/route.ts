import { NextRequest, NextResponse } from "next/server";
import { getOrCreateUser, updateUser } from "@/lib/db";

function getUserId(req: NextRequest): string | null {
  return req.headers.get("x-user-id");
}

export async function GET(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  const user = getOrCreateUser(userId);
  return NextResponse.json(user);
}

export async function POST(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
  const body = await req.json();
  updateUser(userId, {
    email: body.email,
    github: body.github,
    portfolio: body.portfolio,
  });
  return NextResponse.json({ ok: true });
}

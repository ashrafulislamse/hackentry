import { NextRequest, NextResponse } from "next/server";
import { getResume, getResumeBuffer, getResumeById, listResumes, saveResume } from "@/lib/db";

function getUserId(req: NextRequest): string | null {
  return req.headers.get("x-user-id");
}

export async function GET(req: NextRequest) {
  const userId = getUserId(req);
  const id = req.nextUrl.searchParams.get("id");

  // Listing always requires authentication.
  if (!id) {
    if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });
    return NextResponse.json(listResumes(userId));
  }

  // For a single-file download we allow ID-only access so the Coasty VM
  // (a cloud browser) can fetch the PDF without knowing the user's local ID.
  // The ID is a UUID, which acts as an unguessable token for this demo.
  const row = userId ? getResume(id, userId) : getResumeById(id);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  const buffer = getResumeBuffer(row);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${row.filename}"`,
      "Content-Length": String(buffer.length),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "missing x-user-id header" }, { status: 400 });

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "missing file" }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    if (buffer.length > 6 * 1024 * 1024) {
      return NextResponse.json({ error: "file too large" }, { status: 413 });
    }

    const row = saveResume(userId, file.name, buffer);
    return NextResponse.json(row);
  } catch (e) {
    console.error("Resume upload error:", e);
    const message = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

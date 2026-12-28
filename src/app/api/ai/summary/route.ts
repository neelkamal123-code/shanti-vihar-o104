import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { generateMasterSummaryWithGemini } from "@/lib/gemini";

export async function POST() {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const db = await readDb();
    const { summary, modelUsed } = await generateMasterSummaryWithGemini(db);
    const now = new Date().toISOString();
    db.aiSummary = {
      ...db.aiSummary,
      content: summary,
      lastGeneratedAt: now,
      lastEditedAt: now,
      editedByAdmin: false,
    };
    await writeDb(db);
    return NextResponse.json({
      aiSummary: db.aiSummary,
      modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate AI summary.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      content?: string;
      visibleToFamily?: boolean;
    };
    const db = await readDb();
    const now = new Date().toISOString();
    db.aiSummary = {
      ...db.aiSummary,
      ...(typeof body.content === "string"
        ? { content: body.content, editedByAdmin: true, lastEditedAt: now }
        : {}),
      ...(typeof body.visibleToFamily === "boolean"
        ? { visibleToFamily: body.visibleToFamily }
        : {}),
    };
    await writeDb(db);
    return NextResponse.json({ aiSummary: db.aiSummary });
  } catch {
    return NextResponse.json(
      { error: "Failed to update summary." },
      { status: 400 },
    );
  }
}

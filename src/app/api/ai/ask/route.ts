import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { askHomeAssistantWithGemini } from "@/lib/gemini";

export async function POST(req: Request) {
  const session = await requireRole("family");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { question?: string };
    const question = (body.question || "").trim();
    if (!question) {
      return NextResponse.json(
        { error: "Please enter a question." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const { answer, modelUsed } = await askHomeAssistantWithGemini(question, db);
    return NextResponse.json({ answer, modelUsed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini assistant failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

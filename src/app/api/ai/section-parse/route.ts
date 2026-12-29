import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { parseSectionEntryWithGemini } from "@/lib/gemini";
import type { SectionKey } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const section = ((formData.get("section") as string | null) ||
      "other") as SectionKey;
    const rawText = ((formData.get("rawText") as string | null) || "").trim();

    const multiFiles = formData
      .getAll("files")
      .filter((f): f is File => f instanceof File && f.size > 0);
    const singleFile = formData.get("file");
    const incomingFiles: File[] =
      multiFiles.length > 0
        ? multiFiles
        : singleFile instanceof File && singleFile.size > 0
          ? [singleFile]
          : [];

    // Read files in memory ONLY for Gemini AI parsing — do NOT save them to disk or blobs
    const parsedFiles: Array<{
      base64: string;
      mimeType: string;
      name: string;
    }> = [];

    for (const file of incomingFiles) {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const mimeType =
        file.type ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "image/jpeg");
      parsedFiles.push({
        base64,
        mimeType,
        name: file.name,
      });
    }

    if (!rawText && parsedFiles.length === 0) {
      return NextResponse.json(
        { error: "Please drop/attach image(s) or PDF(s), or write/paste text." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const { draft, modelUsed } = await parseSectionEntryWithGemini({
      section,
      rawText,
      files: parsedFiles,
      contextDb: db,
    });

    return NextResponse.json({
      draft,
      attachments: [],
      modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse with Gemini.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

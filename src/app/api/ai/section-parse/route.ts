import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { parseSectionEntryWithGemini } from "@/lib/gemini";
import { saveUploadedImage } from "@/lib/media-store";
import type { SectionAttachment, SectionKey } from "@/lib/types";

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

    const parsedFiles: Array<{
      base64: string;
      mimeType: string;
      name: string;
    }> = [];
    const attachments: SectionAttachment[] = [];

    for (const file of incomingFiles) {
      const saved = await saveUploadedImage(file, section);
      parsedFiles.push({
        base64: saved.buffer.toString("base64"),
        mimeType: saved.mimeType,
        name: saved.originalName,
      });
      attachments.push({
        url: saved.url,
        name: saved.originalName,
        mimeType: saved.mimeType,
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
      attachments,
      attachment: attachments[0] || null,
      modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse with Gemini.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

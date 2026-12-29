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
    const file = formData.get("file");

    let fileBase64: string | undefined;
    let fileMimeType: string | undefined;
    let attachment: SectionAttachment | null = null;

    if (file instanceof File && file.size > 0) {
      const saved = await saveUploadedImage(file, section);
      fileBase64 = saved.buffer.toString("base64");
      fileMimeType = saved.mimeType;
      attachment = {
        url: saved.url,
        name: saved.originalName,
        mimeType: saved.mimeType,
      };
    }

    if (!rawText && !fileBase64) {
      return NextResponse.json(
        { error: "Please attach an image/PDF or write/paste text to parse." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const { draft, modelUsed } = await parseSectionEntryWithGemini({
      section,
      rawText,
      fileBase64,
      fileMimeType,
      contextDb: db,
    });

    return NextResponse.json({ draft, attachment, modelUsed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse with Gemini.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

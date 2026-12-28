import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { parseGasLogWithGemini } from "@/lib/gemini";
import { saveUploadedImage } from "@/lib/media-store";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const rawText = (formData.get("rawText") as string | null)?.trim() || "";
    const file = formData.get("file");

    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    let uploadedImageUrl: string | null = null;

    if (file instanceof File && file.size > 0) {
      const saved = await saveUploadedImage(file, "ai-scan");
      imageBase64 = saved.buffer.toString("base64");
      imageMimeType = saved.mimeType;
      uploadedImageUrl = saved.url;
    }

    if (!rawText && !imageBase64) {
      return NextResponse.json(
        { error: "Please provide an image/screenshot or paste SMS/log text." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const { draft, modelUsed } = await parseGasLogWithGemini({
      rawText,
      imageBase64,
      imageMimeType,
      contextDb: db,
    });

    return NextResponse.json({ draft, uploadedImageUrl, modelUsed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse log with Gemini.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

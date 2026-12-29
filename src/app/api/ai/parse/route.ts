import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { parseGasLogWithGemini } from "@/lib/gemini";

export const dynamic = "force-dynamic";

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

    // Read in memory ONLY for Gemini AI parsing — do NOT save the image
    if (file instanceof File && file.size > 0) {
      const arrayBuffer = await file.arrayBuffer();
      imageBase64 = Buffer.from(arrayBuffer).toString("base64");
      imageMimeType =
        file.type ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "image/jpeg");
    }

    if (!rawText && !imageBase64) {
      return NextResponse.json(
        { error: "Please provide an image/PDF or paste SMS/log text." },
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

    return NextResponse.json({ draft, uploadedImageUrl: null, modelUsed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse log with Gemini.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

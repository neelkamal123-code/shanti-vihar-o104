import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/media-store";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const prefix = ((formData.get("prefix") as string | null) || "upload").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20) || "upload";
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const saved = await saveUploadedImage(file, prefix);
    return NextResponse.json({ url: saved.url, filename: saved.filename });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

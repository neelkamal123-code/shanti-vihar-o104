import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getBlobImage } from "@/lib/media-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string }> },
) {
  const session = await requireRole("family");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { key } = await context.params;
  const decoded = decodeURIComponent(key);
  const result = await getBlobImage(decoded);
  if (!result) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
  return new Response(result.data, {
    headers: {
      "Content-Type": result.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

import { NextResponse } from "next/server";
import { getBlobImage } from "@/lib/media-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  const decoded = decodeURIComponent(key);
  const result = await getBlobImage(decoded);
  if (!result) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
  return new Response(result.data, {
    headers: {
      "Content-Type": result.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

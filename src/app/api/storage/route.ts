import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { list } from "@vercel/blob";
import { requireRole } from "@/lib/auth";
import { hasVercelBlob } from "@/lib/blob-storage";

export const dynamic = "force-dynamic";

const DEFAULT_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB Vercel Blob Hobby free tier
const AVG_COMPRESSED_PHOTO_BYTES = 180 * 1024; // ~180 KB per compressed photo

export async function GET() {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const quotaBytes =
    Number(process.env.VERCEL_BLOB_QUOTA_BYTES) || DEFAULT_QUOTA_BYTES;

  try {
    if (hasVercelBlob()) {
      let usedBytes = 0;
      let blobCount = 0;
      let mediaBytes = 0;
      let mediaCount = 0;
      let cursor: string | undefined;

      do {
        const res = await list({ limit: 1000, cursor });
        for (const b of res.blobs) {
          usedBytes += b.size;
          blobCount += 1;
          if (b.pathname.startsWith("media/")) {
            mediaBytes += b.size;
            mediaCount += 1;
          }
        }
        cursor = res.hasMore ? res.cursor : undefined;
      } while (cursor);

      const remainingBytes = Math.max(0, quotaBytes - usedBytes);
      const usedPercent = Math.min(100, (usedBytes / quotaBytes) * 100);
      const estimatedPhotosRemaining = Math.floor(
        remainingBytes / AVG_COMPRESSED_PHOTO_BYTES,
      );

      return NextResponse.json({
        provider: "Vercel Blob (Private)",
        usedBytes,
        quotaBytes,
        remainingBytes,
        usedPercent,
        blobCount,
        mediaCount,
        mediaBytes,
        estimatedPhotosRemaining,
      });
    }

    // Local dev fallback
    let usedBytes = 0;
    let blobCount = 0;
    const dataDir = path.join(process.cwd(), "data");
    if (fs.existsSync(dataDir)) {
      for (const f of fs.readdirSync(dataDir)) {
        const full = path.join(dataDir, f);
        if (fs.statSync(full).isFile()) {
          usedBytes += fs.statSync(full).size;
          blobCount += 1;
        }
      }
    }
    const remainingBytes = Math.max(0, quotaBytes - usedBytes);
    return NextResponse.json({
      provider: "Local Disk (Dev)",
      usedBytes,
      quotaBytes,
      remainingBytes,
      usedPercent: Math.min(100, (usedBytes / quotaBytes) * 100),
      blobCount,
      mediaCount: 0,
      mediaBytes: 0,
      estimatedPhotosRemaining: Math.floor(
        remainingBytes / AVG_COMPRESSED_PHOTO_BYTES,
      ),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to read storage stats.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

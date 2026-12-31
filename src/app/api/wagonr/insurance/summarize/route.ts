import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { getBlobImage } from "@/lib/media-store";
import { summarizeInsurancePolicyWithGemini } from "@/lib/gemini";

export const dynamic = "force-dynamic";

async function loadDocumentBytes(
  url: string,
  hintMime?: string,
): Promise<{ base64: string; mimeType: string } | null> {
  if (!url) return null;

  // Case 1: Local public/uploads/...
  if (url.startsWith("/uploads/")) {
    const filename = path.basename(decodeURIComponent(url.slice("/uploads/".length)));
    const filePath = path.join(process.cwd(), "public", "uploads", filename);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      const mimeType =
        hintMime ||
        (filename.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : filename.toLowerCase().endsWith(".png")
            ? "image/png"
            : "image/jpeg");
      return { base64: buf.toString("base64"), mimeType };
    }
  }

  // Case 2: Netlify Blob served via /api/media/<key>
  if (url.startsWith("/api/media/")) {
    const key = decodeURIComponent(url.slice("/api/media/".length));
    const blob = await getBlobImage(key);
    if (blob) {
      return {
        base64: Buffer.from(blob.data).toString("base64"),
        mimeType: hintMime || blob.contentType || "application/pdf",
      };
    }
  }

  return null;
}

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let insuranceId = "";
    let rawText = "";
    let fileBase64: string | undefined;
    let fileMimeType: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      insuranceId = ((formData.get("insuranceId") as string | null) || "").trim();
      rawText = ((formData.get("rawText") as string | null) || "").trim();
      const file = formData.get("file");
      if (file instanceof File && file.size > 0) {
        const ab = await file.arrayBuffer();
        fileBase64 = Buffer.from(ab).toString("base64");
        fileMimeType =
          file.type ||
          (file.name.toLowerCase().endsWith(".pdf")
            ? "application/pdf"
            : "image/jpeg");
      }
    } else {
      const body = (await req.json()) as {
        insuranceId?: string;
        rawText?: string;
      };
      insuranceId = (body.insuranceId || "").trim();
      rawText = (body.rawText || "").trim();
    }

    if (!insuranceId) {
      return NextResponse.json(
        { error: "Missing insuranceId." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const idx = db.wagonR.insurances.findIndex((i) => i.id === insuranceId);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Insurance policy not found." },
        { status: 404 },
      );
    }

    const ins = db.wagonR.insurances[idx];

    // If no direct file uploaded, read the policy's already-linked PDF/image
    if (!fileBase64 && ins.documentUrl) {
      const loaded = await loadDocumentBytes(
        ins.documentUrl,
        ins.documentMimeType,
      );
      if (loaded) {
        fileBase64 = loaded.base64;
        fileMimeType = loaded.mimeType;
      }
    }

    if (!fileBase64 && !rawText) {
      return NextResponse.json(
        {
          error:
            "Link or upload the actual policy PDF/image first so Gemini can summarize what is covered and not covered.",
        },
        { status: 400 },
      );
    }

    const { summary, modelUsed } = await summarizeInsurancePolicyWithGemini({
      insurance: ins,
      fileBase64,
      fileMimeType,
      rawText,
    });

    db.wagonR.insurances[idx] = {
      ...ins,
      summary,
    };
    await writeDb(db);

    return NextResponse.json({
      summary,
      modelUsed,
      db: await readDb(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to summarize insurance policy.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

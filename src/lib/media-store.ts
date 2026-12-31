import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import {
  getVercelMedia,
  hasVercelBlob,
  isVercelRuntime,
  putVercelMedia,
} from "./blob-storage";
import { isNetlifyRuntime } from "./db";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const BLOB_MEDIA_STORE = "shanti-vihar-o104-media";

export async function saveUploadedImage(
  file: File,
  prefix = "upload",
): Promise<{
  url: string;
  filename: string;
  originalName: string;
  buffer: Buffer;
  mimeType: string;
}> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const ext =
    path.extname(file.name) ||
    (file.type === "application/pdf" ? ".pdf" : ".jpg");
  const mimeType =
    file.type ||
    (ext.toLowerCase() === ".pdf" ? "application/pdf" : "image/jpeg");
  const safeBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 40);
  const filename = `${Date.now()}-${safeBase || prefix}${ext.toLowerCase()}`;

  if (hasVercelBlob()) {
    await putVercelMedia(`media/${filename}`, buffer, mimeType);
    return {
      url: `/api/media/${encodeURIComponent(filename)}`,
      filename,
      originalName: file.name,
      buffer,
      mimeType,
    };
  }

  if (isNetlifyRuntime()) {
    const store = getStore(BLOB_MEDIA_STORE);
    await store.set(filename, arrayBuffer, {
      metadata: { contentType: mimeType },
    });
    return {
      url: `/api/media/${encodeURIComponent(filename)}`,
      filename,
      originalName: file.name,
      buffer,
      mimeType,
    };
  }

  if (isVercelRuntime()) {
    throw new Error(
      "Vercel Blob store is not connected. Connect a Vercel Blob store to upload files.",
    );
  }

  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
  return {
    url: `/uploads/${filename}`,
    filename,
    originalName: file.name,
    buffer,
    mimeType,
  };
}

export async function getBlobImage(
  key: string,
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  if (hasVercelBlob()) {
    const media = await getVercelMedia(`media/${key}`);
    if (media) return media;
    return await getVercelMedia(key);
  }

  if (isNetlifyRuntime()) {
    const store = getStore(BLOB_MEDIA_STORE);
    const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
    if (entry === null) return null;
    const contentType =
      typeof entry.metadata?.contentType === "string"
        ? entry.metadata.contentType
        : "application/octet-stream";
    return { data: entry.data, contentType };
  }

  const safeName = path.basename(key);
  const localPath = path.join(UPLOAD_DIR, safeName);
  if (fs.existsSync(localPath)) {
    const buf = fs.readFileSync(localPath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : "image/jpeg";
    return {
      data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      contentType,
    };
  }

  return null;
}

import fs from "node:fs";
import path from "node:path";
import { get, list, put } from "@vercel/blob";

const ROOT = process.cwd();
const ENV_LOCAL = path.join(ROOT, ".env.local");
const UPLOADS_DIR = path.join(ROOT, "public", "uploads");
const LOCAL_DB_FILE = path.join(ROOT, "data", "db.json");
const VERCEL_DB_PATH = "db/home-db-v5.json";

function loadEnvLocal() {
  if (!fs.existsSync(ENV_LOCAL)) return;
  const raw = fs.readFileSync(ENV_LOCAL, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getContentType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "image/jpeg";
}

function collectUploadUrls(obj, set = new Set()) {
  if (typeof obj === "string") {
    if (obj.startsWith("/uploads/")) {
      const name = decodeURIComponent(obj.slice("/uploads/".length));
      set.add(path.basename(name));
    }
    return set;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectUploadUrls(item, set);
    return set;
  }
  if (obj && typeof obj === "object") {
    for (const val of Object.values(obj)) collectUploadUrls(val, set);
  }
  return set;
}

function rewriteUploadUrls(obj, stats) {
  if (typeof obj === "string") {
    if (obj.startsWith("/uploads/")) {
      const name = path.basename(decodeURIComponent(obj.slice("/uploads/".length)));
      stats.rewritten += 1;
      return `/api/media/${encodeURIComponent(name)}`;
    }
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => rewriteUploadUrls(item, stats));
  }
  if (obj && typeof obj === "object") {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = rewriteUploadUrls(v, stats);
    }
    return out;
  }
  return obj;
}

async function listAllExistingMedia(token) {
  const existing = new Set();
  let cursor;
  do {
    const res = await list({ prefix: "media/", limit: 1000, cursor, token });
    for (const blob of res.blobs) {
      if (blob.pathname.startsWith("media/")) {
        existing.add(blob.pathname.slice("media/".length));
      }
    }
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor);
  return existing;
}

async function main() {
  loadEnvLocal();

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    console.error(
      "ERROR: BLOB_READ_WRITE_TOKEN is missing. Add it to .env.local (from Vercel -> Storage -> shanti-vihar-o104-blob -> .env.local tab) and re-run.",
    );
    process.exit(1);
  }

  console.log("1) Reading live HomeDb from Vercel Blob (private)...");
  let liveDb = null;
  try {
    const res = await get(VERCEL_DB_PATH, {
      access: "private",
      useCache: false,
      token,
    });
    if (res && res.statusCode === 200 && res.stream) {
      const text = await new Response(res.stream).text();
      liveDb = JSON.parse(text);
      console.log("   Loaded live Vercel Blob DB successfully.");
    }
  } catch (err) {
    console.error("   Could not read live Vercel Blob DB:", err.message);
  }

  if (!liveDb) {
    console.log("   Live DB not found yet; loading local data/db.json as base...");
    liveDb = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, "utf8"));
  }

  // Save a timestamped local safety backup before changing anything
  const backupPath = path.join(
    ROOT,
    "data",
    `vercel-db-backup-${Date.now()}.json`,
  );
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, JSON.stringify(liveDb, null, 2), "utf8");
  console.log(`   Saved local safety backup -> ${path.relative(ROOT, backupPath)}`);

  // Ensure RC & License URLs are linked if present locally
  if (liveDb.wagonR) {
    if (!liveDb.wagonR.rcDocUrl && fs.existsSync(path.join(UPLOADS_DIR, "1798545617100-rc.pdf"))) {
      liveDb.wagonR.rcDocUrl = "/uploads/1798545617100-rc.pdf";
      liveDb.wagonR.rcDocName = "rc.pdf";
      liveDb.wagonR.rcDocMimeType = "application/pdf";
    }
    if (!liveDb.wagonR.licenseDocUrl && fs.existsSync(path.join(UPLOADS_DIR, "1798545617047-license.pdf"))) {
      liveDb.wagonR.licenseDocUrl = "/uploads/1798545617047-license.pdf";
      liveDb.wagonR.licenseDocName = "license.pdf";
      liveDb.wagonR.licenseDocMimeType = "application/pdf";
    }
  }

  // Collect all referenced /uploads/... files in live DB
  const referencedFiles = collectUploadUrls(liveDb);
  // Also include every file in public/uploads that is referenced in local db.json just in case
  if (fs.existsSync(LOCAL_DB_FILE)) {
    const localDb = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, "utf8"));
    collectUploadUrls(localDb, referencedFiles);
  }

  const filesToUpload = [...referencedFiles].filter((f) =>
    fs.existsSync(path.join(UPLOADS_DIR, f)),
  );
  const missingLocally = [...referencedFiles].filter(
    (f) => !fs.existsSync(path.join(UPLOADS_DIR, f)),
  );
  if (missingLocally.length > 0) {
    console.warn("   Warning: referenced files not found locally:", missingLocally);
  }

  console.log(`2) Checking existing blobs in Vercel Blob media/ (${filesToUpload.length} files needed)...`);
  const existingMedia = await listAllExistingMedia(token);
  const pending = filesToUpload.filter((f) => !existingMedia.has(f));
  console.log(
    `   Already in Blob: ${filesToUpload.length - pending.length} | Remaining to upload: ${pending.length}`,
  );

  // Upload in batches of 6
  const CONCURRENCY = 6;
  let uploadedCount = 0;
  let totalBytes = 0;
  for (let i = 0; i < pending.length; i += CONCURRENCY) {
    const batch = pending.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (filename) => {
        const fullPath = path.join(UPLOADS_DIR, filename);
        const buf = fs.readFileSync(fullPath);
        await put(`media/${filename}`, buf, {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: getContentType(filename),
          token,
        });
        uploadedCount += 1;
        totalBytes += buf.length;
      }),
    );
    console.log(
      `   Progress: ${uploadedCount}/${pending.length} uploaded (${(totalBytes / 1024 / 1024).toFixed(2)} MB)...`,
    );
  }

  // Verify every referenced file now exists in Vercel Blob
  console.log("3) Verifying all migrated files exist in Vercel Blob...");
  const verifiedMedia = await listAllExistingMedia(token);
  const stillMissing = filesToUpload.filter((f) => !verifiedMedia.has(f));
  if (stillMissing.length > 0) {
    console.error("ERROR: Some files failed verification:", stillMissing);
    process.exit(1);
  }
  console.log(`   Verified all ${filesToUpload.length} files are present in Private Vercel Blob!`);

  // Rewrite all /uploads/... URLs -> /api/media/...
  const stats = { rewritten: 0 };
  const updatedDb = rewriteUploadUrls(liveDb, stats);
  console.log(`4) Rewrote ${stats.rewritten} URL references (/uploads/... -> /api/media/...).`);

  // Write updated DB back to Vercel Blob
  await put(VERCEL_DB_PATH, JSON.stringify(updatedDb), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    token,
  });
  console.log("5) Saved updated db/home-db-v5.json to Private Vercel Blob!");
  console.log("DONE! Every photo, PDF, and record is now served privately from Vercel Blob.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

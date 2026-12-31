import { get, put } from "@vercel/blob";

export function hasVercelBlob(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID,
  );
}

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

let detectedAccess: "private" | "public" | null =
  process.env.VERCEL_BLOB_ACCESS === "public"
    ? "public"
    : process.env.VERCEL_BLOB_ACCESS === "private"
      ? "private"
      : null;

function preferredAccess(): "private" | "public" {
  return detectedAccess || "private";
}

function oppositeAccess(mode: "private" | "public"): "private" | "public" {
  return mode === "private" ? "public" : "private";
}

function isAccessModeMismatch(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /cannot use (private|public) access|public store|private store|access.*must be|BlobAccessError/i.test(
    msg,
  );
}

async function withAutoAccess<T>(
  op: (access: "private" | "public") => Promise<T>,
): Promise<T> {
  const first = preferredAccess();
  try {
    const res = await op(first);
    detectedAccess = first;
    return res;
  } catch (err) {
    if (isAccessModeMismatch(err)) {
      const alt = oppositeAccess(first);
      const res = await op(alt);
      detectedAccess = alt;
      return res;
    }
    throw err;
  }
}

export async function readVercelJson<T>(pathname: string): Promise<T | null> {
  const result = await withAutoAccess((access) =>
    get(pathname, { access, useCache: false }),
  );
  if (!result || result.statusCode !== 200 || !result.stream) {
    return null;
  }
  const text = await new Response(result.stream).text();
  return JSON.parse(text) as T;
}

export async function writeVercelJson(
  pathname: string,
  data: unknown,
): Promise<void> {
  await withAutoAccess((access) =>
    put(pathname, JSON.stringify(data), {
      access,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    }),
  );
}

export async function putVercelMedia(
  pathname: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  await withAutoAccess((access) =>
    put(pathname, buffer, {
      access,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
    }),
  );
}

export async function getVercelMedia(
  pathname: string,
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const result = await withAutoAccess((access) => get(pathname, { access }));
  if (!result || result.statusCode !== 200 || !result.stream) {
    return null;
  }
  const data = await new Response(result.stream).arrayBuffer();
  return {
    data,
    contentType: result.blob.contentType || "application/octet-stream",
  };
}

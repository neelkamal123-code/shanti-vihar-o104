import { get, put } from "@vercel/blob";

export function hasVercelBlob(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID,
  );
}

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

function getBlobAccess(): "private" | "public" {
  return process.env.VERCEL_BLOB_ACCESS === "public" ? "public" : "private";
}

export async function readVercelJson<T>(pathname: string): Promise<T | null> {
  const result = await get(pathname, {
    access: getBlobAccess(),
    useCache: false,
  });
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
  await put(pathname, JSON.stringify(data), {
    access: getBlobAccess(),
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function putVercelMedia(
  pathname: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  await put(pathname, buffer, {
    access: getBlobAccess(),
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
  });
}

export async function getVercelMedia(
  pathname: string,
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const result = await get(pathname, {
    access: getBlobAccess(),
  });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return null;
  }
  const data = await new Response(result.stream).arrayBuffer();
  return {
    data,
    contentType: result.blob.contentType || "application/octet-stream",
  };
}

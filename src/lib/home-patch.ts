import type { HomeDb } from "./types";

export async function patchHomeDb(payload: Partial<HomeDb>): Promise<HomeDb> {
  const res = await fetch("/api/home", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as HomeDb & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Failed to save changes.");
  }
  return data;
}

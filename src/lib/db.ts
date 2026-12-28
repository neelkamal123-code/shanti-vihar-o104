import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { INITIAL_HOME_DB } from "./seed";
import type { HomeDb } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const BLOB_STORE_NAME = "shanti-vihar-o104-data";
const BLOB_DB_KEY = "home-db-v1";

export function isNetlifyRuntime(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

function hydrateDb(raw: Partial<HomeDb>): HomeDb {
  const merged: HomeDb = {
    homeInfo: { ...INITIAL_HOME_DB.homeInfo, ...(raw.homeInfo || {}) },
    gasAccount: { ...INITIAL_HOME_DB.gasAccount, ...(raw.gasAccount || {}) },
    gasEvents: Array.isArray(raw.gasEvents)
      ? raw.gasEvents
      : INITIAL_HOME_DB.gasEvents,
    mediaItems: Array.isArray(raw.mediaItems) ? raw.mediaItems : [],
    aiSummary: { ...INITIAL_HOME_DB.aiSummary, ...(raw.aiSummary || {}) },
  };
  merged.gasEvents = [...merged.gasEvents].sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    if (cmp !== 0) return cmp;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
  return merged;
}

function ensureLocalDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_HOME_DB, null, 2), "utf8");
  }
}

export async function readDb(): Promise<HomeDb> {
  if (isNetlifyRuntime()) {
    try {
      const store = getStore(BLOB_STORE_NAME);
      const data = (await store.get(BLOB_DB_KEY, {
        type: "json",
      })) as Partial<HomeDb> | null;
      if (data) return hydrateDb(data);
      await store.setJSON(BLOB_DB_KEY, INITIAL_HOME_DB);
      return hydrateDb(INITIAL_HOME_DB);
    } catch {
      return hydrateDb(INITIAL_HOME_DB);
    }
  }

  ensureLocalDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return hydrateDb(JSON.parse(raw) as Partial<HomeDb>);
}

export async function writeDb(db: HomeDb): Promise<void> {
  const clean = hydrateDb(db);
  if (isNetlifyRuntime()) {
    const store = getStore(BLOB_STORE_NAME);
    await store.setJSON(BLOB_DB_KEY, clean);
    return;
  }

  ensureLocalDbFile();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

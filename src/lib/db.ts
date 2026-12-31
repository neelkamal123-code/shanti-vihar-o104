import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import {
  hasVercelBlob,
  isVercelRuntime,
  readVercelJson,
  writeVercelJson,
} from "./blob-storage";
import { INITIAL_HOME_DB } from "./seed";
import type { HomeDb, UserRole } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const BLOB_STORE_NAME = "shanti-vihar-o104-data";
const BLOB_DB_KEY = "home-db-v5";
const VERCEL_DB_PATH = "db/home-db-v5.json";

const DEFAULT_SNAPSHOT: Partial<HomeDb> = INITIAL_HOME_DB;

export function isNetlifyRuntime(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

function hydrateDb(raw: Partial<HomeDb>): HomeDb {
  const merged: HomeDb = {
    homeInfo: { ...INITIAL_HOME_DB.homeInfo, ...(raw.homeInfo || {}) },
    houseSummary: {
      ...INITIAL_HOME_DB.houseSummary,
      ...(raw.houseSummary || {}),
      gym: {
        ...INITIAL_HOME_DB.houseSummary.gym,
        ...(raw.houseSummary?.gym || {}),
      },
    },
    house102Summary: {
      ...INITIAL_HOME_DB.house102Summary,
      ...(raw.house102Summary || {}),
    },
    electricitySummary: {
      ...INITIAL_HOME_DB.electricitySummary,
      ...(raw.electricitySummary || {}),
      details: Array.isArray(raw.electricitySummary?.details)
        ? raw.electricitySummary.details
        : INITIAL_HOME_DB.electricitySummary.details,
    },
    wagonR: {
      ...INITIAL_HOME_DB.wagonR,
      ...(raw.wagonR || {}),
      specs: {
        ...INITIAL_HOME_DB.wagonR.specs!,
        ...(raw.wagonR?.specs || {}),
      },
      puc: {
        ...INITIAL_HOME_DB.wagonR.puc,
        ...(raw.wagonR?.puc || {}),
      },
    },
    measurements: Array.isArray(raw.measurements)
      ? raw.measurements
      : INITIAL_HOME_DB.measurements,
    appliancePurchases: Array.isArray(raw.appliancePurchases)
      ? raw.appliancePurchases
      : INITIAL_HOME_DB.appliancePurchases,
    geyserModels:
      Array.isArray(raw.geyserModels) && raw.geyserModels.length > 0
        ? raw.geyserModels
        : INITIAL_HOME_DB.geyserModels,
    electricalLayout:
      Array.isArray(raw.electricalLayout) && raw.electricalLayout.length > 0
        ? raw.electricalLayout
        : INITIAL_HOME_DB.electricalLayout,
    gasAccount: { ...INITIAL_HOME_DB.gasAccount, ...(raw.gasAccount || {}) },
    gasEvents: Array.isArray(raw.gasEvents)
      ? raw.gasEvents
      : INITIAL_HOME_DB.gasEvents,
    sectionEntries: Array.isArray(raw.sectionEntries) ? raw.sectionEntries : [],
    mediaItems: Array.isArray(raw.mediaItems)
      ? raw.mediaItems
      : INITIAL_HOME_DB.mediaItems,
    aiSummary: { ...INITIAL_HOME_DB.aiSummary, ...(raw.aiSummary || {}) },
    hiddenSections: raw.hiddenSections || {},
  };
  merged.gasEvents = [...merged.gasEvents].sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    if (cmp !== 0) return cmp;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
  merged.sectionEntries = [...merged.sectionEntries].sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    if (cmp !== 0) return cmp;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
  return merged;
}

export function sanitizeDbForRole(db: HomeDb, role: UserRole): HomeDb {
  if (role === "family" && !db.aiSummary.visibleToFamily) {
    return {
      ...db,
      aiSummary: {
        ...db.aiSummary,
        content: "",
      },
    };
  }
  return db;
}

function ensureLocalDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_HOME_DB, null, 2), "utf8");
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Blob read timeout")), ms),
    ),
  ]);
}

export async function readDb(): Promise<HomeDb> {
  if (hasVercelBlob()) {
    try {
      const data = await withTimeout(
        readVercelJson<Partial<HomeDb>>(VERCEL_DB_PATH),
        4000,
      );
      if (data) return hydrateDb(data);
      return hydrateDb(DEFAULT_SNAPSHOT);
    } catch {
      return hydrateDb(DEFAULT_SNAPSHOT);
    }
  }

  if (isNetlifyRuntime()) {
    try {
      const store = getStore(BLOB_STORE_NAME);
      const data = (await withTimeout(
        store.get(BLOB_DB_KEY, { type: "json" }),
        2500,
      )) as Partial<HomeDb> | null;
      if (data) return hydrateDb(data);
      return hydrateDb(DEFAULT_SNAPSHOT);
    } catch {
      return hydrateDb(DEFAULT_SNAPSHOT);
    }
  }

  if (isVercelRuntime()) {
    return hydrateDb(DEFAULT_SNAPSHOT);
  }

  ensureLocalDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return hydrateDb(JSON.parse(raw) as Partial<HomeDb>);
}

export async function writeDb(db: HomeDb): Promise<void> {
  const clean = hydrateDb(db);

  if (hasVercelBlob()) {
    await writeVercelJson(VERCEL_DB_PATH, clean);
    return;
  }

  if (isNetlifyRuntime()) {
    const store = getStore(BLOB_STORE_NAME);
    await store.setJSON(BLOB_DB_KEY, clean);
    return;
  }

  if (isVercelRuntime()) {
    throw new Error(
      "Vercel Blob store is not connected. Connect a Vercel Blob store in Project Settings -> Storage to save changes.",
    );
  }

  ensureLocalDbFile();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

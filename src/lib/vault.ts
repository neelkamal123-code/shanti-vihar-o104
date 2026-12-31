import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { getAdminPassword } from "./auth";
import {
  hasVercelBlob,
  isVercelRuntime,
  readVercelJson,
  writeVercelJson,
} from "./blob-storage";
import { isNetlifyRuntime } from "./db";
import type { VaultItem } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const VAULT_FILE = path.join(DATA_DIR, "vault.enc.json");
const BLOB_VAULT_STORE = "shanti-vihar-o104-vault";
const BLOB_VAULT_KEY = "vault-enc-v1";
const VERCEL_VAULT_PATH = "vault/vault-enc-v1.json";

const SALT = "shanti-vihar-o104-vault-v1";

function deriveKey(): Buffer {
  return crypto.scryptSync(getAdminPassword(), SALT, 32);
}

interface EncryptedEnvelope {
  iv: string;
  authTag: string;
  ciphertext: string;
}

const DEFAULT_VAULT_ITEMS: VaultItem[] = [
  {
    id: "vault-hcg-portal",
    label: "HCG Customer Portal & App",
    category: "gas",
    url: "https://customer.hcgonline.co.in/Home/Bill",
    username: "1300180184",
    secret: "Update password in Admin Mode",
    notes:
      "Registered on Kuldeep Singh's name. Meter Q1324374 (Liberty Gas 12). Keypad: 077 = Balance, A2A = Sync Recharge.",
    updatedAt: "2026-12-28T07:00:00.000Z",
  },
];

function encryptItems(items: VaultItem[]): EncryptedEnvelope {
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(items);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

function decryptItems(envelope: EncryptedEnvelope): VaultItem[] {
  const key = deriveKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(envelope.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as VaultItem[];
}

export async function readVault(): Promise<VaultItem[]> {
  if (hasVercelBlob()) {
    try {
      const env = await readVercelJson<EncryptedEnvelope>(VERCEL_VAULT_PATH);
      if (!env) {
        await writeVault(DEFAULT_VAULT_ITEMS);
        return DEFAULT_VAULT_ITEMS;
      }
      return decryptItems(env);
    } catch {
      return DEFAULT_VAULT_ITEMS;
    }
  }

  if (isNetlifyRuntime()) {
    try {
      const store = getStore(BLOB_VAULT_STORE);
      const env = (await store.get(BLOB_VAULT_KEY, {
        type: "json",
      })) as EncryptedEnvelope | null;
      if (!env) {
        await writeVault(DEFAULT_VAULT_ITEMS);
        return DEFAULT_VAULT_ITEMS;
      }
      return decryptItems(env);
    } catch {
      return DEFAULT_VAULT_ITEMS;
    }
  }

  if (isVercelRuntime()) {
    return DEFAULT_VAULT_ITEMS;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(VAULT_FILE)) {
    await writeVault(DEFAULT_VAULT_ITEMS);
    return DEFAULT_VAULT_ITEMS;
  }
  try {
    const envelope = JSON.parse(
      fs.readFileSync(VAULT_FILE, "utf8"),
    ) as EncryptedEnvelope;
    return decryptItems(envelope);
  } catch {
    return DEFAULT_VAULT_ITEMS;
  }
}

export async function writeVault(items: VaultItem[]): Promise<void> {
  const envelope = encryptItems(items);

  if (hasVercelBlob()) {
    await writeVercelJson(VERCEL_VAULT_PATH, envelope);
    return;
  }

  if (isNetlifyRuntime()) {
    const store = getStore(BLOB_VAULT_STORE);
    await store.setJSON(BLOB_VAULT_KEY, envelope);
    return;
  }

  if (isVercelRuntime()) {
    throw new Error(
      "Vercel Blob store is not connected. Connect a Vercel Blob store to save vault items.",
    );
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${VAULT_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(envelope, null, 2), "utf8");
  fs.renameSync(tmpFile, VAULT_FILE);
}

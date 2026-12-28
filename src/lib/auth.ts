import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { UserRole } from "./types";

export const SESSION_COOKIE_NAME = "sv_o104_session";

export function getFamilyPin(): string {
  return process.env.FAMILY_PIN || "4207";
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "kalilinux";
}

function getSigningSecret(): string {
  return crypto
    .createHash("sha256")
    .update(`shanti-vihar-o104:${getAdminPassword()}:${getFamilyPin()}`)
    .digest("hex");
}

interface SessionPayload {
  role: UserRole;
  iat: number;
}

export function createSessionToken(role: UserRole): string {
  const payload: SessionPayload = { role, iat: Date.now() };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (parsed.role === "family" || parsed.role === "admin") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireRole(minRole: UserRole): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session) return null;
  if (minRole === "admin" && session.role !== "admin") return null;
  return session;
}

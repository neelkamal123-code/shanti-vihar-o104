import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPassword,
  getFamilyPin,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { readDb, sanitizeDbForRole } from "@/lib/db";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string };
    const code = (body.code || "").trim();

    let role: UserRole | null = null;
    if (code === getAdminPassword()) {
      role = "admin";
    } else if (code === getFamilyPin()) {
      role = "family";
    }

    if (!role) {
      return NextResponse.json(
        { error: "Invalid PIN or Admin password." },
        { status: 401 },
      );
    }

    const token = createSessionToken(role);
    const db = sanitizeDbForRole(await readDb(), role);
    const res = NextResponse.json({ authenticated: true, role, db });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

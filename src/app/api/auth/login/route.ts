import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPassword,
  getFamilyPin,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import type { UserRole } from "@/lib/types";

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
    const res = NextResponse.json({ authenticated: true, role });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

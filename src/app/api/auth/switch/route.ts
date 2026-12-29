import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPassword,
  getSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { readDb, sanitizeDbForRole } from "@/lib/db";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      targetRole?: UserRole;
      password?: string;
    };
    const targetRole = body.targetRole;

    if (targetRole === "family") {
      const token = createSessionToken("family");
      const db = sanitizeDbForRole(await readDb(), "family");
      const res = NextResponse.json({ authenticated: true, role: "family", db });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    if (targetRole === "admin") {
      if ((body.password || "").trim() !== getAdminPassword()) {
        return NextResponse.json(
          { error: "Incorrect Admin password." },
          { status: 403 },
        );
      }
      const token = createSessionToken("admin");
      const db = sanitizeDbForRole(await readDb(), "admin");
      const res = NextResponse.json({ authenticated: true, role: "admin", db });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json({ error: "Invalid target role." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

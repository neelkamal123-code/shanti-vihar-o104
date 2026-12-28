import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPassword,
  getSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import type { UserRole } from "@/lib/types";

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
      const res = NextResponse.json({ authenticated: true, role: "family" });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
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
      const res = NextResponse.json({ authenticated: true, role: "admin" });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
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

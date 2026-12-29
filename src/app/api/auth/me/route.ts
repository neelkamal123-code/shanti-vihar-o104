import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, sanitizeDbForRole } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, role: null, db: null });
  }
  const db = sanitizeDbForRole(await readDb(), session.role);
  return NextResponse.json({ authenticated: true, role: session.role, db });
}

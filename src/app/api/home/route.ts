import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { GasAccountInfo } from "@/lib/types";

export async function GET() {
  const session = await requireRole("family");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await readDb();
  if (session.role === "family" && !db.aiSummary.visibleToFamily) {
    return NextResponse.json({
      ...db,
      aiSummary: {
        ...db.aiSummary,
        content: "",
      },
    });
  }
  return NextResponse.json(db);
}

export async function PATCH(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      gasAccount?: Partial<GasAccountInfo>;
    };
    const db = await readDb();
    if (body.gasAccount) {
      db.gasAccount = {
        ...db.gasAccount,
        ...body.gasAccount,
      };
    }
    await writeDb(db);
    return NextResponse.json(await readDb());
  } catch {
    return NextResponse.json({ error: "Failed to update account." }, { status: 400 });
  }
}

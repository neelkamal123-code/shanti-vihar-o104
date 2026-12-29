import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { SectionAttachment, SectionEntry, SectionKey } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      section?: SectionKey;
      title?: string;
      date?: string;
      amount?: number | null;
      notes?: string;
      attachments?: SectionAttachment[];
      parsedByAi?: boolean;
    };

    const db = await readDb();
    const entry: SectionEntry = {
      id: `sec-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      section: body.section || "other",
      title: (body.title || "Note / Document").trim(),
      date: body.date || new Date().toISOString().slice(0, 10),
      amount: typeof body.amount === "number" ? body.amount : undefined,
      notes: (body.notes || "").trim(),
      attachments: Array.isArray(body.attachments) ? body.attachments : [],
      parsedByAi: Boolean(body.parsedByAi),
      createdAt: new Date().toISOString(),
    };

    db.sectionEntries.unshift(entry);
    await writeDb(db);
    return NextResponse.json({ entry, db: await readDb() }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save section entry." },
      { status: 400 },
    );
  }
}

export async function DELETE(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }

  const db = await readDb();
  db.sectionEntries = db.sectionEntries.filter((e) => e.id !== id);
  await writeDb(db);
  return NextResponse.json({ db: await readDb() });
}

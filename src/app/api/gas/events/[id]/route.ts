import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { GasEvent } from "@/lib/types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as Partial<GasEvent>;
  const db = await readDb();
  const idx = db.gasEvents.findIndex((e) => e.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  db.gasEvents[idx] = {
    ...db.gasEvents[idx],
    ...body,
    id,
  };
  await writeDb(db);
  return NextResponse.json({ event: db.gasEvents[idx], db: await readDb() });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const db = await readDb();
  const before = db.gasEvents.length;
  db.gasEvents = db.gasEvents.filter((e) => e.id !== id);
  if (db.gasEvents.length === before) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  await writeDb(db);
  return NextResponse.json({ deleted: id, db: await readDb() });
}

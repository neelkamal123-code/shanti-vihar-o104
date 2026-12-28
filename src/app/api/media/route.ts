import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { saveUploadedImage } from "@/lib/media-store";
import type { MediaCategory, MediaItem } from "@/lib/types";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const category =
      ((formData.get("category") as string | null) as MediaCategory) || "gas";
    const title = ((formData.get("title") as string | null) || "").trim();
    const date =
      ((formData.get("date") as string | null) || "").trim() ||
      new Date().toISOString().slice(0, 10);
    const notes = ((formData.get("notes") as string | null) || "").trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please choose an image." }, { status: 400 });
    }

    const uploaded = await saveUploadedImage(file, category);
    const db = await readDb();
    const item: MediaItem = {
      id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      category,
      title: title || file.name,
      url: uploaded.url,
      date,
      notes: notes || undefined,
      createdAt: new Date().toISOString(),
    };
    db.mediaItems.unshift(item);
    await writeDb(db);
    return NextResponse.json({ item, db: await readDb() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Media upload failed." }, { status: 500 });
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
  db.mediaItems = db.mediaItems.filter((m) => m.id !== id);
  await writeDb(db);
  return NextResponse.json({ db: await readDb() });
}

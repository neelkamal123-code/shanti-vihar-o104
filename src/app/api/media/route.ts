import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { saveUploadedImage } from "@/lib/media-store";
import type { MediaCategory, MediaItem, O104RoomTag } from "@/lib/types";

export const dynamic = "force-dynamic";

function cleanTitleFromFilename(name: string): string {
  const withoutExt = name.replace(/\.[^/.]+$/, "");
  return withoutExt.replace(/[_-]+/g, " ").trim() || name;
}

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const multiFiles = formData
      .getAll("files")
      .filter((f): f is File => f instanceof File && f.size > 0);
    const singleFile = formData.get("file");
    const files: File[] =
      multiFiles.length > 0
        ? multiFiles
        : singleFile instanceof File && singleFile.size > 0
          ? [singleFile]
          : [];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please choose or drop at least one image or PDF." },
        { status: 400 },
      );
    }

    const category =
      ((formData.get("category") as string | null) as MediaCategory) || "o104";
    const roomTag =
      ((formData.get("roomTag") as string | null) as O104RoomTag | "") || "";
    const customTitle = ((formData.get("title") as string | null) || "").trim();
    const date =
      ((formData.get("date") as string | null) || "").trim() ||
      new Date().toISOString().slice(0, 10);
    const notes = ((formData.get("notes") as string | null) || "").trim();

    const db = await readDb();
    const createdItems: MediaItem[] = [];

    for (const file of files) {
      const uploaded = await saveUploadedImage(file, category);
      const item: MediaItem = {
        id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        category,
        roomTag:
          (category === "o104" || category === "o102" || category === "wagonr") &&
          roomTag
            ? roomTag
            : undefined,
        title:
          files.length === 1 && customTitle
            ? customTitle
            : cleanTitleFromFilename(file.name),
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        date,
        notes: notes || undefined,
        createdAt: new Date().toISOString(),
      };
      db.mediaItems.unshift(item);
      createdItems.push(item);
    }

    await writeDb(db);
    return NextResponse.json(
      { items: createdItems, db: await readDb() },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Media upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      ids?: string[];
      category?: MediaCategory;
      roomTag?: O104RoomTag | null;
    };
    const ids = Array.isArray(body.ids) ? body.ids.filter(Boolean) : [];
    if (ids.length === 0 || !body.category) {
      return NextResponse.json(
        { error: "Missing ids or target category." },
        { status: 400 },
      );
    }

    const idSet = new Set(ids);
    const hasSub =
      body.category === "o104" ||
      body.category === "o102" ||
      body.category === "wagonr";
    const nextRoomTag =
      hasSub && body.roomTag ? body.roomTag : undefined;

    const db = await readDb();
    let movedCount = 0;
    db.mediaItems = db.mediaItems.map((item) => {
      if (!idSet.has(item.id)) return item;
      movedCount++;
      return {
        ...item,
        category: body.category!,
        roomTag: nextRoomTag,
      };
    });

    await writeDb(db);
    return NextResponse.json({ movedCount, db: await readDb() });
  } catch {
    return NextResponse.json({ error: "Failed to move files." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const singleId = searchParams.get("id");
  const multiIdsParam = searchParams.get("ids");
  let idsToDelete: string[] = [];

  if (multiIdsParam) {
    idsToDelete = multiIdsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (singleId) {
    idsToDelete = [singleId];
  } else {
    try {
      const body = (await req.json()) as { ids?: string[] };
      if (Array.isArray(body.ids)) {
        idsToDelete = body.ids.filter(Boolean);
      }
    } catch {
      // ignore empty body
    }
  }

  if (idsToDelete.length === 0) {
    return NextResponse.json({ error: "Missing id(s)." }, { status: 400 });
  }
  const idSet = new Set(idsToDelete);
  const db = await readDb();
  db.mediaItems = db.mediaItems.filter((m) => !idSet.has(m.id));
  await writeDb(db);
  return NextResponse.json({ deletedCount: idsToDelete.length, db: await readDb() });
}

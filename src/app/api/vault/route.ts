import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readVault, writeVault } from "@/lib/vault";
import type { VaultItem } from "@/lib/types";

export async function GET() {
  const session = await requireRole("family");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await readVault();
  if (session.role === "family") {
    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        secret: "•••••••• (Admin Mode only)",
      })),
    });
  }
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<VaultItem>;
    const items = await readVault();
    const now = new Date().toISOString();

    if (body.id) {
      const idx = items.findIndex((i) => i.id === body.id);
      if (idx !== -1) {
        items[idx] = {
          ...items[idx],
          label: (body.label || items[idx].label).trim(),
          category: body.category || items[idx].category,
          url: body.url?.trim() || undefined,
          username: (body.username || items[idx].username).trim(),
          secret: (body.secret || items[idx].secret).trim(),
          notes: body.notes?.trim() || undefined,
          updatedAt: now,
        };
        await writeVault(items);
        return NextResponse.json({ items });
      }
    }

    const newItem: VaultItem = {
      id: `vault-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      label: (body.label || "Untitled Credential").trim(),
      category: body.category || "gas",
      url: body.url?.trim() || undefined,
      username: (body.username || "").trim(),
      secret: (body.secret || "").trim(),
      notes: body.notes?.trim() || undefined,
      updatedAt: now,
    };
    items.unshift(newItem);
    await writeVault(items);
    return NextResponse.json({ items }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save credential." },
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
  const items = (await readVault()).filter((i) => i.id !== id);
  await writeVault(items);
  return NextResponse.json({ items });
}

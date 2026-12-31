import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { WagonRInsuranceSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      insuranceId?: string;
      documentUrl?: string | null;
      documentName?: string | null;
      documentMimeType?: string | null;
      summary?: WagonRInsuranceSummary | null;
    };
    if (!body.insuranceId) {
      return NextResponse.json({ error: "Missing insuranceId." }, { status: 400 });
    }

    const db = await readDb();
    const idx = db.wagonR.insurances.findIndex((i) => i.id === body.insuranceId);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Insurance policy not found." },
        { status: 404 },
      );
    }

    const cur = db.wagonR.insurances[idx];
    db.wagonR.insurances[idx] = {
      ...cur,
      ...(body.documentUrl !== undefined
        ? { documentUrl: body.documentUrl || undefined }
        : {}),
      ...(body.documentName !== undefined
        ? { documentName: body.documentName || undefined }
        : {}),
      ...(body.documentMimeType !== undefined
        ? { documentMimeType: body.documentMimeType || undefined }
        : {}),
      ...(body.summary !== undefined
        ? { summary: body.summary || undefined }
        : {}),
    };

    await writeDb(db);
    return NextResponse.json({ db: await readDb() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update insurance policy.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

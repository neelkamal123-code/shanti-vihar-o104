import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, sanitizeDbForRole, writeDb } from "@/lib/db";
import type { HomeDb } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireRole("family");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = sanitizeDbForRole(await readDb(), session.role);
  return NextResponse.json(db);
}

export async function PATCH(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<HomeDb>;
    const db = await readDb();

    if (body.homeInfo) {
      db.homeInfo = { ...db.homeInfo, ...body.homeInfo };
    }
    if (body.houseSummary) {
      db.houseSummary = {
        ...db.houseSummary,
        ...body.houseSummary,
        gym: body.houseSummary.gym
          ? { ...db.houseSummary.gym, ...body.houseSummary.gym }
          : db.houseSummary.gym,
      };
    }
    if (body.house102Summary) {
      db.house102Summary = { ...db.house102Summary, ...body.house102Summary };
    }
    if (body.electricitySummary) {
      db.electricitySummary = {
        ...db.electricitySummary,
        ...body.electricitySummary,
      };
    }
    if (body.wagonR) {
      db.wagonR = {
        ...db.wagonR,
        ...body.wagonR,
        specs: body.wagonR.specs
          ? { ...(db.wagonR.specs || {}), ...body.wagonR.specs }
          : db.wagonR.specs,
        puc: body.wagonR.puc
          ? { ...db.wagonR.puc, ...body.wagonR.puc }
          : db.wagonR.puc,
      };
    }
    if (Array.isArray(body.measurements)) {
      db.measurements = body.measurements;
    }
    if (Array.isArray(body.appliancePurchases)) {
      db.appliancePurchases = body.appliancePurchases;
    }
    if (Array.isArray(body.geyserModels)) {
      db.geyserModels = body.geyserModels;
    }
    if (Array.isArray(body.electricalLayout)) {
      db.electricalLayout = body.electricalLayout;
    }
    if (body.gasAccount) {
      db.gasAccount = { ...db.gasAccount, ...body.gasAccount };
    }
    if (Array.isArray(body.gasEvents)) {
      db.gasEvents = body.gasEvents;
    }
    if (Array.isArray(body.sectionEntries)) {
      db.sectionEntries = body.sectionEntries;
    }
    if (body.aiSummary) {
      db.aiSummary = { ...db.aiSummary, ...body.aiSummary };
    }
    if (body.hiddenSections && typeof body.hiddenSections === "object") {
      db.hiddenSections = body.hiddenSections;
    }

    await writeDb(db);
    return NextResponse.json(await readDb());
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update home data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { GasEvent } from "@/lib/types";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<GasEvent> & {
      updatePhysicalBalance?: number | null;
      updateAppBalance?: number | null;
    };

    const db = await readDb();
    const newEvent: GasEvent = {
      id: `evt-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      date: body.date || new Date().toISOString().slice(0, 10),
      time: body.time || undefined,
      category: body.category || "note",
      title: (body.title || "Gas Log Entry").trim(),
      source: body.source || "Manual / AI",
      amount: typeof body.amount === "number" ? body.amount : undefined,
      scmUsed: typeof body.scmUsed === "number" ? body.scmUsed : undefined,
      meterReading:
        typeof body.meterReading === "number" ? body.meterReading : undefined,
      balanceAfter:
        typeof body.balanceAfter === "number" ? body.balanceAfter : undefined,
      utrnCode: body.utrnCode?.trim() || undefined,
      a2aSynced: typeof body.a2aSynced === "boolean" ? body.a2aSynced : undefined,
      invoiceNo: body.invoiceNo?.trim() || undefined,
      txnId: body.txnId?.trim() || undefined,
      bankRef: body.bankRef?.trim() || undefined,
      dueDate: body.dueDate?.trim() || undefined,
      notes: (body.notes || "").trim(),
      rawSms: body.rawSms?.trim() || undefined,
      images: Array.isArray(body.images) ? body.images : [],
      isCapitalCharge: Boolean(body.isCapitalCharge),
      createdAt: new Date().toISOString(),
    };

    db.gasEvents.unshift(newEvent);

    if (typeof body.updatePhysicalBalance === "number") {
      db.gasAccount.physicalMeterBalance = body.updatePhysicalBalance;
      db.gasAccount.physicalBalanceUpdatedAt = `${newEvent.date}${newEvent.time ? ` ${newEvent.time}` : ""}`;
    }
    if (typeof body.updateAppBalance === "number") {
      db.gasAccount.appBalance = body.updateAppBalance;
      db.gasAccount.appBalanceUpdatedAt = newEvent.date;
    }

    await writeDb(db);
    return NextResponse.json(
      { event: newEvent, db: await readDb() },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save gas event." },
      { status: 400 },
    );
  }
}

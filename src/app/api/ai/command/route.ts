import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { planAdminNaturalLanguageUpdate } from "@/lib/gemini";
import type { GasEvent } from "@/lib/types";

export async function POST(req: Request) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json(
      { error: "Only Admin Mode can update home records via natural language." },
      { status: 403 },
    );
  }

  try {
    const body = (await req.json()) as { instruction?: string };
    const instruction = (body.instruction || "").trim();
    if (!instruction) {
      return NextResponse.json(
        { error: "Please enter an update instruction." },
        { status: 400 },
      );
    }

    const db = await readDb();
    const { plan, modelUsed } = await planAdminNaturalLanguageUpdate(
      instruction,
      db,
    );

    // Apply additions
    if (Array.isArray(plan.addEvents)) {
      for (const ev of plan.addEvents) {
        const newEvent: GasEvent = {
          id: `evt-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
          date: ev.date || new Date().toISOString().slice(0, 10),
          time: ev.time || undefined,
          category: ev.category || "note",
          title: ev.title || "Admin AI Log",
          source: ev.source || "Manual / AI",
          amount: typeof ev.amount === "number" ? ev.amount : undefined,
          scmUsed: typeof ev.scmUsed === "number" ? ev.scmUsed : undefined,
          meterReading:
            typeof ev.meterReading === "number" ? ev.meterReading : undefined,
          balanceAfter:
            typeof ev.balanceAfter === "number" ? ev.balanceAfter : undefined,
          utrnCode: ev.utrnCode || undefined,
          a2aSynced: typeof ev.a2aSynced === "boolean" ? ev.a2aSynced : undefined,
          invoiceNo: ev.invoiceNo || undefined,
          txnId: ev.txnId || undefined,
          bankRef: ev.bankRef || undefined,
          dueDate: ev.dueDate || undefined,
          notes: ev.notes || "",
          images: [],
          isCapitalCharge: ev.category === "registration",
          createdAt: new Date().toISOString(),
        };
        db.gasEvents.unshift(newEvent);
      }
    }

    // Apply updates to existing events
    if (Array.isArray(plan.updateEvents)) {
      for (const upd of plan.updateEvents) {
        const idx = db.gasEvents.findIndex((e) => e.id === upd.id);
        if (idx !== -1 && upd.patch) {
          db.gasEvents[idx] = {
            ...db.gasEvents[idx],
            ...upd.patch,
            id: upd.id,
          };
        }
      }
    }

    // Apply deletions
    if (Array.isArray(plan.deleteEventIds) && plan.deleteEventIds.length > 0) {
      const delSet = new Set(plan.deleteEventIds);
      db.gasEvents = db.gasEvents.filter((e) => !delSet.has(e.id));
    }

    // Apply account balance/info updates
    if (plan.updateGasAccount && typeof plan.updateGasAccount === "object") {
      db.gasAccount = {
        ...db.gasAccount,
        ...plan.updateGasAccount,
      };
    }

    // Apply summary updates if requested
    if (typeof plan.updateSummaryContent === "string" && plan.updateSummaryContent.trim()) {
      db.aiSummary = {
        ...db.aiSummary,
        content: plan.updateSummaryContent.trim(),
        editedByAdmin: true,
        lastEditedAt: new Date().toISOString(),
      };
    }
    if (typeof plan.setSummaryVisibleToFamily === "boolean") {
      db.aiSummary.visibleToFamily = plan.setSummaryVisibleToFamily;
    }

    await writeDb(db);
    return NextResponse.json({
      explanation: plan.explanation,
      modelUsed,
      db: await readDb(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to apply natural-language update.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

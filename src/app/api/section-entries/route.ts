import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type {
  SectionAttachment,
  SectionEntry,
  SectionKey,
  SectionSummaryUpdates,
} from "@/lib/types";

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
      summaryUpdates?: SectionSummaryUpdates | null;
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

    // Apply any AI-detected updates directly into the original section summary & timeline
    const u = body.summaryUpdates;
    if (u && typeof u === "object") {
      if (Array.isArray(u.wagonRTimelineAdd) && u.wagonRTimelineAdd.length > 0) {
        for (const ev of u.wagonRTimelineAdd) {
          db.wagonR.timeline.push({
            id: `wr-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
            date: ev.date || entry.date,
            displayDate: ev.displayDate || ev.date || entry.date,
            category: ev.category || "maintenance",
            title: ev.title || entry.title,
            km: ev.km || undefined,
            amount: ev.amount || undefined,
            details: ev.details || entry.notes,
            linkUrl: ev.linkUrl || undefined,
            linkLabel: ev.linkLabel || undefined,
          });
        }
      }

      if (
        Array.isArray(u.wagonRInsurancesAdd) &&
        u.wagonRInsurancesAdd.length > 0
      ) {
        for (const ins of u.wagonRInsurancesAdd) {
          if (ins.active) {
            db.wagonR.insurances = db.wagonR.insurances.map((existing) => ({
              ...existing,
              active: false,
            }));
          }
          db.wagonR.insurances.push({
            id: `ins-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
            label: ins.label || "Policy",
            provider: ins.provider || "Insurance",
            period: ins.period || "",
            premium: ins.premium || "",
            idv: ins.idv || "",
            active: Boolean(ins.active),
          });
        }
      }

      if (
        Array.isArray(u.wagonRInsurancesUpdate) &&
        u.wagonRInsurancesUpdate.length > 0
      ) {
        for (const upd of u.wagonRInsurancesUpdate) {
          const idx = db.wagonR.insurances.findIndex((i) => i.id === upd.id);
          if (idx !== -1 && upd.patch) {
            db.wagonR.insurances[idx] = {
              ...db.wagonR.insurances[idx],
              ...upd.patch,
              id: upd.id,
            };
          }
        }
      }

      if (u.wagonRPucUpdate && typeof u.wagonRPucUpdate === "object") {
        const cleanPuc = Object.fromEntries(
          Object.entries(u.wagonRPucUpdate).filter(([, v]) => Boolean(v)),
        );
        db.wagonR.puc = { ...db.wagonR.puc, ...cleanPuc };
      }

      if (u.wagonRFields && typeof u.wagonRFields === "object") {
        const cleanFields = Object.fromEntries(
          Object.entries(u.wagonRFields).filter(([, v]) => Boolean(v)),
        );
        db.wagonR = { ...db.wagonR, ...cleanFields };
      }

      if (u.gymUpdate && typeof u.gymUpdate === "object") {
        const cleanGym = Object.fromEntries(
          Object.entries(u.gymUpdate).filter(([, v]) => Boolean(v)),
        );
        db.houseSummary.gym = { ...db.houseSummary.gym, ...cleanGym };
      }

      if (Array.isArray(u.neighboursAdd) && u.neighboursAdd.length > 0) {
        for (const nb of u.neighboursAdd) {
          db.houseSummary.neighbours.push({
            id: `nb-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
            flat: nb.flat,
            name: nb.name,
            notes: nb.notes || undefined,
          });
        }
      }

      if (typeof u.aiSummaryContent === "string" && u.aiSummaryContent.trim()) {
        db.aiSummary = {
          ...db.aiSummary,
          content: u.aiSummaryContent.trim(),
          editedByAdmin: true,
          lastEditedAt: new Date().toISOString(),
        };
      }

      if (Array.isArray(u.measurementsAdd) && u.measurementsAdd.length > 0) {
        for (const m of u.measurementsAdd) {
          db.measurements.push({
            id: `m-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
            group: m.group || "appliances",
            label: m.label,
            dimensions: m.dimensions,
            notes: m.notes || undefined,
          });
        }
      }

      if (u.house102Fields && typeof u.house102Fields === "object") {
        const cleanFields = Object.fromEntries(
          Object.entries(u.house102Fields).filter(([, v]) => Boolean(v)),
        );
        db.house102Summary = { ...db.house102Summary, ...cleanFields };
      }

      if (u.houseSummaryFields && typeof u.houseSummaryFields === "object") {
        const cleanFields = Object.fromEntries(
          Object.entries(u.houseSummaryFields).filter(([, v]) => Boolean(v)),
        );
        db.houseSummary = { ...db.houseSummary, ...cleanFields };
      }

      if (u.gasAccountFields && typeof u.gasAccountFields === "object") {
        const cleanFields = Object.fromEntries(
          Object.entries(u.gasAccountFields).filter(
            ([, v]) => v !== undefined && v !== null && v !== "",
          ),
        );
        db.gasAccount = { ...db.gasAccount, ...cleanFields };
      }

      if (Array.isArray(u.gasEventsAdd) && u.gasEventsAdd.length > 0) {
        for (const ge of u.gasEventsAdd) {
          db.gasEvents.unshift({
            id: `evt-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
            date: ge.date || entry.date,
            time: ge.time || undefined,
            category: ge.category || "note",
            title: ge.title || entry.title,
            source: ge.source || "Manual / AI",
            amount: typeof ge.amount === "number" ? ge.amount : undefined,
            scmUsed: typeof ge.scmUsed === "number" ? ge.scmUsed : undefined,
            meterReading:
              typeof ge.meterReading === "number" ? ge.meterReading : undefined,
            balanceAfter:
              typeof ge.balanceAfter === "number" ? ge.balanceAfter : undefined,
            utrnCode: ge.utrnCode || undefined,
            a2aSynced:
              typeof ge.a2aSynced === "boolean" ? ge.a2aSynced : undefined,
            invoiceNo: ge.invoiceNo || undefined,
            txnId: ge.txnId || undefined,
            bankRef: ge.bankRef || undefined,
            dueDate: ge.dueDate || undefined,
            notes: ge.notes || "",
            images: [],
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    await writeDb(db);
    return NextResponse.json({ entry, db: await readDb() }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save section entry.";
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
      id?: string;
      title?: string;
      date?: string;
      amount?: number | null;
      notes?: string;
      attachments?: SectionAttachment[];
    };
    if (!body.id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const db = await readDb();
    const idx = db.sectionEntries.findIndex((e) => e.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }
    const cur = db.sectionEntries[idx];
    db.sectionEntries[idx] = {
      ...cur,
      title: body.title !== undefined ? body.title.trim() : cur.title,
      date: body.date !== undefined ? body.date : cur.date,
      amount:
        body.amount === null
          ? undefined
          : typeof body.amount === "number"
            ? body.amount
            : cur.amount,
      notes: body.notes !== undefined ? body.notes.trim() : cur.notes,
      attachments: Array.isArray(body.attachments)
        ? body.attachments
        : cur.attachments,
    };
    await writeDb(db);
    return NextResponse.json({ entry: db.sectionEntries[idx], db: await readDb() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update section entry.";
    return NextResponse.json({ error: message }, { status: 500 });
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

"use client";

import { useState } from "react";
import {
  Home,
  Calendar,
  IndianRupee,
  UserCheck,
  Clock,
  Image as ImageIcon,
  ArrowRight,
  Pencil,
  Trash2,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import type { HomeDb, House102SummaryInfo, UserRole } from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { patchHomeDb } from "@/lib/home-patch";
import { formatOrdinalDate } from "@/lib/date-format";

interface House102TabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenO102Images: () => void;
}

export function House102Tab({
  db,
  role,
  editMode = false,
  onDbChange,
  onOpenLightbox,
  onOpenO102Images,
}: House102TabProps) {
  const isAdmin = role === "admin";
  const info = db.house102Summary;

  const [editingSummary, setEditingSummary] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [draft, setDraft] = useState<House102SummaryInfo>(structuredClone(info));
  const [notesDraft, setNotesDraft] = useState(info.notes);
  const [saving, setSaving] = useState(false);

  const hidden = db.hiddenSections?.house102 || [];
  const isHidden = (key: string) => hidden.includes(key);

  async function toggleHideSection(key: string) {
    if (!isAdmin) return;
    const next = isHidden(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];
    const updated = await patchHomeDb({
      hiddenSections: { ...(db.hiddenSections || {}), house102: next },
    });
    onDbChange(updated);
  }

  async function saveSummary(patch: Partial<House102SummaryInfo>) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({
        house102Summary: { ...info, ...patch },
      });
      onDbChange(updated);
    } finally {
      setSaving(false);
    }
  }

  const editRing = editMode
    ? "border-indigo-300 ring-1 ring-indigo-100"
    : "border-slate-200";

  return (
    <div className="space-y-3">
      {/* Compact Header Banner */}
      <div
        className={`rounded-xl border border-indigo-200 bg-white p-3 sm:p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${editMode ? "ring-1 ring-indigo-200" : ""}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
            <Home className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                House O-102 Summary
              </h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Current Residence
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {info.status}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setDraft(structuredClone(info));
                setEditingSummary((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
              Edit Summary
            </button>
          )}
          <button
            onClick={onOpenO102Images}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition cursor-pointer shadow-xs"
          >
            <ImageIcon className="h-3 w-3" />
            O-102 Photos
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Restore Hidden Sections Bar */}
      {isAdmin && hidden.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900">
          <span>Hidden sections: {hidden.join(", ")}</span>
          <button
            type="button"
            onClick={async () => {
              const updated = await patchHomeDb({
                hiddenSections: { ...(db.hiddenSections || {}), house102: [] },
              });
              onDbChange(updated);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-800 font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Restore All
          </button>
        </div>
      )}

      {/* Inline Full Summary Editor */}
      {isAdmin && editingSummary && (
        <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-3 space-y-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Status Subtitle
              </label>
              <input
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Shifted On
              </label>
              <input
                value={draft.shiftedDate}
                onChange={(e) =>
                  setDraft({ ...draft, shiftedDate: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Monthly Rent
              </label>
              <input
                value={draft.monthlyRent}
                onChange={(e) =>
                  setDraft({ ...draft, monthlyRent: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Pay Rent To
              </label>
              <input
                value={draft.payTo}
                onChange={(e) => setDraft({ ...draft, payTo: e.target.value })}
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-semibold text-slate-500">
                Payment Window
              </label>
              <input
                value={draft.paymentWindow}
                onChange={(e) =>
                  setDraft({ ...draft, paymentWindow: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditingSummary(false)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                await saveSummary(draft);
                setEditingSummary(false);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Save Summary
            </button>
          </div>
        </div>
      )}

      {/* Compact Key Info Strip */}
      {!isHidden("cards") && (
        <div className="space-y-1.5">
          {isAdmin && editMode && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void toggleHideSection("cards")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-semibold cursor-pointer"
              >
                <EyeOff className="h-3 w-3" />
                Hide Info Cards
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <div
              className={`rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2 shadow-xs ${editMode ? "ring-1 ring-indigo-200" : ""}`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold text-indigo-800">
                <Calendar className="h-3 w-3 text-indigo-600 shrink-0" />
                Shifted On
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                {formatOrdinalDate(info.shiftedDate)}
              </div>
            </div>

            <div
              className={`rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 shadow-xs ${editMode ? "ring-1 ring-indigo-200" : ""}`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-800">
                <IndianRupee className="h-3 w-3 text-emerald-600 shrink-0" />
                Monthly Rent
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                {info.monthlyRent}
              </div>
            </div>

            <div
              className={`rounded-xl border bg-white px-3 py-2 shadow-xs ${editRing}`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <UserCheck className="h-3 w-3 text-amber-600 shrink-0" />
                Pay Rent To
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                {info.payTo}
              </div>
            </div>

            <div
              className={`rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2 shadow-xs ${editMode ? "ring-1 ring-indigo-200" : ""}`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-800">
                <Clock className="h-3 w-3 text-amber-600 shrink-0" />
                Payment Window
              </div>
              <div className="text-xs font-bold text-slate-900 mt-0.5 leading-snug">
                {info.paymentWindow}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Stay & Rent Notes Card */}
      {!isHidden("notes") && (
        <div
          className={`rounded-xl border bg-white p-3 shadow-sm ${editRing}`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-xs font-bold text-slate-900">
              Stay &amp; Rent Notes
            </h3>
            {isAdmin && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft(info.notes);
                    setEditingNotes((v) => !v);
                  }}
                  className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                  title="Edit notes"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Clear stay & rent notes?")) return;
                    await saveSummary({ notes: "" });
                  }}
                  className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Clear notes"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => void toggleHideSection("notes")}
                    className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hide notes card"
                  >
                    <EyeOff className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>
          {isAdmin && editingNotes ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingNotes(false)}
                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    await saveSummary({ notes: notesDraft });
                    setEditingNotes(false);
                  }}
                  className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed">
              {info.notes || (
                <span className="text-slate-400 italic">No notes added.</span>
              )}
            </p>
          )}
        </div>
      )}

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel */}
      <SectionAdminPanel
        section="house102"
        sectionLabel="House O-102 (Rent Receipts, Bills & Notes)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />
    </div>
  );
}

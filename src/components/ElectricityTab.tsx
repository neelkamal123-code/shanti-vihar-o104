"use client";

import { useState } from "react";
import {
  Zap,
  ExternalLink,
  Image as ImageIcon,
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  Check,
  X,
} from "lucide-react";
import type {
  ElectricityDetailRow,
  ElectricitySummaryInfo,
  HomeDb,
  UserRole,
} from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { patchHomeDb } from "@/lib/home-patch";

interface ElectricityTabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenElectricityMedia: () => void;
}

export function ElectricityTab({
  db,
  role,
  editMode = false,
  onDbChange,
  onOpenLightbox,
  onOpenElectricityMedia,
}: ElectricityTabProps) {
  const isAdmin = role === "admin";
  const info = db.electricitySummary;

  const [editingHeader, setEditingHeader] = useState(false);
  const [draft, setDraft] = useState<ElectricitySummaryInfo>(
    structuredClone(info),
  );
  const [addingDetail, setAddingDetail] = useState(false);
  const [newDetail, setNewDetail] = useState({ label: "", value: "" });
  const [editingDetailId, setEditingDetailId] = useState<string | null>(null);
  const [detailDraft, setDetailDraft] = useState<ElectricityDetailRow | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  async function savePatch(patch: Partial<ElectricitySummaryInfo>) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({
        electricitySummary: { ...info, ...patch },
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
    <div className="space-y-4">
      {/* Compact Header Banner */}
      <div
        className={`rounded-xl border bg-white p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${editRing}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Zap className="h-5 w-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              {info.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{info.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setDraft(structuredClone(info));
                setEditingHeader((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
              Edit Summary
            </button>
          )}
          <a
            href={info.portalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition"
          >
            {info.portalName}
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            onClick={onOpenElectricityMedia}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer shadow-xs"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Electricity Media
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Header & Notes Editor */}
      {isAdmin && editingHeader && (
        <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-3.5 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Page Title
              </label>
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Subtitle
              </label>
              <input
                value={draft.subtitle}
                onChange={(e) =>
                  setDraft({ ...draft, subtitle: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Portal Label
              </label>
              <input
                value={draft.portalName}
                onChange={(e) =>
                  setDraft({ ...draft, portalName: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500">
                Portal URL
              </label>
              <input
                value={draft.portalUrl}
                onChange={(e) =>
                  setDraft({ ...draft, portalUrl: e.target.value })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-semibold text-slate-500">
                Summary Notes
              </label>
              <textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditingHeader(false)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                await savePatch(draft);
                setEditingHeader(false);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Save Summary
            </button>
          </div>
        </div>
      )}

      {/* Meter Details Grid (Editable & Extensible by Admin) */}
      <div className={`rounded-xl border bg-white p-3.5 shadow-sm space-y-2.5 ${editRing}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Electricity Details &amp; Notes
          </h3>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setNewDetail({ label: "", value: "" });
                setAddingDetail((v) => !v);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Add Detail
            </button>
          )}
        </div>

        {isAdmin && addingDetail && (
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-amber-200 bg-amber-50/40 p-2">
            <input
              value={newDetail.label}
              onChange={(e) =>
                setNewDetail({ ...newDetail, label: e.target.value })
              }
              placeholder="Label (e.g. Meter No / Tariff)"
              className="flex-1 min-w-[140px] rounded border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              value={newDetail.value}
              onChange={(e) =>
                setNewDetail({ ...newDetail, value: e.target.value })
              }
              placeholder="Value"
              className="flex-1 min-w-[140px] rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
            />
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (!newDetail.label.trim() || !newDetail.value.trim()) return;
                await savePatch({
                  details: [
                    ...info.details,
                    {
                      id: `el-${Date.now()}`,
                      label: newDetail.label.trim(),
                      value: newDetail.value.trim(),
                    },
                  ],
                });
                setAddingDetail(false);
              }}
              className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {info.details.map((row) =>
            isAdmin && editingDetailId === row.id && detailDraft ? (
              <div
                key={row.id}
                className="rounded-lg border border-indigo-300 bg-indigo-50/40 p-2 space-y-1 text-xs"
              >
                <input
                  value={detailDraft.label}
                  onChange={(e) =>
                    setDetailDraft({ ...detailDraft, label: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                />
                <input
                  value={detailDraft.value}
                  onChange={(e) =>
                    setDetailDraft({ ...detailDraft, value: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-mono"
                />
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDetailId(null);
                      setDetailDraft(null);
                    }}
                    className="p-0.5 rounded bg-white border border-slate-300 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await savePatch({
                        details: info.details.map((d) =>
                          d.id === detailDraft.id ? detailDraft : d,
                        ),
                      });
                      setEditingDetailId(null);
                      setDetailDraft(null);
                    }}
                    className="p-0.5 rounded bg-emerald-600 text-white cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={row.id}
                className="group rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 flex items-start justify-between gap-1.5"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-slate-500">
                    {row.label}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 truncate">
                    {row.value}
                  </div>
                </div>
                {isAdmin && (
                  <div
                    className={`flex items-center shrink-0 ${editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDetailId(row.id);
                        setDetailDraft({ ...row });
                      }}
                      className="p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Delete "${row.label}"?`)) return;
                        await savePatch({
                          details: info.details.filter((d) => d.id !== row.id),
                        });
                      }}
                      className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            ),
          )}
        </div>

        {info.notes && (
          <p className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
            {info.notes}
          </p>
        )}
      </div>

      <SectionAdminPanel
        section="electricity"
        sectionLabel="Electricity Meter (Bills, Readings & PDFs)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />
    </div>
  );
}

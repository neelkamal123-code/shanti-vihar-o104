"use client";

import { useState } from "react";
import {
  Sparkles,
  Plus,
  Upload,
  FileText,
  Trash2,
  Loader2,
  Calendar,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  X,
  ChevronDown,
  ChevronUp,
  Pencil,
} from "lucide-react";
import type {
  HomeDb,
  ParsedSectionEntryDraft,
  SectionAttachment,
  SectionKey,
  SectionSummaryUpdates,
  UserRole,
} from "@/lib/types";
import { compressImageFile } from "@/lib/image-compress";
import { formatOrdinalDate } from "@/lib/date-format";

interface SectionAdminPanelProps {
  section: SectionKey;
  sectionLabel: string;
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
}

export function SectionAdminPanel({
  section,
  sectionLabel,
  db,
  role,
  onDbChange,
  onOpenLightbox,
}: SectionAdminPanelProps) {
  const isAdmin = role === "admin";
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [collapsed, setCollapsed] = useState(false);
  const entries = (db.sectionEntries || [])
    .filter((e) => e.section === section)
    .sort((a, b) =>
      sortOrder === "desc"
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date),
    );

  const [openMode, setOpenMode] = useState<"closed" | "ai" | "manual">("closed");
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [rawText, setRawText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<SectionAttachment[]>([]);
  const [parsedByAi, setParsedByAi] = useState(false);
  const [confidenceNote, setConfidenceNote] = useState("");
  const [modelUsed, setModelUsed] = useState("");
  const [summaryUpdates, setSummaryUpdates] =
    useState<SectionSummaryUpdates | null>(null);
  const [applyToSummary, setApplyToSummary] = useState(true);

  // Inline edit state for existing entries
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  function resetForm() {
    setFiles([]);
    setRawText("");
    setTitle("");
    setDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setNotes("");
    setAttachments([]);
    setParsedByAi(false);
    setConfidenceNote("");
    setModelUsed("");
    setSummaryUpdates(null);
    setApplyToSummary(true);
    setError("");
  }

  function addIncomingFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).filter((f) => f.size > 0);
    if (incoming.length === 0) return;
    setFiles((prev) => [...prev, ...incoming]);
  }

  async function handleParseWithAi() {
    if (files.length === 0 && !rawText.trim()) {
      setError("Drag & drop image(s)/PDF(s) or type/paste a note first.");
      return;
    }
    setParsing(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("section", section);
      for (const f of files) {
        const compressed = await compressImageFile(f, 1400, 0.8);
        fd.append("files", compressed);
      }
      if (rawText.trim()) fd.append("rawText", rawText.trim());

      const res = await fetch("/api/ai/section-parse", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const rawBody = await res.text();
      let data: {
        draft?: ParsedSectionEntryDraft;
        attachments?: SectionAttachment[];
        modelUsed?: string;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawBody);
      } catch {
        setError(
          res.ok
            ? "Invalid response from Gemini parser."
            : `Gemini parsing failed (HTTP ${res.status}). Please retry.`,
        );
        return;
      }
      if (!res.ok || !data.draft) {
        setError(data.error || "Gemini parsing failed.");
        return;
      }

      setTitle(data.draft.title || `${sectionLabel} Note`);
      setDate(data.draft.date || new Date().toISOString().slice(0, 10));
      setAmount(data.draft.amount != null ? String(data.draft.amount) : "");
      setNotes(data.draft.notes || "");
      setConfidenceNote(data.draft.confidenceNote || "");
      setModelUsed(data.modelUsed || "gemini");
      setSummaryUpdates(data.draft.summaryUpdates || null);
      setApplyToSummary(Boolean(data.draft.summaryUpdates));
      // Do NOT save AI-parsed images
      setAttachments([]);
      setFiles([]);
      setParsedByAi(true);
      setOpenMode("manual");
    } catch {
      setError("Network error while calling Gemini.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const finalAttachments: SectionAttachment[] = [...attachments];
      for (const f of files) {
        const compressed = await compressImageFile(f);
        const fd = new FormData();
        fd.append("file", compressed);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = (await upRes.json()) as { url?: string };
        if (upRes.ok && upData.url) {
          finalAttachments.push({
            url: upData.url,
            name: f.name,
            mimeType:
              f.type ||
              (f.name.toLowerCase().endsWith(".pdf")
                ? "application/pdf"
                : "image/jpeg"),
          });
        }
      }

      const res = await fetch("/api/section-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          section,
          title: title.trim(),
          date,
          amount: amount !== "" ? Number(amount) : null,
          notes: notes.trim(),
          attachments: finalAttachments,
          parsedByAi,
          summaryUpdates: applyToSummary ? summaryUpdates : null,
        }),
      });
      const rawText = await res.text();
      let data: { db?: HomeDb; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        setError(`Failed to save (HTTP ${res.status}).`);
        return;
      }
      if (!res.ok || !data.db) {
        setError(data.error || "Failed to save.");
        return;
      }
      onDbChange(data.db);
      resetForm();
      setOpenMode("closed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this note/document?")) return;
    const res = await fetch(`/api/section-entries?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { db?: HomeDb };
    if (res.ok && data.db) {
      onDbChange(data.db);
    }
  }

  async function handleSaveInlineEdit(id: string) {
    if (!editTitle.trim()) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/section-entries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          title: editTitle.trim(),
          date: editDate,
          amount: editAmount !== "" ? Number(editAmount) : null,
          notes: editNotes.trim(),
        }),
      });
      const data = (await res.json()) as { db?: HomeDb };
      if (res.ok && data.db) {
        onDbChange(data.db);
        setEditingEntryId(null);
      }
    } finally {
      setSavingEdit(false);
    }
  }

  if (!isAdmin && entries.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {sectionLabel} — Notes, PDFs &amp; AI Log ({entries.length})
          </h3>
          <p className="text-xs text-slate-500">
            Drag &amp; drop multiple images/PDFs, write notes, or parse bills
            in bulk with Gemini AI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entries.length > 0 && (
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title={collapsed ? "Expand saved logs" : "Collapse saved logs"}
              aria-label="Toggle collapse"
            >
              {collapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          )}
          {entries.length > 1 && !collapsed && (
            <button
              onClick={() =>
                setSortOrder((s) => (s === "desc" ? "asc" : "desc"))
              }
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title={
                sortOrder === "desc"
                  ? "Newest to Oldest (click to switch)"
                  : "Oldest to Newest (click to switch)"
              }
              aria-label="Toggle sort order"
            >
              {sortOrder === "desc" ? (
                <ArrowDownWideNarrow className="h-4 w-4" />
              ) : (
                <ArrowUpNarrowWide className="h-4 w-4" />
              )}
            </button>
          )}
          {isAdmin && (
            <>
              <button
                onClick={() => {
                  resetForm();
                  setOpenMode(openMode === "ai" ? "closed" : "ai");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Parse with AI (Bulk Image / PDF)
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setOpenMode(openMode === "manual" ? "closed" : "manual");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Note / Bulk Files
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* AI Parse Input Mode (Multi-file Drag & Drop) */}
      {isAdmin && openMode === "ai" && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                addIncomingFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 cursor-pointer transition text-center ${
                isDragging
                  ? "border-indigo-600 bg-indigo-100/60"
                  : "border-indigo-300 hover:border-indigo-500 bg-white"
              }`}
            >
              <Upload className="h-6 w-6 text-indigo-600 mb-1.5" />
              <span className="text-xs font-semibold text-slate-800">
                {files.length > 0
                  ? `${files.length} file${files.length > 1 ? "s" : ""} ready — drop more to add`
                  : "Drag & drop multiple images or PDFs here"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Images are read by AI only (not saved) &amp; new details merge
                into your summary
              </span>
              <input
                type="file"
                multiple
                accept="image/*,application/pdf,.pdf"
                onChange={(e) => addIncomingFiles(e.target.files)}
                className="hidden"
              />
            </label>

            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Optional text/notes for ${sectionLabel} to parse along with dropped bills/PDFs...`}
              className="w-full rounded-xl border border-indigo-200 bg-white p-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {files.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {files.map((f, idx) => (
                <span
                  key={`${f.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-indigo-200 px-2.5 py-1 text-xs text-slate-700"
                >
                  <span className="max-w-[180px] truncate font-medium">
                    {f.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenMode("closed")}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsing || (files.length === 0 && !rawText.trim())}
              onClick={handleParseWithAi}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing {files.length > 1 ? `${files.length} files` : ""} with
                  Gemini...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Extract &amp; Review
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Manual / Review Form */}
      {isAdmin && openMode === "manual" && (
        <form
          onSubmit={handleSaveEntry}
          className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-3"
        >
          {confidenceNote && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>
                <strong>Gemini ({modelUsed}):</strong> {confidenceNote} (Source
                images were NOT saved.)
              </span>
            </div>
          )}

          {summaryUpdates && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950 space-y-1.5">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToSummary}
                  onChange={(e) => setApplyToSummary(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-indigo-600"
                />
                <span>
                  <strong className="text-indigo-800">
                    Update Original Summary Automatically:
                  </strong>{" "}
                  {summaryUpdates.changesSummary ||
                    "Merge newly extracted entries/details directly into the main summary & timeline."}
                </span>
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. WagonR PUC & Insurance Bills / Rent Receipt"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount (₹, Optional)
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="3500"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attach Multiple Images or PDFs (Drag &amp; Drop or Browse)
              </label>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addIncomingFiles(e.dataTransfer.files);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                  isDragging
                    ? "border-emerald-500 bg-emerald-100/50 text-emerald-800"
                    : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400"
                }`}
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                <span>
                  Drop files here or click to add ({attachments.length + files.length}{" "}
                  attached)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => addIncomingFiles(e.target.files)}
                  className="hidden"
                />
              </label>

              {(attachments.length > 0 || files.length > 0) && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {attachments.map((att, idx) => (
                    <span
                      key={`att-${idx}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] text-emerald-800"
                    >
                      <span className="max-w-[150px] truncate">{att.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {files.map((f, idx) => (
                    <span
                      key={`f-${idx}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 px-2 py-1 text-[11px] text-slate-700"
                    >
                      <span className="max-w-[150px] truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes / Details
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write details, bill breakdown, KM reading, payment ref, etc."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setOpenMode("closed");
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : summaryUpdates && applyToSummary ? (
                "Save & Update Original Summary"
              ) : (
                "Save Entry"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Saved Entries List */}
      {!collapsed && entries.length > 0 && (
        <div className="space-y-2.5">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Calendar className="h-3 w-3" />
                    {formatOrdinalDate(entry.date)}
                  </span>
                  {entry.parsedByAi && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                      AI Parsed
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-slate-900">
                  {entry.title}
                </h4>
                {entry.notes && (
                  <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                    {entry.notes}
                  </p>
                )}

                {entry.attachments && entry.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1.5">
                    {entry.attachments.map((att, idx) =>
                      att.mimeType === "application/pdf" ||
                      att.url.toLowerCase().endsWith(".pdf") ? (
                        <a
                          key={idx}
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-semibold text-rose-800"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {att.name}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <button
                          key={idx}
                          onClick={() => onOpenLightbox(att.url)}
                          className="group relative h-16 w-16 rounded-lg overflow-hidden border border-slate-300 hover:border-emerald-500 bg-white cursor-pointer"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={att.url}
                            alt={att.name}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 flex items-end justify-end p-1">
                            <ImageIcon className="h-3 w-3 text-white drop-shadow" />
                          </div>
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>

              <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                {typeof entry.amount === "number" && (
                  <div className="text-base font-bold text-slate-900">
                    ₹{entry.amount.toLocaleString("en-IN")}
                  </div>
                )}
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEntryId(
                          editingEntryId === entry.id ? null : entry.id,
                        );
                        setEditTitle(entry.title);
                        setEditDate(entry.date);
                        setEditAmount(
                          entry.amount != null ? String(entry.amount) : "",
                        );
                        setEditNotes(entry.notes || "");
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      title="Edit entry"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {isAdmin && editingEntryId === entry.id && (
                <div className="w-full pt-2 mt-2 border-t border-indigo-200 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Title"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      placeholder="Amount ₹"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono"
                    />
                    <textarea
                      rows={2}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Notes"
                      className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingEntryId(null)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => void handleSaveInlineEdit(entry.id)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      {savingEdit ? "Saving..." : "Update"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

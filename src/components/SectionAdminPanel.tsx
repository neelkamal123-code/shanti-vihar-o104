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
} from "lucide-react";
import type {
  HomeDb,
  ParsedSectionEntryDraft,
  SectionAttachment,
  SectionKey,
  UserRole,
} from "@/lib/types";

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
  const entries = (db.sectionEntries || [])
    .filter((e) => e.section === section)
    .sort((a, b) =>
      sortOrder === "desc"
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date),
    );

  const [openMode, setOpenMode] = useState<"closed" | "ai" | "manual">("closed");
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState<SectionAttachment | null>(null);
  const [parsedByAi, setParsedByAi] = useState(false);
  const [confidenceNote, setConfidenceNote] = useState("");
  const [modelUsed, setModelUsed] = useState("");

  function resetForm() {
    setFile(null);
    setRawText("");
    setTitle("");
    setDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setNotes("");
    setAttachment(null);
    setParsedByAi(false);
    setConfidenceNote("");
    setModelUsed("");
    setError("");
  }

  async function handleParseWithAi() {
    if (!file && !rawText.trim()) {
      setError("Attach an image/PDF or type/paste a note first.");
      return;
    }
    setParsing(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("section", section);
      if (file) fd.append("file", file);
      if (rawText.trim()) fd.append("rawText", rawText.trim());

      const res = await fetch("/api/ai/section-parse", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        draft?: ParsedSectionEntryDraft;
        attachment?: SectionAttachment | null;
        modelUsed?: string;
        error?: string;
      };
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
      if (data.attachment) setAttachment(data.attachment);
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
      let finalAttachment = attachment;
      if (!finalAttachment && file) {
        const fd = new FormData();
        fd.append("file", file);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = (await upRes.json()) as {
          url?: string;
          filename?: string;
        };
        if (upRes.ok && upData.url) {
          finalAttachment = {
            url: upData.url,
            name: file.name,
            mimeType:
              file.type ||
              (file.name.toLowerCase().endsWith(".pdf")
                ? "application/pdf"
                : "image/jpeg"),
          };
        }
      }

      const res = await fetch("/api/section-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section,
          title: title.trim(),
          date,
          amount: amount !== "" ? Number(amount) : null,
          notes: notes.trim(),
          attachments: finalAttachment ? [finalAttachment] : [],
          parsedByAi,
        }),
      });
      const data = (await res.json()) as { db?: HomeDb; error?: string };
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

  if (!isAdmin && entries.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {sectionLabel} — Notes, PDFs &amp; AI Log ({entries.length})
          </h3>
          <p className="text-xs text-slate-500">
            Upload images/PDFs, write notes, or parse receipts &amp; documents
            with Gemini AI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entries.length > 1 && (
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
                Parse with AI (Image / PDF / Note)
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setOpenMode(openMode === "manual" ? "closed" : "manual");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Note / PDF / Image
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

      {/* AI Parse Input Mode */}
      {isAdmin && openMode === "ai" && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-white p-4 cursor-pointer transition text-center">
              <Upload className="h-6 w-6 text-indigo-600 mb-1.5" />
              <span className="text-xs font-semibold text-slate-800">
                {file ? file.name : "Upload Image or PDF (Optional)"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                JPG, PNG, WEBP, or PDF bill/receipt
              </span>
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Write or paste any ${sectionLabel} note, rent payment, bill text, or measurement to parse with Gemini...`}
              className="w-full rounded-xl border border-indigo-200 bg-white p-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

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
              disabled={parsing || (!file && !rawText.trim())}
              onClick={handleParseWithAi}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing with Gemini...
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
                <strong>Gemini ({modelUsed}):</strong> {confidenceNote}
              </span>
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
                placeholder="e.g. Oct Rent Paid to Sonia Dagar / Society Notice PDF"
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
                placeholder="19000"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attach Image or PDF (Optional)
              </label>
              {attachment ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-emerald-800">
                  <span className="truncate">{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="text-rose-600 hover:underline ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 file:text-slate-800"
                />
              )}
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes / Details
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write details, measurements, payment ref, etc."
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
              ) : (
                "Save Entry"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Saved Entries List */}
      {entries.length > 0 && (
        <div className="space-y-2.5">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Calendar className="h-3 w-3" />
                    {entry.date}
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
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

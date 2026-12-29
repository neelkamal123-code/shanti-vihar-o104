"use client";

import { useState } from "react";
import {
  Sparkles,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  FileText,
  AlertCircle,
} from "lucide-react";
import type {
  GasEventCategory,
  GasEventSource,
  HomeDb,
  ParsedGasEventDraft,
} from "@/lib/types";

interface AiParserModalProps {
  mode: "ai" | "manual";
  onClose: () => void;
  onSaved: (updatedDb: HomeDb) => void;
}

const CATEGORIES: { value: GasEventCategory; label: string }[] = [
  { value: "recharge", label: "Prepaid Recharge" },
  { value: "invoice", label: "Bi-Monthly Invoice" },
  { value: "bill_payment", label: "Bill Payment" },
  { value: "sms_event", label: "SMS / Meter Event" },
  { value: "meter_reading", label: "Meter / Balance Check" },
  { value: "registration", label: "One-Time Registration" },
  { value: "note", label: "General Note" },
];

const SOURCES: GasEventSource[] = [
  "HCG Portal / App",
  "Secure Meters SMS",
  "HCGDL SMS",
  "Physical Meter",
  "Manual / AI",
];

export function AiParserModal({ mode, onClose, onSaved }: AiParserModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rawText, setRawText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const [step, setStep] = useState<"input" | "review">(
    mode === "manual" ? "review" : "input",
  );

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("");
  const [category, setCategory] = useState<GasEventCategory>("recharge");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState<GasEventSource>("HCG Portal / App");
  const [amount, setAmount] = useState("");
  const [scmUsed, setScmUsed] = useState("");
  const [meterReading, setMeterReading] = useState("");
  const [balanceAfter, setBalanceAfter] = useState("");
  const [utrnCode, setUtrnCode] = useState("");
  const [a2aSynced, setA2aSynced] = useState(false);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [txnId, setTxnId] = useState("");
  const [bankRef, setBankRef] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [confidenceNote, setConfidenceNote] = useState("");
  const [updatePhysicalBalance, setUpdatePhysicalBalance] = useState("");
  const [updateAppBalance, setUpdateAppBalance] = useState("");

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    if (selected) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  }

  async function handleParseWithGemini() {
    if (!file && !rawText.trim()) {
      setError("Upload a photo/screenshot or paste SMS/log text first.");
      return;
    }
    setParsing(true);
    setError("");
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (rawText.trim()) formData.append("rawText", rawText.trim());

      const res = await fetch("/api/ai/parse", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        draft?: ParsedGasEventDraft;
        uploadedImageUrl?: string | null;
        modelUsed?: string;
        error?: string;
      };
      if (!res.ok || !data.draft) {
        setError(data.error || "Gemini parsing failed.");
        return;
      }

      const d = data.draft;
      setModelUsed(data.modelUsed || "gemini");
      // Do NOT save AI-parsed images
      setUploadedImageUrl(null);
      setFile(null);
      setPreviewUrl(null);
      setDate(d.date || new Date().toISOString().slice(0, 10));
      setTime(d.time || "");
      setCategory(d.category || "note");
      setTitle(d.title || "Parsed Gas Event");
      setSource(d.source || "Manual / AI");
      setAmount(d.amount != null ? String(d.amount) : "");
      setScmUsed(d.scmUsed != null ? String(d.scmUsed) : "");
      setMeterReading(d.meterReading != null ? String(d.meterReading) : "");
      setBalanceAfter(d.balanceAfter != null ? String(d.balanceAfter) : "");
      setUtrnCode(d.utrnCode || "");
      setA2aSynced(Boolean(d.a2aSynced));
      setInvoiceNo(d.invoiceNo || "");
      setTxnId(d.txnId || "");
      setBankRef(d.bankRef || "");
      setDueDate(d.dueDate || "");
      setNotes(d.notes || "");
      if (d.rawSms && !rawText) setRawText(d.rawSms);
      setConfidenceNote(d.confidenceNote || "");
      if (d.detectedPhysicalBalance != null) {
        setUpdatePhysicalBalance(String(d.detectedPhysicalBalance));
      }
      if (d.detectedAppBalance != null) {
        setUpdateAppBalance(String(d.detectedAppBalance));
      }
      setStep("review");
    } catch {
      setError("Network error while calling Gemini parser.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError("");

    try {
      let imageUrl = uploadedImageUrl;
      if (!imageUrl && file) {
        const fd = new FormData();
        fd.append("file", file);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = (await upRes.json()) as { url?: string };
        if (upRes.ok && upData.url) imageUrl = upData.url;
      }

      const payload = {
        date,
        time: time.trim() || undefined,
        category,
        title: title.trim(),
        source,
        amount: amount !== "" ? Number(amount) : undefined,
        scmUsed: scmUsed !== "" ? Number(scmUsed) : undefined,
        meterReading: meterReading !== "" ? Number(meterReading) : undefined,
        balanceAfter: balanceAfter !== "" ? Number(balanceAfter) : undefined,
        utrnCode: utrnCode.trim() || undefined,
        a2aSynced: category === "recharge" ? a2aSynced : undefined,
        invoiceNo: invoiceNo.trim() || undefined,
        txnId: txnId.trim() || undefined,
        bankRef: bankRef.trim() || undefined,
        dueDate: dueDate.trim() || undefined,
        notes: notes.trim(),
        rawSms: rawText.trim() || undefined,
        images: imageUrl ? [imageUrl] : [],
        isCapitalCharge: category === "registration",
        updatePhysicalBalance:
          updatePhysicalBalance !== "" ? Number(updatePhysicalBalance) : null,
        updateAppBalance:
          updateAppBalance !== "" ? Number(updateAppBalance) : null,
      };

      const res = await fetch("/api/gas/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { db?: HomeDb; error?: string };
      if (!res.ok || !data.db) {
        setError(data.error || "Failed to save event.");
        return;
      }
      onSaved(data.db);
      onClose();
    } catch {
      setError("Failed to save event.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center">
              {mode === "ai" ? (
                <Sparkles className="h-4 w-4 text-emerald-700" />
              ) : (
                <FileText className="h-4 w-4 text-emerald-700" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {mode === "ai"
                  ? "Gemini AI Log & Image Parser"
                  : "Add Gas Connection Log"}
              </h2>
              <p className="text-xs text-slate-500">
                {step === "input"
                  ? "Upload a meter photo, HCG app screenshot, or paste Secure Meters / HCGDL SMS"
                  : modelUsed
                    ? `Parsed with ${modelUsed} — review & save`
                    : "Enter details & attach optional proof image"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === "input" ? (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Upload Screenshot or Meter Photo (Optional)
                </label>
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 p-6 cursor-pointer transition">
                  <Upload className="h-7 w-7 text-emerald-600 mb-2" />
                  <span className="text-sm text-slate-800 font-medium">
                    {file ? file.name : "Click to upload image (JPG, PNG, WEBP)"}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">
                    Works with Liberty Gas 12 LCD, HCG Connect app, or SMS photos
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {previewUrl && (
                  <div className="mt-3 relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Upload preview"
                      className="h-36 rounded-xl border border-slate-200 object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Paste SMS / Natural-Language Note (Optional)
                </label>
                <textarea
                  rows={4}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Example: Dear Consumer, Vend UTRN 85496 05354 12097 11005 generated for Rs. 100 on meter Q1324374... OR 'Recharged 200 today, pressed A2A, meter shows 304.48'"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep("review")}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Skip AI, Enter Manually
                </button>
                <button
                  type="button"
                  disabled={parsing || (!file && !rawText.trim())}
                  onClick={handleParseWithGemini}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm transition cursor-pointer"
                >
                  {parsing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reading with Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Parse with Gemini AI
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEvent} className="space-y-4">
              {confidenceNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>
                    <strong>Gemini Note:</strong> {confidenceNote}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Event Title *
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. ₹200 Prepaid Recharge & A2A Sync"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as GasEventCategory)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) =>
                      setSource(e.target.value as GasEventSource)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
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
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Time (Optional)
                  </label>
                  <input
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="e.g. 11:49 AM"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="100"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Balance After (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={balanceAfter}
                    onChange={(e) => setBalanceAfter(e.target.value)}
                    placeholder="104.48"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Meter Reading (SCM)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={meterReading}
                    onChange={(e) => setMeterReading(e.target.value)}
                    placeholder="0.027"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    SCM Used
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={scmUsed}
                    onChange={(e) => setScmUsed(e.target.value)}
                    placeholder="0.025"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    20-Digit Top-Up Code (UTRN)
                  </label>
                  <input
                    value={utrnCode}
                    onChange={(e) => setUtrnCode(e.target.value)}
                    placeholder="85496 05354 12097 11005"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900"
                  />
                </div>

                {category === "recharge" && (
                  <div className="sm:col-span-2 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <input
                      id="a2a-check"
                      type="checkbox"
                      checked={a2aSynced}
                      onChange={(e) => setA2aSynced(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <label
                      htmlFor="a2a-check"
                      className="text-xs text-slate-700 cursor-pointer"
                    >
                      Synced on physical Liberty Gas 12 meter via{" "}
                      <span className="font-mono font-semibold text-emerald-700">
                        A2A
                      </span>{" "}
                      keypad
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    TXN ID / Invoice No
                  </label>
                  <input
                    value={txnId || invoiceNo}
                    onChange={(e) =>
                      category === "invoice"
                        ? setInvoiceNo(e.target.value)
                        : setTxnId(e.target.value)
                    }
                    placeholder="TXN... or Invoice No"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Bank Ref / Due Date
                  </label>
                  <input
                    value={category === "invoice" ? dueDate : bankRef}
                    onChange={(e) =>
                      category === "invoice"
                        ? setDueDate(e.target.value)
                        : setBankRef(e.target.value)
                    }
                    placeholder={
                      category === "invoice" ? "YYYY-MM-DD" : "Bank Ref No"
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-700 mb-1">
                    Also Update Physical Meter Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={updatePhysicalBalance}
                    onChange={(e) => setUpdatePhysicalBalance(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sky-700 mb-1">
                    Also Update HCG App Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={updateAppBalance}
                    onChange={(e) => setUpdateAppBalance(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="w-full rounded-xl border border-sky-300 bg-sky-50/40 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                {mode === "manual" && !uploadedImageUrl && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Attach Proof Photo / Screenshot (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 file:text-slate-800 hover:file:bg-slate-300"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Notes &amp; Details
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Log to Timeline"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

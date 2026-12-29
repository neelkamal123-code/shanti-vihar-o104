"use client";

import { useState } from "react";
import {
  Flame,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  Eye,
  EyeOff,
  Edit3,
  Save,
  Loader2,
  Phone,
  Image as ImageIcon,
  RefreshCw,
  MapPin,
  Hash,
  Wand2,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from "lucide-react";
import type { GasEvent, GasEventCategory, HomeDb, UserRole } from "@/lib/types";
import { AiParserModal } from "./AiParserModal";
import { MarkdownView } from "./MarkdownView";
import { SectionAdminPanel } from "./SectionAdminPanel";

interface GasTabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenGasMedia: () => void;
}

const CATEGORY_BADGES: Record<
  GasEventCategory,
  { label: string; className: string }
> = {
  recharge: {
    label: "Prepaid Recharge",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  invoice: {
    label: "Bi-Monthly Invoice",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  bill_payment: {
    label: "Bill Payment",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  sms_event: {
    label: "SMS / Meter Event",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  meter_reading: {
    label: "Balance / Reading",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  registration: {
    label: "Registration (One-Time)",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  note: {
    label: "Note",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
};

export function GasTab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
  onOpenGasMedia,
}: GasTabProps) {
  const isAdmin = role === "admin";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [modalMode, setModalMode] = useState<"ai" | "manual" | null>(null);

  // Admin Natural-Language Quick Command Bar
  const [nlCommand, setNlCommand] = useState("");
  const [nlRunning, setNlRunning] = useState(false);
  const [nlFeedback, setNlFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Inline Balance Editor (Admin)
  const [editingBalance, setEditingBalance] = useState(false);
  const [physBalInput, setPhysBalInput] = useState(
    String(db.gasAccount.physicalMeterBalance),
  );
  const [appBalInput, setAppBalInput] = useState(
    String(db.gasAccount.appBalance),
  );
  const [savingBal, setSavingBal] = useState(false);

  // AI Summary controls (Admin)
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState(db.aiSummary.content);
  const [savingSummary, setSavingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);

  function copyText(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  // Calculations
  const prepaidRecharges = db.gasEvents
    .filter((e) => e.category === "recharge" && !e.isCapitalCharge)
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const billPayments = db.gasEvents
    .filter((e) => e.category === "bill_payment")
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const registrationTotal = db.gasEvents
    .filter((e) => e.isCapitalCharge || e.category === "registration")
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const totalScm = db.gasEvents.reduce((sum, e) => sum + (e.scmUsed || 0), 0);
  const actualGasCost =
    totalScm *
    db.gasAccount.tariffPerScm *
    (1 + db.gasAccount.vatPercent / 100);
  const totalDeductedFromPrepaid = Math.max(
    0,
    prepaidRecharges - db.gasAccount.physicalMeterBalance,
  );
  const minBillingDelta = Math.max(0, totalDeductedFromPrepaid - actualGasCost);
  const minBiMonthlyCost =
    db.gasAccount.minScmBiMonthly * db.gasAccount.tariffPerScm;

  const pendingA2A = db.gasEvents.filter(
    (e) => e.category === "recharge" && e.a2aSynced === false,
  );

  const filteredEvents = db.gasEvents
    .filter((e) => {
      if (filter === "all") return true;
      if (filter === "sms")
        return (
          e.category === "sms_event" ||
          e.category === "meter_reading" ||
          Boolean(e.rawSms)
        );
      return e.category === filter;
    })
    .sort((a, b) => {
      const cmp =
        sortOrder === "desc"
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date);
      if (cmp !== 0) return cmp;
      return sortOrder === "desc"
        ? (b.createdAt || "").localeCompare(a.createdAt || "")
        : (a.createdAt || "").localeCompare(b.createdAt || "");
    });

  async function handleRunNlCommand(e: React.FormEvent) {
    e.preventDefault();
    if (!nlCommand.trim() || !isAdmin) return;
    setNlRunning(true);
    setNlFeedback(null);
    try {
      const res = await fetch("/api/ai/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: nlCommand.trim() }),
      });
      const data = (await res.json()) as {
        explanation?: string;
        db?: HomeDb;
        error?: string;
      };
      if (!res.ok || !data.db) {
        setNlFeedback({
          type: "err",
          text: data.error || "Could not apply update.",
        });
      } else {
        onDbChange(data.db);
        setNlCommand("");
        setNlFeedback({
          type: "ok",
          text: data.explanation || "Updated successfully!",
        });
      }
    } catch {
      setNlFeedback({ type: "err", text: "Network error calling Gemini." });
    } finally {
      setNlRunning(false);
    }
  }

  async function handleSaveBalances() {
    setSavingBal(true);
    try {
      const nowLabel = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const res = await fetch("/api/home", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gasAccount: {
            physicalMeterBalance: Number(physBalInput),
            physicalBalanceUpdatedAt: nowLabel,
            appBalance: Number(appBalInput),
            appBalanceUpdatedAt: new Date().toISOString().slice(0, 10),
          },
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as HomeDb;
        onDbChange(updated);
        setEditingBalance(false);
      }
    } finally {
      setSavingBal(false);
    }
  }

  async function toggleA2A(ev: GasEvent) {
    if (!isAdmin) return;
    const res = await fetch(`/api/gas/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a2aSynced: !ev.a2aSynced }),
    });
    if (res.ok) {
      const data = (await res.json()) as { db: HomeDb };
      onDbChange(data.db);
    }
  }

  async function deleteEvent(id: string) {
    if (!isAdmin) return;
    if (!confirm("Delete this gas log entry?")) return;
    const res = await fetch(`/api/gas/events/${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { db: HomeDb };
      onDbChange(data.db);
    }
  }

  async function handleGenerateAiSummary() {
    setGeneratingSummary(true);
    setSummaryError("");
    try {
      const res = await fetch("/api/ai/summary", { method: "POST" });
      const data = (await res.json()) as {
        aiSummary?: HomeDb["aiSummary"];
        error?: string;
      };
      if (!res.ok || !data.aiSummary) {
        setSummaryError(data.error || "Failed to generate summary.");
      } else {
        onDbChange({ ...db, aiSummary: data.aiSummary });
        setSummaryDraft(data.aiSummary.content);
        setEditingSummary(false);
      }
    } catch {
      setSummaryError("Network error calling Gemini.");
    } finally {
      setGeneratingSummary(false);
    }
  }

  async function handleSaveSummaryEdit() {
    setSavingSummary(true);
    setSummaryError("");
    try {
      const res = await fetch("/api/ai/summary", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: summaryDraft }),
      });
      const data = (await res.json()) as { aiSummary?: HomeDb["aiSummary"] };
      if (res.ok && data.aiSummary) {
        onDbChange({ ...db, aiSummary: data.aiSummary });
        setEditingSummary(false);
      }
    } finally {
      setSavingSummary(false);
    }
  }

  async function handleToggleSummaryVisibility() {
    const res = await fetch("/api/ai/summary", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibleToFamily: !db.aiSummary.visibleToFamily }),
    });
    const data = (await res.json()) as { aiSummary?: HomeDb["aiSummary"] };
    if (res.ok && data.aiSummary) {
      onDbChange({ ...db, aiSummary: data.aiSummary });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Account Identity Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Flame className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  HCG PNG Gas Connection
                </h2>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Smart Prepaid • Liberty Gas 12
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {db.gasAccount.customerName} • {db.gasAccount.address}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                <button
                  onClick={() => copyText("bp", db.gasAccount.bpNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-800 hover:border-emerald-400 cursor-pointer"
                >
                  <span className="text-slate-500">BP No:</span>
                  <span className="font-mono font-semibold">
                    {db.gasAccount.bpNumber}
                  </span>
                  {copiedKey === "bp" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>

                <button
                  onClick={() => copyText("meter", db.gasAccount.meterNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-800 hover:border-emerald-400 cursor-pointer"
                >
                  <span className="text-slate-500">Meter:</span>
                  <span className="font-mono font-semibold">
                    {db.gasAccount.meterNumber}
                  </span>
                  {copiedKey === "meter" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>

                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-700">
                  <Phone className="h-3 w-3 text-slate-500" />
                  Support: {db.gasAccount.supportPhone}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenGasMedia}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Gas Media
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a
              href={db.gasAccount.portalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 px-3.5 py-2 text-xs font-semibold text-slate-800 transition"
              title="HCG Portal requires CAPTCHA login — open to check, then update manually or via AI"
            >
              Open HCG Portal
              <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
            </a>
            {isAdmin && (
              <>
                <button
                  onClick={() => setModalMode("ai")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Scan Image / SMS
                </button>
                <button
                  onClick={() => setModalMode("manual")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Log
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Admin Natural-Language Quick Update Bar */}
      {isAdmin && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
          <form
            onSubmit={handleRunNlCommand}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex items-center gap-2 text-indigo-700 shrink-0">
              <Wand2 className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wide">
                Admin AI Quick Update
              </span>
            </div>
            <input
              value={nlCommand}
              onChange={(e) => setNlCommand(e.target.value)}
              placeholder='Type in plain English, e.g. "Recharged ₹200 today, pressed A2A, meter balance is ₹304.48" or "Update app balance to 104.48"'
              className="flex-1 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={nlRunning || !nlCommand.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
            >
              {nlRunning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Updating...
                </>
              ) : (
                "Apply with Gemini"
              )}
            </button>
          </form>
          {nlFeedback && (
            <div
              className={`mt-2.5 text-xs px-3 py-2 rounded-lg border ${
                nlFeedback.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {nlFeedback.text}
            </div>
          )}
        </div>
      )}

      {/* Pending A2A Alert Banner */}
      {pendingA2A.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <strong>{pendingA2A.length} recharge(s)</strong> pending{" "}
            <span className="font-mono font-bold">A2A</span> sync on the
            physical Liberty Gas 12 meter keypad!
          </span>
        </div>
      )}

      {/* Dual-Balance & Tariff KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Physical Meter Balance */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">
              Physical Meter Balance
            </span>
            {isAdmin && !editingBalance && (
              <button
                onClick={() => {
                  setPhysBalInput(String(db.gasAccount.physicalMeterBalance));
                  setAppBalInput(String(db.gasAccount.appBalance));
                  setEditingBalance(true);
                }}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Update
              </button>
            )}
          </div>
          {editingBalance ? (
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 w-16">Meter ₹</span>
                <input
                  type="number"
                  step="0.01"
                  value={physBalInput}
                  onChange={(e) => setPhysBalInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 w-16">App ₹</span>
                <input
                  type="number"
                  step="0.01"
                  value={appBalInput}
                  onChange={(e) => setAppBalInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleSaveBalances}
                  disabled={savingBal}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingBal ? "..." : "Save"}
                </button>
                <button
                  onClick={() => setEditingBalance(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-3xl font-bold text-slate-900 mt-1.5">
                ₹{db.gasAccount.physicalMeterBalance.toFixed(2)}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Press <code className="font-mono font-bold text-emerald-700">077</code> on meter • Updated{" "}
                {db.gasAccount.physicalBalanceUpdatedAt}
              </p>
            </>
          )}
        </div>

        {/* HCG App / Portal Balance */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-sky-700">
            HCG App / Portal Balance
          </span>
          <div className="text-3xl font-bold text-slate-900 mt-1.5">
            ₹{db.gasAccount.appBalance.toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            As on {db.gasAccount.appBalanceUpdatedAt} • Lags behind{" "}
            <span className="font-mono font-semibold text-slate-700">A2A</span>{" "}
            sync
          </p>
        </div>

        {/* Prepaid Deduction & 4 SCM Watchdog */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <span className="text-xs font-semibold text-amber-800">
            4 SCM Min-Billing Watchdog
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-1.5">
            ₹{totalDeductedFromPrepaid.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-500">deducted</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
            Actual gas: {totalScm.toFixed(3)} SCM (~₹{actualGasCost.toFixed(2)}) •
            Min-billing delta: ~₹{minBillingDelta.toFixed(2)} (Rule:{" "}
            {db.gasAccount.minScmBiMonthly} SCM = ₹{minBiMonthlyCost.toFixed(2)})
          </p>
        </div>

        {/* Total Outflow Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-700">
            Total Paid Breakdown
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-1.5">
            ₹{(prepaidRecharges + billPayments).toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-500">gas ops</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Recharges: ₹{prepaidRecharges.toFixed(0)} • Bills: ₹
            {billPayments.toFixed(0)} • Reg (separate): ₹
            {registrationTotal.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Keypad Quick-Reference & HCG Local Office Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-start gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Hash className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="space-y-1.5 text-xs">
            <h3 className="font-bold text-slate-900">
              Liberty Gas 12 Keypad Codes
            </h3>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-emerald-900">
                <code className="font-mono font-bold text-emerald-700">
                  {db.gasAccount.balanceCheckCode}
                </code>
                Check Remaining Balance
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-indigo-900">
                <code className="font-mono font-bold text-indigo-700">
                  {db.gasAccount.syncRechargeCode}
                </code>
                Wake Meter &amp; Sync Online Recharge
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <MapPin className="h-4 w-4 text-rose-600" />
            </div>
            <div className="text-xs space-y-1">
              <h3 className="font-bold text-slate-900">
                HCG Local Office (Gurugram)
              </h3>
              <p className="text-slate-600">{db.gasAccount.officeAddress}</p>
              <p className="text-[11px] text-slate-500">
                {db.gasAccount.officeTimings}
              </p>
            </div>
          </div>
          <a
            href={db.gasAccount.officeMapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 shrink-0 transition"
          >
            Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* AI Summary Card (Proper Markdown Preview + Admin Edit & Visibility Toggle) */}
      {(isAdmin || db.aiSummary.visibleToFamily) && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    AI Status Summary
                  </h3>
                  {db.aiSummary.editedByAdmin && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Edited by Admin
                    </span>
                  )}
                  {isAdmin && (
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        db.aiSummary.visibleToFamily
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {db.aiSummary.visibleToFamily
                        ? "Visible to Family"
                        : "Hidden from Family"}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {db.aiSummary.lastEditedAt
                    ? `Updated ${new Date(db.aiSummary.lastEditedAt).toLocaleString("en-IN")}`
                    : "Generated by Gemini"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSummaryCollapsed((c) => !c)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer"
                title={summaryCollapsed ? "Expand summary" : "Collapse summary"}
              >
                {summaryCollapsed ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={handleToggleSummaryVisibility}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    {db.aiSummary.visibleToFamily ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                        Shown to Family
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        Hidden
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setSummaryDraft(db.aiSummary.content);
                      setSummaryCollapsed(false);
                      setEditingSummary(!editingSummary);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-amber-600" />
                    {editingSummary ? "Cancel Edit" : "Edit"}
                  </button>
                  <button
                    onClick={handleGenerateAiSummary}
                    disabled={generatingSummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                  >
                    {generatingSummary ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        Regenerate with Gemini
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {!summaryCollapsed && (
            <>
              {summaryError && (
                <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {summaryError}
                </div>
              )}

              {editingSummary && isAdmin ? (
                <div className="space-y-2.5">
                  <textarea
                    rows={8}
                    value={summaryDraft}
                    onChange={(e) => setSummaryDraft(e.target.value)}
                    className="w-full rounded-xl border border-indigo-300 bg-slate-50 p-3.5 text-sm text-slate-900 font-mono leading-relaxed focus:bg-white focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleSaveSummaryEdit}
                      disabled={savingSummary}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingSummary ? "Saving..." : "Save Summary"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
                  <MarkdownView
                    content={db.aiSummary.content || "No summary published yet."}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Unified Chronological Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Chronological Gas Timeline ({filteredEvents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Unified ledger of Prepaid Recharges, Bi-Monthly Invoices, HCGDL
              &amp; Secure Meters SMS logs
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() =>
                setSortOrder((s) => (s === "desc" ? "asc" : "desc"))
              }
              className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              title={
                sortOrder === "desc"
                  ? "Newest to Oldest (click to switch)"
                  : "Oldest to Newest (click to switch)"
              }
              aria-label="Toggle chronological sort order"
            >
              {sortOrder === "desc" ? (
                <ArrowDownWideNarrow className="h-4 w-4" />
              ) : (
                <ArrowUpNarrowWide className="h-4 w-4" />
              )}
            </button>
            {[
              { id: "all", label: "All" },
              { id: "recharge", label: "Recharges" },
              { id: "invoice", label: "Invoices" },
              { id: "bill_payment", label: "Bill Payments" },
              { id: "sms", label: "SMS & Meter" },
              { id: "registration", label: "Registration" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filter === tab.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredEvents.map((ev) => {
            const badge = CATEGORY_BADGES[ev.category] || CATEGORY_BADGES.note;
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 hover:border-slate-300 transition"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-medium text-slate-500">
                        {ev.date}
                        {ev.time ? ` • ${ev.time}` : ""}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                        {ev.source}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900">
                      {ev.title}
                    </h4>

                    {ev.notes && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {ev.notes}
                      </p>
                    )}

                    {/* Metadata Chips */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      {ev.utrnCode && (
                        <button
                          onClick={() => copyText(ev.id, ev.utrnCode!)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-emerald-800 font-mono font-semibold cursor-pointer"
                          title="Copy 20-digit Top-Up Code"
                        >
                          UTRN: {ev.utrnCode}
                          {copiedKey === ev.id ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-emerald-600" />
                          )}
                        </button>
                      )}

                      {ev.category === "recharge" && (
                        <button
                          onClick={() => toggleA2A(ev)}
                          disabled={!isAdmin}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border font-semibold ${
                            ev.a2aSynced
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : "bg-amber-50 border-amber-200 text-amber-800"
                          } ${isAdmin ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
                        >
                          {ev.a2aSynced ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              A2A Synced
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3" />
                              Pending A2A Sync
                            </>
                          )}
                        </button>
                      )}

                      {ev.invoiceNo && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-slate-700 font-mono">
                          Inv: {ev.invoiceNo}
                        </span>
                      )}
                      {ev.txnId && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-slate-700 font-mono">
                          TXN: {ev.txnId}
                        </span>
                      )}
                      {ev.bankRef && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-slate-700 font-mono">
                          Bank Ref: {ev.bankRef}
                        </span>
                      )}
                      {typeof ev.meterReading === "number" && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-slate-700">
                          Reading: {ev.meterReading} SCM
                        </span>
                      )}
                      {typeof ev.scmUsed === "number" && (
                        <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-slate-700">
                          Used: {ev.scmUsed} SCM
                        </span>
                      )}
                    </div>

                    {/* Attached Proof Images */}
                    {ev.images && ev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {ev.images.map((imgUrl) => (
                          <button
                            key={imgUrl}
                            onClick={() => onOpenLightbox(imgUrl)}
                            className="group relative h-16 w-16 rounded-lg overflow-hidden border border-slate-300 hover:border-emerald-500 transition cursor-pointer bg-white"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt="Proof"
                              className="h-full w-full object-cover group-hover:scale-105 transition"
                            />
                            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 flex items-end justify-end p-1">
                              <ImageIcon className="h-3 w-3 text-white drop-shadow" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Amount + Delete */}
                  <div className="flex md:flex-col items-end justify-between gap-2 shrink-0">
                    <div className="text-right">
                      {typeof ev.amount === "number" && (
                        <div className="text-lg font-bold text-slate-900">
                          ₹
                          {ev.amount.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                      )}
                      {typeof ev.balanceAfter === "number" && (
                        <div className="text-[11px] font-semibold text-emerald-700">
                          Bal: ₹{ev.balanceAfter.toFixed(2)}
                        </div>
                      )}
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete log"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel */}
      <SectionAdminPanel
        section="gas"
        sectionLabel="Gas Connection — Extra PDFs, Bills & Notes"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />

      {modalMode && (
        <AiParserModal
          mode={modalMode}
          onClose={() => setModalMode(null)}
          onSaved={(updatedDb) => onDbChange(updatedDb)}
        />
      )}
    </div>
  );
}

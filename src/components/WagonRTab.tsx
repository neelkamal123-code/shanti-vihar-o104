"use client";

import { useState } from "react";
import {
  Car,
  Copy,
  Check,
  ShieldCheck,
  Wrench,
  BatteryCharging,
  Disc,
  ExternalLink,
  Image as ImageIcon,
  ArrowRight,
  Calendar,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Leaf,
  FileText,
  Upload,
  FolderSearch,
  Link2,
  X,
  Loader2,
  Pencil,
  Trash2,
  Plus,
  IdCard,
  CreditCard,
  EyeOff,
  RotateCcw,
  Gauge,
  Sparkles,
  CheckCircle2,
  XCircle,
  ClipboardList,
  AlertCircle,
} from "lucide-react";
import type {
  HomeDb,
  UserRole,
  WagonRInsurance,
  WagonRInsuranceSummary,
  WagonRPucInfo,
  WagonRSpecs,
  WagonRSummaryInfo,
  WagonRTimelineEvent,
} from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { compressImageFile } from "@/lib/image-compress";
import { patchHomeDb } from "@/lib/home-patch";
import { formatOrdinalDate } from "@/lib/date-format";

interface WagonRTabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenWagonRMedia: () => void;
}

const EVENT_BADGE: Record<
  WagonRTimelineEvent["category"],
  { label: string; className: string }
> = {
  rc: { label: "RC", className: "bg-slate-100 text-slate-700 border-slate-300" },
  purchase: {
    label: "Purchase",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  service: {
    label: "Service",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  tyre: {
    label: "Tyre",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  battery: {
    label: "Battery",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  insurance: {
    label: "Insurance",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  puc: {
    label: "PUC",
    className: "bg-lime-50 text-lime-800 border-lime-300",
  },
  maintenance: {
    label: "Maintenance",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
};

type BannerDocType = "rc" | "license" | "history";

export function WagonRTab({
  db,
  role,
  editMode = false,
  onDbChange,
  onOpenLightbox,
  onOpenWagonRMedia,
}: WagonRTabProps) {
  const car = db.wagonR;
  const isAdmin = role === "admin";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [saving, setSaving] = useState(false);

  // Document modals (RC, License, Pre-Purchase History, Insurance Policy)
  const [activeDocModal, setActiveDocModal] = useState<BannerDocType | null>(
    null,
  );
  const [uploadingBannerDoc, setUploadingBannerDoc] = useState(false);
  const [bannerDocError, setBannerDocError] = useState("");
  const [docPickerSearch, setDocPickerSearch] = useState("");
  const [linkingIns, setLinkingIns] = useState<WagonRInsurance | null>(null);
  const [uploadingInsDoc, setUploadingInsDoc] = useState(false);

  // Insurance Policy Summary Modal (AI + Manual Edit)
  const [summaryInsId, setSummaryInsId] = useState<string | null>(null);
  const [summarizingIns, setSummarizingIns] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [editingInsSummary, setEditingInsSummary] = useState(false);
  const [insSummaryDraft, setInsSummaryDraft] = useState<{
    policyType: string;
    policyNumber: string;
    addOnsText: string;
    coveredText: string;
    notCoveredText: string;
    claimNotes: string;
  }>({
    policyType: "",
    policyNumber: "",
    addOnsText: "",
    coveredText: "",
    notCoveredText: "",
    claimNotes: "",
  });

  const activeSummaryIns = summaryInsId
    ? car.insurances.find((i) => i.id === summaryInsId) || null
    : null;

  // Inline section editors
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerDraft, setHeaderDraft] = useState({
    regNo: car.regNo,
    model: car.model,
    chassisNo: car.chassisNo,
    engineNo: car.engineNo,
    purchaseDate: car.purchaseDate,
    purchasePrice: car.purchasePrice,
    purchaseKm: car.purchaseKm,
    purchasedFrom: car.purchasedFrom,
    rcRegDate: car.rcRegDate,
    rcValidUpto: car.rcValidUpto,
  });

  // Insurance inline add/edit
  const [editingInsId, setEditingInsId] = useState<string | null>(null);
  const [insDraft, setInsDraft] = useState<WagonRInsurance | null>(null);

  // PUC inline edit
  const [editingPuc, setEditingPuc] = useState(false);
  const [pucDraft, setPucDraft] = useState<WagonRPucInfo>(structuredClone(car.puc));
  const [uploadingPucImg, setUploadingPucImg] = useState(false);

  // Bosch / Battery / Tyre inline edits
  const defaultSpecs: WagonRSpecs = {
    variant: car.specs?.variant || "VXI 1L P",
    power: car.specs?.power || "66 bhp",
    topSpeed: car.specs?.topSpeed || "152 kmph",
    cubicCapacity: car.specs?.cubicCapacity || "998 cc",
    cylinders: car.specs?.cylinders || "3",
    seatingCapacity: car.specs?.seatingCapacity || "5 Seats",
    unladenWeight: car.specs?.unladenWeight || "885 kg",
    vehicleClass: car.specs?.vehicleClass || "LMV",
    emissionNorm: car.specs?.emissionNorm || "BS 4",
    registrationAuthority: car.specs?.registrationAuthority || "Vasant Vihar",
  };
  const [editingSpecs, setEditingSpecs] = useState(false);
  const [specsDraft, setSpecsDraft] = useState<WagonRSpecs>(defaultSpecs);

  const [editingBosch, setEditingBosch] = useState(false);
  const [boschDraft, setBoschDraft] = useState({
    boschName: car.boschName,
    boschLocation: car.boschLocation,
    boschUrl: car.boschUrl,
    boschMembershipNo: car.boschMembershipNo,
    boschFirstServiceDate: car.boschFirstServiceDate,
    boschValidUpto: car.boschValidUpto,
  });

  const [editingBattery, setEditingBattery] = useState(false);
  const [batteryDraft, setBatteryDraft] = useState(car.batterySummary);

  const [addingTyreNote, setAddingTyreNote] = useState(false);
  const [newTyreNote, setNewTyreNote] = useState("");

  // Timeline inline add/edit
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventDraft, setEventDraft] = useState<WagonRTimelineEvent | null>(null);

  const hidden = db.hiddenSections?.wagonr || [];
  const isHidden = (key: string) => hidden.includes(key);

  async function toggleHideSection(key: string) {
    if (!isAdmin) return;
    const next = isHidden(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];
    const updated = await patchHomeDb({
      hiddenSections: { ...(db.hiddenSections || {}), wagonr: next },
    });
    onDbChange(updated);
  }

  async function saveCarPatch(patch: Partial<WagonRSummaryInfo>) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({ wagonR: { ...car, ...patch } });
      onDbChange(updated);
    } finally {
      setSaving(false);
    }
  }

  function openDocument(url: string, mimeType?: string) {
    const isPdf =
      mimeType === "application/pdf" || url.toLowerCase().endsWith(".pdf");
    if (isPdf) {
      window.open(url, "_blank", "noreferrer");
    } else {
      onOpenLightbox(url);
    }
  }

  async function saveBannerDoc(
    docType: BannerDocType,
    doc: { url: string; name: string; mimeType: string } | null,
  ) {
    setBannerDocError("");
    try {
      if (docType === "rc") {
        await saveCarPatch({
          rcDocUrl: doc?.url || "",
          rcDocName: doc?.name || "",
          rcDocMimeType: doc?.mimeType || "",
        });
      } else if (docType === "license") {
        await saveCarPatch({
          licenseDocUrl: doc?.url || "",
          licenseDocName: doc?.name || "",
          licenseDocMimeType: doc?.mimeType || "",
        });
      } else {
        await saveCarPatch({
          prePurchaseHistoryPdfUrl: doc?.url || "",
          prePurchaseHistoryPdfName: doc?.name || "",
        });
      }
      setActiveDocModal(null);
    } catch (err) {
      setBannerDocError(
        err instanceof Error ? err.message : "Failed to save document link.",
      );
    }
  }

  async function handleUploadBannerDoc(docType: BannerDocType, file: File | null) {
    if (!file) return;
    setUploadingBannerDoc(true);
    setBannerDocError("");
    try {
      const ready = await compressImageFile(file);
      const fd = new FormData();
      fd.append("files", ready);
      fd.append("category", "wagonr");
      fd.append("roomTag", "bills");
      fd.append(
        "title",
        docType === "rc"
          ? `WagonR RC (${car.regNo})`
          : docType === "license"
            ? "Driving License"
            : "WagonR Complete Service History (Before Purchase)",
      );
      const upRes = await fetch("/api/media", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const upData = (await upRes.json()) as {
        items?: Array<{ url: string; title: string; mimeType?: string }>;
        error?: string;
      };
      const uploaded = upData.items?.[0];
      if (!upRes.ok || !uploaded) {
        setBannerDocError(upData.error || "Upload failed.");
        return;
      }
      await saveBannerDoc(docType, {
        url: uploaded.url,
        name: file.name,
        mimeType:
          uploaded.mimeType ||
          (file.name.toLowerCase().endsWith(".pdf")
            ? "application/pdf"
            : "image/jpeg"),
      });
    } catch (err) {
      setBannerDocError(
        err instanceof Error ? err.message : "Upload failed.",
      );
    } finally {
      setUploadingBannerDoc(false);
    }
  }

  async function saveInsuranceDoc(
    insuranceId: string,
    doc: { url: string; name: string; mimeType: string } | null,
  ) {
    const res = await fetch("/api/wagonr/insurance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        insuranceId,
        documentUrl: doc?.url || null,
        documentName: doc?.name || null,
        documentMimeType: doc?.mimeType || null,
      }),
    });
    const data = (await res.json()) as { db?: HomeDb };
    if (res.ok && data.db) {
      onDbChange(data.db);
      setLinkingIns(null);
    }
  }

  async function handleUploadInsuranceDoc(file: File | null) {
    if (!file || !linkingIns) return;
    setUploadingInsDoc(true);
    try {
      const readyFile = await compressImageFile(file);
      const fd = new FormData();
      fd.append("files", readyFile);
      fd.append("category", "wagonr");
      fd.append("roomTag", "bills");
      fd.append("title", `${linkingIns.label} (${linkingIns.provider}) Policy`);
      const upRes = await fetch("/api/media", { method: "POST", body: fd });
      const upData = (await upRes.json()) as {
        items?: Array<{ url: string; title: string; mimeType?: string }>;
      };
      const uploaded = upData.items?.[0];
      if (upRes.ok && uploaded) {
        await saveInsuranceDoc(linkingIns.id, {
          url: uploaded.url,
          name: file.name,
          mimeType:
            uploaded.mimeType ||
            (file.name.toLowerCase().endsWith(".pdf")
              ? "application/pdf"
              : "image/jpeg"),
        });
      }
    } finally {
      setUploadingInsDoc(false);
    }
  }

  async function handleSaveInsurance() {
    if (!insDraft) return;
    const exists = car.insurances.some((i) => i.id === insDraft.id);
    let next = exists
      ? car.insurances.map((i) => (i.id === insDraft.id ? insDraft : i))
      : [...car.insurances, insDraft];
    if (insDraft.active) {
      next = next.map((i) => ({ ...i, active: i.id === insDraft.id }));
    }
    await saveCarPatch({ insurances: next });
    setEditingInsId(null);
    setInsDraft(null);
  }

  async function handleDeleteInsurance(id: string) {
    if (!confirm("Delete this insurance record?")) return;
    await saveCarPatch({
      insurances: car.insurances.filter((i) => i.id !== id),
    });
  }

  function openSummaryModal(ins: WagonRInsurance) {
    setSummaryError("");
    setEditingInsSummary(false);
    setSummaryInsId(ins.id);
  }

  function startManualSummaryEdit(ins: WagonRInsurance) {
    const s = ins.summary;
    setInsSummaryDraft({
      policyType: s?.policyType || "",
      policyNumber: s?.policyNumber || "",
      addOnsText: (s?.addOns || []).join("\n"),
      coveredText: (s?.covered || []).join("\n"),
      notCoveredText: (s?.notCovered || []).join("\n"),
      claimNotes: s?.claimNotes || "",
    });
    setSummaryError("");
    setEditingInsSummary(true);
  }

  async function handleAiSummarizeInsurance(
    ins: WagonRInsurance,
    uploadedFile?: File | null,
  ) {
    if (!isAdmin) return;
    setSummarizingIns(true);
    setSummaryError("");
    try {
      let res: Response;
      if (uploadedFile) {
        const ready = await compressImageFile(uploadedFile, 1600, 0.82);
        const fd = new FormData();
        fd.append("insuranceId", ins.id);
        fd.append("file", ready);
        res = await fetch("/api/wagonr/insurance/summarize", {
          method: "POST",
          credentials: "same-origin",
          body: fd,
        });
      } else {
        res = await fetch("/api/wagonr/insurance/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ insuranceId: ins.id }),
        });
      }
      const raw = await res.text();
      let data: { db?: HomeDb; error?: string } = {};
      try {
        data = JSON.parse(raw);
      } catch {
        setSummaryError(
          `Failed to summarize policy (HTTP ${res.status}). Please retry.`,
        );
        return;
      }
      if (!res.ok || !data.db) {
        setSummaryError(data.error || "Failed to summarize insurance policy.");
        return;
      }
      onDbChange(data.db);
      setEditingInsSummary(false);
    } catch {
      setSummaryError("Network error while summarizing insurance policy.");
    } finally {
      setSummarizingIns(false);
    }
  }

  async function handleSaveManualSummary(ins: WagonRInsurance) {
    if (!isAdmin) return;
    setSaving(true);
    setSummaryError("");
    try {
      const splitLines = (t: string) =>
        t
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean);

      const summary: WagonRInsuranceSummary = {
        policyType: insSummaryDraft.policyType.trim() || "Motor Insurance",
        policyNumber: insSummaryDraft.policyNumber.trim() || undefined,
        addOns: splitLines(insSummaryDraft.addOnsText),
        covered: splitLines(insSummaryDraft.coveredText),
        notCovered: splitLines(insSummaryDraft.notCoveredText),
        claimNotes: insSummaryDraft.claimNotes.trim() || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      const res = await fetch("/api/wagonr/insurance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ insuranceId: ins.id, summary }),
      });
      const data = (await res.json()) as { db?: HomeDb; error?: string };
      if (!res.ok || !data.db) {
        setSummaryError(data.error || "Failed to save summary.");
        return;
      }
      onDbChange(data.db);
      setEditingInsSummary(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleClearInsuranceSummary(ins: WagonRInsurance) {
    if (!isAdmin) return;
    if (!confirm("Delete the saved summary for this insurance policy?")) return;
    const res = await fetch("/api/wagonr/insurance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ insuranceId: ins.id, summary: null }),
    });
    const data = (await res.json()) as { db?: HomeDb };
    if (res.ok && data.db) {
      onDbChange(data.db);
      setEditingInsSummary(false);
    }
  }

  async function handleUploadPucImg(file: File | null) {
    if (!file) return;
    setUploadingPucImg(true);
    try {
      const ready = await compressImageFile(file);
      const fd = new FormData();
      fd.append("file", ready);
      fd.append("prefix", "wagonr-puc");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) {
        setPucDraft((prev) => ({ ...prev, imageUrl: data.url }));
      }
    } finally {
      setUploadingPucImg(false);
    }
  }

  async function handleSaveEvent() {
    if (!eventDraft) return;
    const exists = car.timeline.some((e) => e.id === eventDraft.id);
    const next = exists
      ? car.timeline.map((e) => (e.id === eventDraft.id ? eventDraft : e))
      : [...car.timeline, eventDraft];
    await saveCarPatch({ timeline: next });
    setEditingEventId(null);
    setEventDraft(null);
  }

  async function handleDeleteEvent(id: string) {
    if (!confirm("Delete this timeline event?")) return;
    await saveCarPatch({
      timeline: car.timeline.filter((e) => e.id !== id),
    });
  }

  function copyText(key: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  const orderedTimeline = [...car.timeline]
    .sort((a, b) =>
      sortOrder === "asc"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date),
    )
    .filter((e) => (filter === "all" ? true : e.category === filter));

  const editRing = editMode
    ? "border-indigo-300 ring-1 ring-indigo-100"
    : "border-slate-200";

  const bannerDocTitle =
    activeDocModal === "rc"
      ? "Vehicle RC (Registration Certificate)"
      : activeDocModal === "license"
        ? "Driving License"
        : "Pre-Purchase Service History PDF";

  const currentBannerDocUrl =
    activeDocModal === "rc"
      ? car.rcDocUrl
      : activeDocModal === "license"
        ? car.licenseDocUrl
        : car.prePurchaseHistoryPdfUrl;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Banner */}
      <div
        className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 ${editRing}`}
      >
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
            <Car className="h-5 w-5 sm:h-6 sm:w-6 text-sky-600" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Car — WagonR ({car.regNo})
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                {car.purchasePrice} • {car.purchaseKm}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setHeaderDraft({
                      regNo: car.regNo,
                      model: car.model,
                      chassisNo: car.chassisNo,
                      engineNo: car.engineNo,
                      purchaseDate: car.purchaseDate,
                      purchasePrice: car.purchasePrice,
                      purchaseKm: car.purchaseKm,
                      purchasedFrom: car.purchasedFrom,
                      rcRegDate: car.rcRegDate,
                      rcValidUpto: car.rcValidUpto,
                    });
                    setEditingHeader((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  Edit Info
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Purchased {formatOrdinalDate(car.purchaseDate)} from{" "}
              {car.purchasedFrom} • RC Valid: {formatOrdinalDate(car.rcRegDate)}{" "}
              – {formatOrdinalDate(car.rcValidUpto)}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
              <button
                onClick={() => copyText("reg", car.regNo)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-800 hover:border-sky-400 cursor-pointer"
              >
                <span className="text-slate-500">Reg:</span>
                <span className="font-mono font-semibold">{car.regNo}</span>
                {copiedKey === "reg" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              <button
                onClick={() => copyText("ch", car.chassisNo)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-800 hover:border-sky-400 cursor-pointer"
              >
                <span className="text-slate-500">CH:</span>
                <span className="font-mono font-semibold text-[11px]">
                  {car.chassisNo}
                </span>
                {copiedKey === "ch" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              <button
                onClick={() => copyText("en", car.engineNo)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-800 hover:border-sky-400 cursor-pointer"
              >
                <span className="text-slate-500">EN:</span>
                <span className="font-mono font-semibold text-[11px]">
                  {car.engineNo}
                </span>
                {copiedKey === "en" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Top Banner Right Actions: RC & License (left of WagonR Bills & Photos) + History + Bills & Photos */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* RC Link / Upload */}
          {car.rcDocUrl ? (
            <div className="inline-flex items-center rounded-xl border border-emerald-200 bg-emerald-50 overflow-hidden">
              <button
                type="button"
                onClick={() => openDocument(car.rcDocUrl!, car.rcDocMimeType)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                title={car.rcDocName || "Open RC Document"}
              >
                <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                RC
                <ExternalLink className="h-3 w-3" />
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setBannerDocError("");
                    setDocPickerSearch("");
                    setActiveDocModal("rc");
                  }}
                  className="px-2 py-2 border-l border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  title="Change or link RC from Media"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setBannerDocError("");
                  setDocPickerSearch("");
                  setActiveDocModal("rc");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-2 text-xs font-semibold text-emerald-800 transition cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" />
                Link / Upload RC
              </button>
            )
          )}

          {/* Driving License Link / Upload */}
          {car.licenseDocUrl ? (
            <div className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  openDocument(car.licenseDocUrl!, car.licenseDocMimeType)
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                title={car.licenseDocName || "Open Driving License"}
              >
                <IdCard className="h-3.5 w-3.5 text-amber-600" />
                License
                <ExternalLink className="h-3 w-3" />
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setBannerDocError("");
                    setDocPickerSearch("");
                    setActiveDocModal("license");
                  }}
                  className="px-2 py-2 border-l border-amber-200 text-amber-700 hover:bg-amber-100 cursor-pointer"
                  title="Change or link License from Media"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setBannerDocError("");
                  setDocPickerSearch("");
                  setActiveDocModal("license");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2.5 py-2 text-xs font-semibold text-amber-800 transition cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" />
                Link / Upload License
              </button>
            )
          )}

          {/* Pre-Purchase History PDF */}
          {car.prePurchaseHistoryPdfUrl ? (
            <div className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 overflow-hidden">
              <a
                href={car.prePurchaseHistoryPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition"
                title={
                  car.prePurchaseHistoryPdfName ||
                  "Complete Service History (Before Purchase)"
                }
              >
                <FileText className="h-3.5 w-3.5 text-rose-600" />
                History PDF
                <ExternalLink className="h-3 w-3" />
              </a>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveDocModal("history")}
                  className="px-2 py-2 border-l border-rose-200 text-rose-700 hover:bg-rose-100 cursor-pointer"
                  title="Change or remove History PDF"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => setActiveDocModal("history")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-2 text-xs font-semibold text-indigo-800 transition cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                History PDF
              </button>
            )
          )}

          {/* WagonR Bills & Photos */}
          <button
            onClick={onOpenWagonRMedia}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            WagonR Bills &amp; Photos
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Vehicle Header Editor */}
      {isAdmin && editingHeader && (
        <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-3.5 space-y-2.5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(
              [
                ["regNo", "Reg No"],
                ["model", "Model"],
                ["chassisNo", "Chassis No"],
                ["engineNo", "Engine No"],
                ["purchaseDate", "Purchase Date"],
                ["purchasePrice", "Purchase Price"],
                ["purchaseKm", "Purchase KM"],
                ["purchasedFrom", "Purchased From"],
                ["rcRegDate", "RC Reg Date"],
                ["rcValidUpto", "RC Valid Upto"],
              ] as [keyof typeof headerDraft, string][]
            ).map(([k, lbl]) => (
              <div key={k}>
                <label className="text-[10px] font-semibold text-slate-500">
                  {lbl}
                </label>
                <input
                  value={headerDraft[k]}
                  onChange={(e) =>
                    setHeaderDraft({ ...headerDraft, [k]: e.target.value })
                  }
                  className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
            ))}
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
                await saveCarPatch(headerDraft);
                setEditingHeader(false);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Save Vehicle Info
            </button>
          </div>
        </div>
      )}

      {/* Restore Hidden Sections */}
      {isAdmin && hidden.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900">
          <span>Hidden sections: {hidden.join(", ")}</span>
          <button
            type="button"
            onClick={async () => {
              const updated = await patchHomeDb({
                hiddenSections: { ...(db.hiddenSections || {}), wagonr: [] },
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

      {/* Compact Vehicle Specifications & RC Details */}
      {!isHidden("specs") && (
        <div
          className={`rounded-2xl border bg-white p-3.5 sm:p-4 shadow-sm space-y-2.5 ${editRing}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900">
              <Gauge className="h-4 w-4 text-sky-600" />
              Vehicle Specifications &amp; RC Details
            </div>
            {isAdmin && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSpecsDraft(defaultSpecs);
                    setEditingSpecs((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  Edit Specs
                </button>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => void toggleHideSection("specs")}
                    className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hide specs card"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {isAdmin && editingSpecs ? (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    ["variant", "Variant"],
                    ["power", "Power"],
                    ["topSpeed", "Top Speed"],
                    ["cubicCapacity", "Cubic Capacity"],
                    ["cylinders", "No. of Cylinders"],
                    ["seatingCapacity", "Seating Capacity"],
                    ["unladenWeight", "Unladen Weight"],
                    ["vehicleClass", "Vehicle Class"],
                    ["emissionNorm", "Emission Norm"],
                    ["registrationAuthority", "Reg. Authority"],
                  ] as [keyof WagonRSpecs, string][]
                ).map(([k, lbl]) => (
                  <div key={k}>
                    <label className="text-[10px] font-semibold text-slate-500">
                      {lbl}
                    </label>
                    <input
                      value={specsDraft[k]}
                      onChange={(e) =>
                        setSpecsDraft({ ...specsDraft, [k]: e.target.value })
                      }
                      className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingSpecs(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    await saveCarPatch({ specs: specsDraft });
                    setEditingSpecs(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Save Specs
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {(
                [
                  ["Variant", defaultSpecs.variant],
                  ["Power", defaultSpecs.power],
                  ["Top Speed", defaultSpecs.topSpeed],
                  ["Cubic Capacity", defaultSpecs.cubicCapacity],
                  ["Cylinders", defaultSpecs.cylinders],
                  ["Seating", defaultSpecs.seatingCapacity],
                  ["Unladen Weight", defaultSpecs.unladenWeight],
                  ["Class", defaultSpecs.vehicleClass],
                  ["Emission Norm", defaultSpecs.emissionNorm],
                  ["Reg. Authority", defaultSpecs.registrationAuthority],
                ] as [string, string][]
              ).map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5"
                >
                  <div className="text-[10px] font-semibold text-slate-500">
                    {label}
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {val}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Insurance Cards */}
      {!isHidden("insurance") && (
        <div
          className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-3 ${editRing}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-purple-600" />
              Insurance History
            </div>
            {isAdmin && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingInsId("__new__");
                    setInsDraft({
                      id: `ins-${Date.now()}`,
                      label: "",
                      provider: "",
                      period: "",
                      premium: "",
                      idv: "",
                      active: true,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Add Policy
                </button>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => void toggleHideSection("insurance")}
                    className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hide section"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline Add/Edit Insurance Form */}
          {isAdmin && editingInsId && insDraft && (
            <div className="rounded-xl border border-purple-300 bg-purple-50/40 p-3 space-y-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  value={insDraft.label}
                  onChange={(e) =>
                    setInsDraft({ ...insDraft, label: e.target.value })
                  }
                  placeholder="Label (e.g. 2026–27)"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={insDraft.provider}
                  onChange={(e) =>
                    setInsDraft({ ...insDraft, provider: e.target.value })
                  }
                  placeholder="Provider"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={insDraft.period}
                  onChange={(e) =>
                    setInsDraft({ ...insDraft, period: e.target.value })
                  }
                  placeholder="Period"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={insDraft.premium}
                  onChange={(e) =>
                    setInsDraft({ ...insDraft, premium: e.target.value })
                  }
                  placeholder="Premium (₹)"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono"
                />
                <input
                  value={insDraft.idv}
                  onChange={(e) =>
                    setInsDraft({ ...insDraft, idv: e.target.value })
                  }
                  placeholder="IDV (₹)"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(insDraft.active)}
                    onChange={(e) =>
                      setInsDraft({ ...insDraft, active: e.target.checked })
                    }
                    className="accent-emerald-600"
                  />
                  Mark as Active Policy
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingInsId(null);
                      setInsDraft(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveInsurance()}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Save Policy
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {car.insurances.map((ins) => {
              const isPdf =
                ins.documentMimeType === "application/pdf" ||
                ins.documentUrl?.toLowerCase().endsWith(".pdf");
              return (
                <div
                  key={ins.id}
                  onClick={() => {
                    if (ins.documentUrl) {
                      openDocument(ins.documentUrl, ins.documentMimeType);
                    } else if (isAdmin) {
                      setLinkingIns(ins);
                    }
                  }}
                  className={`group rounded-xl border p-3.5 space-y-1.5 text-xs transition ${
                    ins.active
                      ? "border-emerald-300 bg-emerald-50/50 hover:border-emerald-500"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                  } ${ins.documentUrl || isAdmin ? "cursor-pointer" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {ins.label} ({ins.provider})
                    </span>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {ins.active && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Active
                        </span>
                      )}
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInsId(ins.id);
                              setInsDraft({ ...ins });
                            }}
                            className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                            title="Edit policy"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteInsurance(ins.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete policy"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-slate-600">
                    {formatOrdinalDate(ins.period)}
                  </div>
                  <div className="flex items-center justify-between pt-1 font-mono font-semibold text-slate-900">
                    <span>Premium: {ins.premium}</span>
                    <span className="text-purple-700">IDV: {ins.idv}</span>
                  </div>

                  {ins.summary?.policyType && (
                    <div className="pt-0.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[10px] font-semibold text-purple-800">
                        <ShieldCheck className="h-3 w-3 shrink-0" />
                        {ins.summary.policyType}
                      </span>
                    </div>
                  )}

                  {/* Linked Policy Document + Summarize / View Policy Summary CTA */}
                  <div
                    className="pt-2 mt-1 border-t border-slate-200/70 space-y-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {ins.documentUrl ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openDocument(
                                ins.documentUrl!,
                                ins.documentMimeType,
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:underline truncate cursor-pointer"
                          >
                            {isPdf ? (
                              <FileText className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                            ) : (
                              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                            <span className="truncate">
                              {ins.documentName || "View Policy Document"}
                            </span>
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setLinkingIns(ins)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-indigo-700 shrink-0 cursor-pointer"
                            >
                              Change
                            </button>
                          )}
                        </>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setLinkingIns(ins)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Link Policy PDF / Image
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          No policy file linked
                        </span>
                      )}
                    </div>

                    {(ins.summary || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => openSummaryModal(ins)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          ins.summary
                            ? "bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200"
                            : "bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200"
                        }`}
                      >
                        {ins.summary ? (
                          <>
                            <ClipboardList className="h-3.5 w-3.5" />
                            View Coverage Summary (Covered / Not Covered)
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Summarize Policy (Type, Covered &amp; Not Covered)
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Latest PUC Certificate Card */}
      {!isHidden("puc") && (
        <div
          className={`rounded-2xl border border-lime-200 bg-white p-4 sm:p-5 shadow-sm space-y-3 ${editMode ? "ring-1 ring-indigo-200" : ""}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Latest PUC Certificate (Pollution Under Control)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Valid upto {formatOrdinalDate(car.puc.validUpto)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => copyText("puc", car.puc.certificateNo)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs text-slate-800 hover:border-emerald-400 cursor-pointer"
              >
                <span className="text-slate-500">Cert No:</span>
                <span className="font-mono font-semibold">
                  {car.puc.certificateNo}
                </span>
                {copiedKey === "puc" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPucDraft(structuredClone(car.puc));
                      setEditingPuc((v) => !v);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 cursor-pointer"
                    title="Edit PUC details"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("puc")}
                      className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                      title="Hide PUC section"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {isAdmin && editingPuc ? (
            <div className="space-y-2.5 text-xs border-t border-slate-100 pt-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  value={pucDraft.certificateNo}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, certificateNo: e.target.value })
                  }
                  placeholder="Cert No"
                  className="rounded-lg border border-slate-300 px-2 py-1 font-mono"
                />
                <input
                  value={pucDraft.issueDate}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, issueDate: e.target.value })
                  }
                  placeholder="Issue Date"
                  className="rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.validUpto}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, validUpto: e.target.value })
                  }
                  placeholder="Valid Upto"
                  className="rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.pucCode}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, pucCode: e.target.value })
                  }
                  placeholder="PUC Code"
                  className="rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.emissionNorms}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, emissionNorms: e.target.value })
                  }
                  placeholder="Norms"
                  className="rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.fuel}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, fuel: e.target.value })
                  }
                  placeholder="Fuel"
                  className="rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.centreName}
                  onChange={(e) =>
                    setPucDraft({ ...pucDraft, centreName: e.target.value })
                  }
                  placeholder="Centre Name"
                  className="col-span-2 rounded-lg border border-slate-300 px-2 py-1"
                />
                <input
                  value={pucDraft.readingsSummary}
                  onChange={(e) =>
                    setPucDraft({
                      ...pucDraft,
                      readingsSummary: e.target.value,
                    })
                  }
                  placeholder="Readings Summary"
                  className="col-span-2 sm:col-span-4 rounded-lg border border-slate-300 px-2 py-1"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold cursor-pointer">
                    {uploadingPucImg ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    Upload PUC Image
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPucImg}
                      onChange={(e) =>
                        void handleUploadPucImg(e.target.files?.[0] || null)
                      }
                      className="hidden"
                    />
                  </label>
                  {pucDraft.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPucDraft({ ...pucDraft, imageUrl: "" })
                      }
                      className="text-rose-600 font-semibold hover:underline cursor-pointer"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingPuc(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await saveCarPatch({ puc: pucDraft });
                      setEditingPuc(false);
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Save PUC
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 text-xs">
              <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Issue Date</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {formatOrdinalDate(car.puc.issueDate)}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3">
                  <div className="text-emerald-800">Valid Upto</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {formatOrdinalDate(car.puc.validUpto)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Norms &amp; Fuel</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {car.puc.emissionNorms} • {car.puc.fuel}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">PUC Centre</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {car.puc.pucCode}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-4 rounded-xl bg-lime-50/50 border border-lime-200 px-3 py-2 text-[11px] text-slate-700">
                  <strong className="text-slate-900">
                    {car.puc.centreName}:
                  </strong>{" "}
                  {car.puc.readingsSummary}
                </div>
              </div>

              {car.puc.imageUrl && (
                <button
                  onClick={() => onOpenLightbox(car.puc.imageUrl!)}
                  className="group relative h-32 lg:h-full min-h-[110px] w-full rounded-xl overflow-hidden border border-slate-300 hover:border-emerald-500 bg-slate-100 cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={car.puc.imageUrl}
                    alt="Form 59 PUC Certificate"
                    className="h-full w-full object-cover group-hover:scale-105 transition"
                  />
                  <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/75 px-2 py-1 text-[10px] font-semibold text-white">
                    Zoom PUC
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bosch Service + Battery + Tyre Warranty Grid */}
      {!isHidden("services_grid") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Bosch Membership */}
          <div
            className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Wrench className="h-4 w-4 text-emerald-600" />
                Bosch Car Service
              </span>
              <div className="flex items-center gap-1">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setBoschDraft({
                        boschName: car.boschName,
                        boschLocation: car.boschLocation,
                        boschUrl: car.boschUrl,
                        boschMembershipNo: car.boschMembershipNo,
                        boschFirstServiceDate: car.boschFirstServiceDate,
                        boschValidUpto: car.boschValidUpto,
                      });
                      setEditingBosch((v) => !v);
                    }}
                    className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                <a
                  href={car.boschUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {isAdmin && editingBosch ? (
              <div className="space-y-1.5">
                <input
                  value={boschDraft.boschName}
                  onChange={(e) =>
                    setBoschDraft({ ...boschDraft, boschName: e.target.value })
                  }
                  placeholder="Service Centre Name"
                  className="w-full rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={boschDraft.boschLocation}
                  onChange={(e) =>
                    setBoschDraft({
                      ...boschDraft,
                      boschLocation: e.target.value,
                    })
                  }
                  placeholder="Location"
                  className="w-full rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={boschDraft.boschUrl}
                  onChange={(e) =>
                    setBoschDraft({ ...boschDraft, boschUrl: e.target.value })
                  }
                  placeholder="Maps URL"
                  className="w-full rounded border border-slate-300 px-2 py-1"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    value={boschDraft.boschMembershipNo}
                    onChange={(e) =>
                      setBoschDraft({
                        ...boschDraft,
                        boschMembershipNo: e.target.value,
                      })
                    }
                    placeholder="Mem No"
                    className="rounded border border-slate-300 px-2 py-1 font-mono"
                  />
                  <input
                    value={boschDraft.boschFirstServiceDate}
                    onChange={(e) =>
                      setBoschDraft({
                        ...boschDraft,
                        boschFirstServiceDate: e.target.value,
                      })
                    }
                    placeholder="1st Service"
                    className="rounded border border-slate-300 px-2 py-1"
                  />
                  <input
                    value={boschDraft.boschValidUpto}
                    onChange={(e) =>
                      setBoschDraft({
                        ...boschDraft,
                        boschValidUpto: e.target.value,
                      })
                    }
                    placeholder="Valid Upto"
                    className="rounded border border-slate-300 px-2 py-1"
                  />
                </div>
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingBosch(false)}
                    className="px-2 py-1 rounded bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveCarPatch(boschDraft);
                      setEditingBosch(false);
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="font-semibold text-slate-800">{car.boschName}</p>
                <p className="text-slate-500">{car.boschLocation}</p>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                  <div>
                    <strong className="text-slate-800">Membership No:</strong>{" "}
                    <span className="font-mono font-bold text-emerald-700">
                      {car.boschMembershipNo}
                    </span>
                  </div>
                  <div>
                    <strong className="text-slate-800">First Service:</strong>{" "}
                    {formatOrdinalDate(car.boschFirstServiceDate)}
                  </div>
                  <div>
                    <strong className="text-slate-800">Valid Upto:</strong>{" "}
                    <span className="font-semibold text-emerald-700">
                      {formatOrdinalDate(car.boschValidUpto)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Battery */}
          <div
            className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <BatteryCharging className="h-4 w-4 text-sky-600" />
                Battery Details
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setBatteryDraft(car.batterySummary);
                    setEditingBattery((v) => !v);
                  }}
                  className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {isAdmin && editingBattery ? (
              <div className="space-y-1.5">
                <textarea
                  rows={3}
                  value={batteryDraft}
                  onChange={(e) => setBatteryDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingBattery(false)}
                    className="px-2 py-1 rounded bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveCarPatch({ batterySummary: batteryDraft });
                      setEditingBattery(false);
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-sky-50/50 border border-sky-200 p-3.5 text-slate-800 font-medium leading-relaxed">
                {formatOrdinalDate(car.batterySummary)}
              </div>
            )}
            <div className="text-slate-500">
              RC Registration:{" "}
              <strong className="text-slate-700">
                {formatOrdinalDate(car.rcRegDate)}
              </strong>
              <br />
              RC Valid Upto:{" "}
              <strong className="text-slate-700">
                {formatOrdinalDate(car.rcValidUpto)}
              </strong>
            </div>
          </div>

          {/* Tyre Warranty */}
          <div
            className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Disc className="h-4 w-4 text-amber-600" />
                Tyre Warranty Rules
              </span>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAddingTyreNote((v) => !v)}
                    className="p-1 text-slate-500 hover:text-emerald-700 cursor-pointer"
                    title="Add rule"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("services_grid")}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hide 3-card grid"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {isAdmin && addingTyreNote && (
              <div className="flex gap-1.5">
                <input
                  value={newTyreNote}
                  onChange={(e) => setNewTyreNote(e.target.value)}
                  placeholder="Add tyre warranty note..."
                  className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newTyreNote.trim()) return;
                    await saveCarPatch({
                      tyreWarrantyNotes: [
                        ...car.tyreWarrantyNotes,
                        newTyreNote.trim(),
                      ],
                    });
                    setNewTyreNote("");
                    setAddingTyreNote(false);
                  }}
                  className="px-2 py-1 rounded bg-emerald-600 text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <ul className="space-y-1.5 text-slate-700">
              {car.tyreWarrantyNotes.map((note, idx) => (
                <li
                  key={`${note}-${idx}`}
                  className="group rounded-lg bg-amber-50/60 border border-amber-200 px-3 py-2 font-medium flex items-center justify-between gap-2"
                >
                  <span>{note}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm("Delete this tyre warranty rule?")) return;
                        await saveCarPatch({
                          tyreWarrantyNotes: car.tyreWarrantyNotes.filter(
                            (_, i) => i !== idx,
                          ),
                        });
                      }}
                      className={`text-slate-400 hover:text-rose-600 cursor-pointer ${editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Chronological Service, Tyre & Battery Timeline */}
      {!isHidden("timeline") && (
        <div
          className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-4 ${editRing}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Chronological WagonR History ({orderedTimeline.length})
              </h3>
              <p className="text-xs text-slate-500">
                Ordered chronologically from RC registration &amp; purchase
                through services, tyres, battery &amp; insurance
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    setEditingEventId("__new__");
                    setEventDraft({
                      id: `wr-${Date.now()}`,
                      date: today,
                      displayDate: today,
                      category: "service",
                      title: "",
                      km: "",
                      amount: "",
                      details: "",
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Event
                </button>
              )}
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
                { id: "service", label: "Service" },
                { id: "tyre", label: "Tyres" },
                { id: "battery", label: "Battery" },
                { id: "insurance", label: "Insurance" },
                { id: "puc", label: "PUC" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    filter === t.id
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              {isAdmin && editMode && (
                <button
                  type="button"
                  onClick={() => void toggleHideSection("timeline")}
                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                  title="Hide timeline"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Inline Add / Edit Timeline Event Form */}
          {isAdmin && editingEventId && eventDraft && (
            <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-3.5 space-y-2 text-xs">
              <div className="font-bold text-indigo-900">
                {editingEventId === "__new__"
                  ? "Add Timeline Event"
                  : "Edit Timeline Event"}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  type="date"
                  value={eventDraft.date}
                  onChange={(e) =>
                    setEventDraft({
                      ...eventDraft,
                      date: e.target.value,
                      displayDate: eventDraft.displayDate || e.target.value,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={eventDraft.displayDate}
                  onChange={(e) =>
                    setEventDraft({
                      ...eventDraft,
                      displayDate: e.target.value,
                    })
                  }
                  placeholder="Display Date"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <select
                  value={eventDraft.category}
                  onChange={(e) =>
                    setEventDraft({
                      ...eventDraft,
                      category: e.target
                        .value as WagonRTimelineEvent["category"],
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                >
                  <option value="service">Service</option>
                  <option value="tyre">Tyre</option>
                  <option value="battery">Battery</option>
                  <option value="insurance">Insurance</option>
                  <option value="puc">PUC</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="purchase">Purchase</option>
                  <option value="rc">RC</option>
                </select>
                <input
                  value={eventDraft.km || ""}
                  onChange={(e) =>
                    setEventDraft({
                      ...eventDraft,
                      km: e.target.value || undefined,
                    })
                  }
                  placeholder="KM (optional)"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={eventDraft.amount || ""}
                  onChange={(e) =>
                    setEventDraft({
                      ...eventDraft,
                      amount: e.target.value || undefined,
                    })
                  }
                  placeholder="Amount (e.g. ₹3,500)"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <input
                  value={eventDraft.title}
                  onChange={(e) =>
                    setEventDraft({ ...eventDraft, title: e.target.value })
                  }
                  placeholder="Event Title"
                  className="col-span-2 sm:col-span-5 rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
                <textarea
                  rows={2}
                  value={eventDraft.details}
                  onChange={(e) =>
                    setEventDraft({ ...eventDraft, details: e.target.value })
                  }
                  placeholder="Event Details"
                  className="col-span-2 sm:col-span-5 rounded-lg border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEventId(null);
                    setEventDraft(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveEvent()}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Save Event
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {orderedTimeline.map((ev) => {
              const badge = EVENT_BADGE[ev.category];
              return (
                <div
                  key={ev.id}
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        {formatOrdinalDate(ev.displayDate || ev.date)}
                      </span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {ev.km && (
                        <span className="font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                          {ev.km}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {ev.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {ev.details}
                    </p>
                    {ev.linkUrl && (
                      <a
                        href={ev.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline pt-0.5"
                      >
                        {ev.linkLabel || "Open Location"}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                    {ev.amount && (
                      <div className="text-sm font-bold text-slate-900 font-mono">
                        {ev.amount}
                      </div>
                    )}
                    {isAdmin && (
                      <div
                        className={`flex items-center gap-1 ${editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(ev.id);
                            setEventDraft({ ...ev });
                          }}
                          className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          title="Edit event"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteEvent(ev.id)}
                          className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel for WagonR */}
      <SectionAdminPanel
        section="wagonr"
        sectionLabel="WagonR — PUC, Insurance PDFs, Service & Tyre Bills"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />

      {/* Insurance Policy Summary Modal (Type, Covered, Not Covered) */}
      {activeSummaryIns && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSummaryInsId(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-purple-50/50">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-purple-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    {activeSummaryIns.label} ({activeSummaryIns.provider}) —
                    Policy Summary
                  </h3>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {formatOrdinalDate(activeSummaryIns.period)} • Premium:{" "}
                  <strong>{activeSummaryIns.premium}</strong> • IDV:{" "}
                  <strong>{activeSummaryIns.idv}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSummaryInsId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {summaryError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{summaryError}</span>
                </div>
              )}

              {/* Admin Action Bar */}
              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                  {activeSummaryIns.documentUrl && (
                    <button
                      type="button"
                      disabled={summarizingIns}
                      onClick={() =>
                        void handleAiSummarizeInsurance(activeSummaryIns)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      {summarizingIns ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {summarizingIns
                        ? "Reading Policy with AI..."
                        : activeSummaryIns.summary
                          ? "Re-Summarize Linked Policy (AI)"
                          : "Summarize Linked Policy (AI)"}
                    </button>
                  )}

                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white hover:bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Upload PDF / Image to Summarize
                    <input
                      type="file"
                      accept="application/pdf,.pdf,image/*"
                      disabled={summarizingIns}
                      onChange={(e) => {
                        void handleAiSummarizeInsurance(
                          activeSummaryIns,
                          e.target.files?.[0] || null,
                        );
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      editingInsSummary
                        ? setEditingInsSummary(false)
                        : startManualSummaryEdit(activeSummaryIns)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    {editingInsSummary ? "Cancel Edit" : "Edit Manually"}
                  </button>

                  {activeSummaryIns.summary && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleClearInsuranceSummary(activeSummaryIns)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 cursor-pointer ml-auto"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete Summary
                    </button>
                  )}
                </div>
              )}

              {/* Manual Summary Editor (Admin) */}
              {isAdmin && editingInsSummary ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-semibold text-slate-600">
                        Policy Type
                      </label>
                      <input
                        value={insSummaryDraft.policyType}
                        onChange={(e) =>
                          setInsSummaryDraft({
                            ...insSummaryDraft,
                            policyType: e.target.value,
                          })
                        }
                        placeholder="e.g. Comprehensive (Own Damage + Third Party)"
                        className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Policy Number (Optional)
                      </label>
                      <input
                        value={insSummaryDraft.policyNumber}
                        onChange={(e) =>
                          setInsSummaryDraft({
                            ...insSummaryDraft,
                            policyNumber: e.target.value,
                          })
                        }
                        placeholder="Policy No."
                        className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600">
                      Included Add-Ons (one per line)
                    </label>
                    <textarea
                      rows={2}
                      value={insSummaryDraft.addOnsText}
                      onChange={(e) =>
                        setInsSummaryDraft({
                          ...insSummaryDraft,
                          addOnsText: e.target.value,
                        })
                      }
                      placeholder="PA Cover Owner-Driver (₹15L)&#10;Zero Depreciation"
                      className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-semibold text-emerald-700">
                        What&apos;s Covered (one bullet per line)
                      </label>
                      <textarea
                        rows={5}
                        value={insSummaryDraft.coveredText}
                        onChange={(e) =>
                          setInsSummaryDraft({
                            ...insSummaryDraft,
                            coveredText: e.target.value,
                          })
                        }
                        className="w-full mt-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-rose-700">
                        What&apos;s NOT Covered (one bullet per line)
                      </label>
                      <textarea
                        rows={5}
                        value={insSummaryDraft.notCoveredText}
                        onChange={(e) =>
                          setInsSummaryDraft({
                            ...insSummaryDraft,
                            notCoveredText: e.target.value,
                          })
                        }
                        className="w-full mt-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600">
                      Deductibles, NCB &amp; Claim Notes
                    </label>
                    <textarea
                      rows={2}
                      value={insSummaryDraft.claimNotes}
                      onChange={(e) =>
                        setInsSummaryDraft({
                          ...insSummaryDraft,
                          claimNotes: e.target.value,
                        })
                      }
                      className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingInsSummary(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void handleSaveManualSummary(activeSummaryIns)
                      }
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save Summary"}
                    </button>
                  </div>
                </div>
              ) : activeSummaryIns.summary ? (
                <div className="space-y-3.5">
                  {/* Policy Type & Number Strip */}
                  <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-purple-700">
                        Insurance Policy Type
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {activeSummaryIns.summary.policyType}
                      </div>
                    </div>
                    {activeSummaryIns.summary.policyNumber && (
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Policy Number
                        </div>
                        <div className="font-mono font-bold text-slate-800 mt-0.5">
                          {activeSummaryIns.summary.policyNumber}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Included Add-Ons */}
                  {activeSummaryIns.summary.addOns.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Included Add-Ons
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSummaryIns.summary.addOns.map((ao, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 font-semibold"
                          >
                            {ao}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Covered vs Not Covered */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        What&apos;s Covered
                      </div>
                      <ul className="space-y-1.5 text-slate-700">
                        {activeSummaryIns.summary.covered.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-emerald-600 font-bold mt-0.5">
                              ✓
                            </span>
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-rose-900">
                        <XCircle className="h-4 w-4 text-rose-600" />
                        What&apos;s NOT Covered / Exclusions
                      </div>
                      <ul className="space-y-1.5 text-slate-700">
                        {activeSummaryIns.summary.notCovered.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-rose-600 font-bold mt-0.5">
                              ✕
                            </span>
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Claim Notes / Deductibles */}
                  {activeSummaryIns.summary.claimNotes && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-slate-700 leading-relaxed">
                      <strong className="text-amber-900">
                        Deductibles, NCB &amp; Claim Notes:
                      </strong>{" "}
                      {activeSummaryIns.summary.claimNotes}
                    </div>
                  )}

                  {activeSummaryIns.summary.updatedAt && (
                    <div className="text-[11px] text-slate-400 text-right">
                      Summary updated{" "}
                      {formatOrdinalDate(activeSummaryIns.summary.updatedAt)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
                  <Sparkles className="h-6 w-6 text-indigo-500 mx-auto" />
                  <div className="text-sm font-bold text-slate-800">
                    No Policy Summary Yet
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {activeSummaryIns.documentUrl
                      ? 'Click "Summarize Linked Policy (AI)" above to automatically extract the exact policy type, what is covered, what is not covered, deductibles & NCB from the linked policy PDF/image.'
                      : 'Upload the actual policy PDF/image above (or link it on the card first) to let Gemini summarize the policy type, coverage, and exclusions.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload / Link RC, Driving License, or Pre-Purchase History Modal (Admin Only) */}
      {activeDocModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setActiveDocModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {bannerDocTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  Upload a new image/PDF or link an existing file from Media
                  &amp; Proofs
                </p>
              </div>
              <button
                onClick={() => setActiveDocModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {bannerDocError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{bannerDocError}</span>
              </div>
            )}

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 p-4 cursor-pointer transition text-center">
              {uploadingBannerDoc ? (
                <Loader2 className="h-6 w-6 text-emerald-600 animate-spin mb-1" />
              ) : (
                <Upload className="h-6 w-6 text-emerald-600 mb-1" />
              )}
              <span className="text-xs font-bold text-emerald-900">
                {uploadingBannerDoc
                  ? "Uploading..."
                  : `Upload ${activeDocModal === "rc" ? "RC" : activeDocModal === "license" ? "Driving License" : "Service History PDF"} (Image / PDF)`}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Also saved under Media &amp; Proofs → WagonR → Bills
              </span>
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                disabled={uploadingBannerDoc}
                onChange={(e) =>
                  void handleUploadBannerDoc(
                    activeDocModal,
                    e.target.files?.[0] || null,
                  )
                }
                className="hidden"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <FolderSearch className="h-3.5 w-3.5 text-indigo-600" />
                  Or Link Existing File from Media &amp; Proofs
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDocModal(null);
                    onOpenWagonRMedia();
                  }}
                  className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Open Media →
                </button>
              </div>
              <input
                value={docPickerSearch}
                onChange={(e) => setDocPickerSearch(e.target.value)}
                placeholder="Filter uploaded files (e.g. rc, license, pdf)..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                {[...db.mediaItems]
                  .filter((m) => {
                    const q = docPickerSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      m.title.toLowerCase().includes(q) ||
                      m.url.toLowerCase().includes(q) ||
                      m.category.toLowerCase().includes(q)
                    );
                  })
                  .sort((a, b) => {
                    const kw =
                      activeDocModal === "rc"
                        ? "rc"
                        : activeDocModal === "license"
                          ? "license"
                          : "history";
                    const aMatch = (a.title + a.url).toLowerCase().includes(kw);
                    const bMatch = (b.title + b.url).toLowerCase().includes(kw);
                    if (aMatch !== bMatch) return aMatch ? -1 : 1;
                    if (a.category === "wagonr" && b.category !== "wagonr")
                      return -1;
                    if (b.category === "wagonr" && a.category !== "wagonr")
                      return 1;
                    return 0;
                  })
                  .map((m) => {
                    const isPdfFile =
                      m.mimeType === "application/pdf" ||
                      m.url.toLowerCase().endsWith(".pdf");
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          void saveBannerDoc(activeDocModal, {
                            url: m.url,
                            name: m.title,
                            mimeType:
                              m.mimeType ||
                              (isPdfFile ? "application/pdf" : "image/jpeg"),
                          })
                        }
                        className="w-full text-left px-3 py-2 hover:bg-indigo-50/60 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {isPdfFile ? (
                            <FileText className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                          )}
                          <span className="truncate font-medium text-slate-800">
                            {m.title}
                          </span>
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {m.category}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {currentBannerDocUrl && (
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => void saveBannerDoc(activeDocModal, null)}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove link
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocModal(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Link Insurance Policy PDF / Image Modal (Admin Only) */}
      {linkingIns && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setLinkingIns(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Link Policy — {linkingIns.label}
                </h3>
                <p className="text-xs text-slate-500">
                  {linkingIns.provider} • {linkingIns.period}
                </p>
              </div>
              <button
                onClick={() => setLinkingIns(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 p-4 cursor-pointer transition text-center">
              {uploadingInsDoc ? (
                <Loader2 className="h-6 w-6 text-emerald-600 animate-spin mb-1" />
              ) : (
                <Upload className="h-6 w-6 text-emerald-600 mb-1" />
              )}
              <span className="text-xs font-bold text-emerald-900">
                {uploadingInsDoc
                  ? "Uploading & Linking..."
                  : "Upload Policy PDF or Image"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Also saves automatically under Media &amp; Proofs → WagonR →
                Bills
              </span>
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                disabled={uploadingInsDoc}
                onChange={(e) =>
                  void handleUploadInsuranceDoc(e.target.files?.[0] || null)
                }
                className="hidden"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <FolderSearch className="h-3.5 w-3.5 text-indigo-600" />
                  Or Pick from Media &amp; Proofs
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLinkingIns(null);
                    onOpenWagonRMedia();
                  }}
                  className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Open Media Section →
                </button>
              </div>

              <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                {db.mediaItems.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No files in Media &amp; Proofs yet.
                  </div>
                ) : (
                  [...db.mediaItems]
                    .sort((a, b) =>
                      a.category === "wagonr" && b.category !== "wagonr"
                        ? -1
                        : b.category === "wagonr" && a.category !== "wagonr"
                          ? 1
                          : 0,
                    )
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          void saveInsuranceDoc(linkingIns.id, {
                            url: m.url,
                            name: m.title,
                            mimeType: m.mimeType || "image/jpeg",
                          })
                        }
                        className="w-full text-left px-3 py-2 hover:bg-indigo-50/60 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {m.title}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {m.category}
                        </span>
                      </button>
                    ))
                )}
              </div>
            </div>

            {linkingIns.documentUrl && (
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => void saveInsuranceDoc(linkingIns.id, null)}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Unlink current file
                </button>
                <button
                  type="button"
                  onClick={() => setLinkingIns(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

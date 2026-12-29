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
} from "lucide-react";
import type {
  HomeDb,
  UserRole,
  WagonRInsurance,
  WagonRTimelineEvent,
} from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { compressImageFile } from "@/lib/image-compress";

interface WagonRTabProps {
  db: HomeDb;
  role: UserRole;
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

export function WagonRTab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
  onOpenWagonRMedia,
}: WagonRTabProps) {
  const car = db.wagonR;
  const isAdmin = role === "admin";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [linkingIns, setLinkingIns] = useState<WagonRInsurance | null>(null);
  const [uploadingInsDoc, setUploadingInsDoc] = useState(false);
  const [showHistoryPdfModal, setShowHistoryPdfModal] = useState(false);
  const [uploadingHistoryPdf, setUploadingHistoryPdf] = useState(false);

  async function savePrePurchaseHistoryPdf(
    doc: { url: string; name: string } | null,
  ) {
    const res = await fetch("/api/home", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wagonR: {
          prePurchaseHistoryPdfUrl: doc?.url || "",
          prePurchaseHistoryPdfName: doc?.name || "",
        },
      }),
    });
    if (res.ok) {
      const updated = (await res.json()) as HomeDb;
      onDbChange(updated);
      setShowHistoryPdfModal(false);
    }
  }

  async function handleUploadHistoryPdf(file: File | null) {
    if (!file) return;
    setUploadingHistoryPdf(true);
    try {
      const fd = new FormData();
      fd.append("files", file);
      fd.append("category", "wagonr");
      fd.append("roomTag", "bills");
      fd.append("title", "WagonR Complete Service History (Before Purchase)");
      const upRes = await fetch("/api/media", { method: "POST", body: fd });
      const upData = (await upRes.json()) as {
        items?: Array<{ url: string; title: string }>;
      };
      const uploaded = upData.items?.[0];
      if (upRes.ok && uploaded) {
        await savePrePurchaseHistoryPdf({
          url: uploaded.url,
          name: file.name,
        });
      }
    } finally {
      setUploadingHistoryPdf(false);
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
      // Save directly to Media & Proofs -> WagonR -> Bills AND link to this policy
      const readyFile = await compressImageFile(file);
      const fd = new FormData();
      fd.append("files", readyFile);
      fd.append("category", "wagonr");
      fd.append("roomTag", "bills");
      fd.append("title", `${linkingIns.label} (${linkingIns.provider}) Policy`);
      const upRes = await fetch("/api/media", { method: "POST", body: fd });
      const upData = (await upRes.json()) as {
        items?: Array<{ url: string; title: string; mimeType?: string }>;
        db?: HomeDb;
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

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Purchased {car.purchaseDate} from {car.purchasedFrom} • RC Valid:{" "}
              {car.rcRegDate} – {car.rcValidUpto}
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

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-2 shrink-0">
          {car.prePurchaseHistoryPdfUrl ? (
            <div className="flex items-center gap-1">
              <a
                href={car.prePurchaseHistoryPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2.5 lg:py-2 text-xs font-semibold text-rose-800 transition"
                title={car.prePurchaseHistoryPdfName || "Complete Service History (Before Purchase)"}
              >
                <FileText className="h-3.5 w-3.5 text-rose-600" />
                Pre-Purchase History (PDF)
                <ExternalLink className="h-3 w-3" />
              </a>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowHistoryPdfModal(true)}
                  className="px-2.5 py-2.5 lg:py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer"
                  title="Change or unlink PDF"
                >
                  Edit
                </button>
              )}
            </div>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => setShowHistoryPdfModal(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2.5 lg:py-2 text-xs font-semibold text-indigo-800 transition cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Attach Pre-Purchase History PDF
              </button>
            )
          )}

          <button
            onClick={onOpenWagonRMedia}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2.5 lg:py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            WagonR Bills &amp; Photos
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Insurance Cards */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-purple-600" />
          Insurance History
        </div>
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
                    if (isPdf) {
                      window.open(ins.documentUrl, "_blank", "noreferrer");
                    } else {
                      onOpenLightbox(ins.documentUrl);
                    }
                  } else if (isAdmin) {
                    setLinkingIns(ins);
                  }
                }}
                className={`rounded-xl border p-3.5 space-y-1.5 text-xs transition ${
                  ins.active
                    ? "border-emerald-300 bg-emerald-50/50 hover:border-emerald-500"
                    : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                } ${ins.documentUrl || isAdmin ? "cursor-pointer" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {ins.label} ({ins.provider})
                  </span>
                  {ins.active && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Active
                    </span>
                  )}
                </div>
                <div className="text-slate-600">{ins.period}</div>
                <div className="flex items-center justify-between pt-1 font-mono font-semibold text-slate-900">
                  <span>Premium: {ins.premium}</span>
                  <span className="text-purple-700">IDV: {ins.idv}</span>
                </div>

                {/* Linked Policy Document or Admin Link CTA */}
                <div
                  className="pt-2 mt-1 border-t border-slate-200/70 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {ins.documentUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (isPdf) {
                            window.open(ins.documentUrl!, "_blank", "noreferrer");
                          } else {
                            onOpenLightbox(ins.documentUrl!);
                          }
                        }}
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Latest PUC Certificate Card (Right after Insurance) */}
      <div className="rounded-2xl border border-lime-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Latest PUC Certificate (Pollution Under Control)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Valid upto {car.puc.validUpto}
            </span>
          </div>
          <button
            onClick={() => copyText("puc", car.puc.certificateNo)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs text-slate-800 hover:border-emerald-400 cursor-pointer w-fit"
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
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 text-xs">
          <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-slate-500">Issue Date</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {car.puc.issueDate}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3">
              <div className="text-emerald-800">Valid Upto</div>
              <div className="font-bold text-slate-900 mt-0.5 font-mono">
                {car.puc.validUpto}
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
              <strong className="text-slate-900">{car.puc.centreName}:</strong>{" "}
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
      </div>

      {/* Bosch Service + Battery + Tyre Warranty Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bosch Membership */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Wrench className="h-4 w-4 text-emerald-600" />
              Bosch Car Service
            </span>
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
              {car.boschFirstServiceDate}
            </div>
            <div>
              <strong className="text-slate-800">Valid Upto:</strong>{" "}
              <span className="font-semibold text-emerald-700">
                {car.boschValidUpto}
              </span>
            </div>
          </div>
        </div>

        {/* Battery */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <BatteryCharging className="h-4 w-4 text-sky-600" />
            Battery Details
          </div>
          <div className="rounded-xl bg-sky-50/50 border border-sky-200 p-3.5 text-slate-800 font-medium leading-relaxed">
            {car.batterySummary}
          </div>
          <div className="text-slate-500">
            RC Registration: <strong className="text-slate-700">{car.rcRegDate}</strong>
            <br />
            RC Valid Upto: <strong className="text-slate-700">{car.rcValidUpto}</strong>
          </div>
        </div>

        {/* Tyre Warranty */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Disc className="h-4 w-4 text-amber-600" />
            Tyre Warranty Rules
          </div>
          <ul className="space-y-1.5 text-slate-700">
            {car.tyreWarrantyNotes.map((note) => (
              <li
                key={note}
                className="rounded-lg bg-amber-50/60 border border-amber-200 px-3 py-2 font-medium"
              >
                {note}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Chronological Service, Tyre & Battery Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Chronological WagonR History ({orderedTimeline.length})
            </h3>
            <p className="text-xs text-slate-500">
              Ordered chronologically from RC registration &amp; purchase through
              services, tyres, battery &amp; insurance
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
          </div>
        </div>

        <div className="space-y-2.5">
          {orderedTimeline.map((ev) => {
            const badge = EVENT_BADGE[ev.category];
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-600">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      {ev.displayDate}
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

                {ev.amount && (
                  <div className="text-sm font-bold text-slate-900 font-mono shrink-0">
                    {ev.amount}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel for WagonR */}
      <SectionAdminPanel
        section="wagonr"
        sectionLabel="WagonR — PUC, Insurance PDFs, Service & Tyre Bills"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />

      {/* Attach Pre-Purchase Complete Service History PDF Modal (Admin Only) */}
      {showHistoryPdfModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setShowHistoryPdfModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pre-Purchase Service History PDF
                </h3>
                <p className="text-xs text-slate-500">
                  Complete Maruti service history before purchasing DL12CJ0818
                </p>
              </div>
              <button
                onClick={() => setShowHistoryPdfModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-rose-300 hover:border-rose-500 bg-rose-50/40 p-4 cursor-pointer transition text-center">
              {uploadingHistoryPdf ? (
                <Loader2 className="h-6 w-6 text-rose-600 animate-spin mb-1" />
              ) : (
                <Upload className="h-6 w-6 text-rose-600 mb-1" />
              )}
              <span className="text-xs font-bold text-rose-900">
                {uploadingHistoryPdf
                  ? "Uploading PDF..."
                  : "Upload Service History PDF"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Also saved under Media &amp; Proofs → WagonR → Bills
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf,image/*"
                disabled={uploadingHistoryPdf}
                onChange={(e) =>
                  void handleUploadHistoryPdf(e.target.files?.[0] || null)
                }
                className="hidden"
              />
            </label>

            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <FolderSearch className="h-3.5 w-3.5 text-indigo-600" />
                Or Pick Existing File from Media &amp; Proofs
              </span>
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                {db.mediaItems
                  .filter(
                    (m) =>
                      m.mimeType === "application/pdf" ||
                      m.url.toLowerCase().endsWith(".pdf") ||
                      m.category === "wagonr",
                  )
                  .map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        void savePrePurchaseHistoryPdf({
                          url: m.url,
                          name: m.title,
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
                  ))}
              </div>
            </div>

            {car.prePurchaseHistoryPdfUrl && (
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => void savePrePurchaseHistoryPdf(null)}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove link
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistoryPdfModal(false)}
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

            {/* Option 1: Upload New Policy PDF or Image */}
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

            {/* Option 2: Pick Existing File from Media & Proofs */}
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

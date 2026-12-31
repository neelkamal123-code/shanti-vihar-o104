"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Upload,
  Trash2,
  Loader2,
  Plus,
  Download,
  RotateCcw,
  ExternalLink,
  ZoomIn,
  X,
  Info,
} from "lucide-react";
import type { GeyserModel, HomeDb, UserRole } from "@/lib/types";
import {
  DEFAULT_GEYSER_MODELS,
  EXCLUDED_GEYSER_MODELS,
  GEYSER_VERIFY_DATE,
  getGeyserRating,
  lowestGeyserPrice,
  sortGeyserModels,
  weightToKg,
} from "@/lib/geyser-defaults";
import { compressImageFile } from "@/lib/image-compress";
import { patchHomeDb } from "@/lib/home-patch";
import { formatOrdinalDate } from "@/lib/date-format";

interface GeyserExplorerProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
}

type GeyserSubTab = "studio" | "catalog" | "compare" | "calc" | "audit";

function ipxBadgeClass(ipx: string) {
  if (ipx === "IPX4")
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  if (ipx === "Variant IPX4")
    return "bg-amber-50 text-amber-700 border border-amber-200";
  return "bg-slate-100 text-slate-600 border border-slate-200";
}

function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center cursor-help">
      <span className="w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-700 inline-flex items-center justify-center text-[9px] font-bold">
        <Info className="h-2.5 w-2.5" />
      </span>
      <span className="hidden group-hover:block group-focus-within:block absolute z-50 top-full left-1/2 -translate-x-1/2 w-52 bg-slate-900 text-slate-50 text-[11px] font-normal p-2 rounded-lg mt-1.5 shadow-xl text-left leading-snug pointer-events-none whitespace-normal">
        {text}
      </span>
    </span>
  );
}

function BlueprintSvg({
  m,
  showBuffer,
  showPipes,
}: {
  m: GeyserModel;
  showBuffer: boolean;
  showPipes: boolean;
}) {
  const scale = 12;
  const wPx = m.w * scale;
  const dPx = m.d * scale;
  const hPx = m.h * scale;
  const pipePx = 8 * scale;
  const bufPx = 1 * scale;

  const fX = 110;
  const sX = 360;
  const topY = 55;
  const totalH = topY + hPx + (showPipes ? pipePx : 20) + 45;
  const svgH = Math.max(300, totalH);

  return (
    <svg viewBox={`0 0 560 ${svgH}`} className="w-full max-w-[620px] h-auto">
      <defs>
        <marker
          id="geyser-arr"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
        </marker>
      </defs>
      <line
        x1="295"
        y1="20"
        x2="295"
        y2={totalH - 20}
        stroke="#cbd5e1"
        strokeDasharray="4 4"
      />

      {/* FRONT VIEW */}
      {showBuffer && (
        <rect
          x={fX - bufPx}
          y={topY - bufPx}
          width={wPx + bufPx * 2}
          height={hPx + (showPipes ? pipePx : 0) + bufPx * 2}
          rx="8"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
      )}
      {showPipes && (
        <>
          <rect
            x={fX}
            y={topY + hPx}
            width={wPx}
            height={pipePx}
            fill="rgba(59,130,246,0.06)"
            stroke="#60a5fa"
            strokeDasharray="4 3"
          />
          <text
            x={fX + wPx / 2}
            y={topY + hPx + pipePx / 2 + 4}
            textAnchor="middle"
            fontSize="10"
            fill="#2563eb"
            fontWeight="600"
          >
            +8.00&quot; pipe zone
          </text>
        </>
      )}
      <rect
        x={fX}
        y={topY}
        width={wPx}
        height={hPx}
        rx="12"
        fill="#ffffff"
        stroke="#334155"
        strokeWidth="2"
      />
      <rect
        x={fX + wPx * 0.34}
        y={topY + 12}
        width={wPx * 0.32}
        height={hPx - 24}
        rx="6"
        fill="#eff6ff"
        stroke="#93c5fd"
      />
      <text
        x={fX + wPx / 2}
        y={topY + 34}
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        fill="#1d4ed8"
      >
        {m.brand.toUpperCase()}
      </text>
      <circle cx={fX + wPx / 2} cy={topY + hPx * 0.68} r="9" fill="#0f172a" />
      <circle cx={fX + wPx / 2} cy={topY + hPx * 0.68} r="3.5" fill="#60a5fa" />
      <rect
        x={fX + wPx * 0.25 - 4}
        y={topY + hPx}
        width="8"
        height="10"
        fill="#2563eb"
      />
      <rect
        x={fX + wPx * 0.75 - 4}
        y={topY + hPx}
        width="8"
        height="10"
        fill="#dc2626"
      />

      {/* Front Width Arrow */}
      <line
        x1={fX}
        y1={topY - 22}
        x2={fX + wPx}
        y2={topY - 22}
        stroke="#4f46e5"
        strokeWidth="1.5"
        markerStart="url(#geyser-arr)"
        markerEnd="url(#geyser-arr)"
      />
      <text
        x={fX + wPx / 2}
        y={topY - 28}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#4338ca"
      >
        {m.w.toFixed(2)}&quot; W
      </text>

      {/* Front Height Arrow */}
      <line
        x1={fX - 24}
        y1={topY}
        x2={fX - 24}
        y2={topY + hPx}
        stroke="#4f46e5"
        strokeWidth="1.5"
        markerStart="url(#geyser-arr)"
        markerEnd="url(#geyser-arr)"
      />
      <text
        x={fX - 30}
        y={topY + hPx / 2}
        textAnchor="end"
        dominantBaseline="middle"
        fontSize="11"
        fontWeight="700"
        fill="#4338ca"
      >
        {m.h.toFixed(2)}&quot; H
      </text>
      <text
        x={fX + wPx / 2}
        y={totalH - 12}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#0f172a"
      >
        FRONT VIEW
      </text>

      {/* SIDE VIEW */}
      {showBuffer && (
        <rect
          x={sX - bufPx}
          y={topY - bufPx}
          width={dPx + bufPx}
          height={hPx + (showPipes ? pipePx : 0) + bufPx * 2}
          rx="8"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
      )}
      <rect
        x={sX}
        y={topY}
        width={dPx}
        height={hPx}
        rx="12"
        fill="#f8fafc"
        stroke="#334155"
        strokeWidth="2"
      />
      <line
        x1={sX + dPx + 8}
        y1={topY - 10}
        x2={sX + dPx + 8}
        y2={topY + hPx + 20}
        stroke="#64748b"
        strokeWidth="3"
      />
      <rect x={sX + dPx} y={topY + 22} width="8" height="8" fill="#64748b" />
      <rect
        x={sX + dPx}
        y={topY + hPx - 30}
        width="8"
        height="8"
        fill="#64748b"
      />
      <text
        x={sX + dPx + 22}
        y={topY + hPx / 2}
        transform={`rotate(90 ${sX + dPx + 22} ${topY + hPx / 2})`}
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="#64748b"
        letterSpacing="1.5"
      >
        MOUNTING WALL
      </text>

      {/* Side Depth Arrow */}
      <line
        x1={sX}
        y1={topY - 22}
        x2={sX + dPx}
        y2={topY - 22}
        stroke="#4f46e5"
        strokeWidth="1.5"
        markerStart="url(#geyser-arr)"
        markerEnd="url(#geyser-arr)"
      />
      <text
        x={sX + dPx / 2}
        y={topY - 28}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#4338ca"
      >
        {m.d.toFixed(2)}&quot; D
      </text>
      <text
        x={sX + dPx / 2}
        y={totalH - 12}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#0f172a"
      >
        SIDE VIEW (DEPTH)
      </text>
    </svg>
  );
}

export function GeyserExplorer({
  db,
  role,
  onDbChange,
  onOpenLightbox,
}: GeyserExplorerProps) {
  const isAdmin = role === "admin";
  const models = useMemo(
    () =>
      sortGeyserModels(
        db.geyserModels?.length ? db.geyserModels : DEFAULT_GEYSER_MODELS,
      ),
    [db.geyserModels],
  );

  const [subTab, setSubTab] = useState<GeyserSubTab>("studio");
  const [selectedId, setSelectedId] = useState<string>(models[0]?.id || "");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [ipx4Only, setIpx4Only] = useState(false);

  // Blueprint toggles
  const [showBuffer, setShowBuffer] = useState(true);
  const [showPipes, setShowPipes] = useState(true);

  // Filters
  const [studioSearch, setStudioSearch] = useState("");
  const [fltModel, setFltModel] = useState("");
  const [fltMaxW, setFltMaxW] = useState("");
  const [fltMaxInstH, setFltMaxInstH] = useState("");
  const [fltIpx, setFltIpx] = useState("");
  const [fltPressure, setFltPressure] = useState("");
  const [fltTank, setFltTank] = useState("");
  const [fltMaxPrice, setFltMaxPrice] = useState("");

  // Electricity calculator
  const [calcTin, setCalcTin] = useState(15);
  const [calcTout, setCalcTout] = useState(45);
  const [calcEff, setCalcEff] = useState(93);
  const [calcTariff, setCalcTariff] = useState(8.5);
  const [calcCycles, setCalcCycles] = useState(3);

  // Photo upload states
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [savingModels, setSavingModels] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  // Add/Edit Model native <dialog>
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingModel, setEditingModel] = useState<GeyserModel | null>(null);
  const [fBrand, setFBrand] = useState("");
  const [fModel, setFModel] = useState("");
  const [fSku, setFSku] = useState("");
  const [fW, setFW] = useState("");
  const [fD, setFD] = useState("");
  const [fH, setFH] = useState("");
  const [fWatts, setFWatts] = useState("3000");
  const [fPressure, setFPressure] = useState("6.5 Bar");
  const [fIpx, setFIpx] = useState("No IPX4");
  const [fTank, setFTank] = useState("");
  const [fElem, setFElem] = useState("");
  const [fWeight, setFWeight] = useState("");
  const [fWarranty, setFWarranty] = useState("2Y Prod / 5Y Tank / 2Y Elem");
  const [fNotes, setFNotes] = useState("");
  const [fSource, setFSource] = useState("");

  useEffect(() => {
    if (!models.some((m) => m.id === selectedId) && models[0]) {
      setSelectedId(models[0].id);
    }
  }, [models, selectedId]);

  const filteredModels = useMemo(() => {
    const sq = studioSearch.toLowerCase().trim();
    const fm = fltModel.toLowerCase().trim();
    const maxW = parseFloat(fltMaxW);
    const maxInstH = parseFloat(fltMaxInstH);
    const maxP = parseFloat(fltMaxPrice);
    const ft = fltTank.toLowerCase().trim();

    return models.filter((m) => {
      if (ipx4Only && m.ipx !== "IPX4") return false;
      if (fltIpx && m.ipx !== fltIpx) return false;
      if (fltPressure && m.pressure !== fltPressure) return false;
      if (!Number.isNaN(maxW) && m.w > maxW) return false;
      if (!Number.isNaN(maxInstH) && m.h + 8 > maxInstH) return false;
      if (ft && !(m.tank + " " + m.element).toLowerCase().includes(ft))
        return false;
      if (!Number.isNaN(maxP)) {
        const lp = lowestGeyserPrice(m);
        if (lp === null || lp > maxP) return false;
      }
      const hay =
        `${m.brand} ${m.model} ${m.sku} ${m.ipx} ${m.tank} ${m.element}`.toLowerCase();
      if (sq && !hay.includes(sq)) return false;
      if (fm && !hay.includes(fm)) return false;
      return true;
    });
  }, [
    models,
    ipx4Only,
    studioSearch,
    fltModel,
    fltMaxW,
    fltMaxInstH,
    fltIpx,
    fltPressure,
    fltTank,
    fltMaxPrice,
  ]);

  const activeModel =
    models.find((m) => m.id === selectedId) || filteredModels[0] || models[0];
  const ipx4Count = models.filter((m) => m.ipx === "IPX4").length;

  async function persistModels(nextModels: GeyserModel[]) {
    setSavingModels(true);
    try {
      const updated = await patchHomeDb({
        geyserModels: sortGeyserModels(nextModels),
      });
      onDbChange(updated);
    } finally {
      setSavingModels(false);
    }
  }

  async function handleUploadModelPhotos(
    modelId: string,
    fileList: FileList | null,
  ) {
    if (!fileList || fileList.length === 0 || !isAdmin) return;
    const files = Array.from(fileList).filter((f) => f.size > 0);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const uploadedUrls: string[] = [];
      for (const f of files) {
        const ready = await compressImageFile(f, 1600, 0.85);
        const fd = new FormData();
        fd.append("file", ready);
        fd.append("prefix", `geyser-${modelId}`);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = (await res.json()) as { url?: string };
        if (res.ok && data.url) {
          uploadedUrls.push(data.url);
        }
      }
      if (uploadedUrls.length > 0) {
        const nextModels = models.map((m) =>
          m.id === modelId
            ? { ...m, photos: [...(m.photos || []), ...uploadedUrls] }
            : m,
        );
        await persistModels(nextModels);
      }
    } finally {
      setUploadingPhotos(false);
    }
  }

  async function handleDeleteModelPhoto(modelId: string, urlToRemove: string) {
    if (!isAdmin) return;
    if (!confirm("Remove this uploaded geyser photo?")) return;
    const nextModels = models.map((m) =>
      m.id === modelId
        ? { ...m, photos: (m.photos || []).filter((u) => u !== urlToRemove) }
        : m,
    );
    await persistModels(nextModels);
  }

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev,
    );
  }

  function openModelDialog(m: GeyserModel | null) {
    setEditingModel(m);
    setFBrand(m ? m.brand : "");
    setFModel(m ? m.model : "");
    setFSku(m ? m.sku : "");
    setFW(m ? String(m.w) : "");
    setFD(m ? String(m.d) : "");
    setFH(m ? String(m.h) : "");
    setFWatts(m ? String(m.watts) : "3000");
    setFPressure(m ? m.pressure : "6.5 Bar");
    setFIpx(m ? m.ipx : "No IPX4");
    setFTank(m ? m.tank : "");
    setFElem(m ? m.element : "");
    setFWeight(m && m.weightLb ? String(m.weightLb) : "");
    setFWarranty(m ? m.warranty : "2Y Prod / 5Y Tank / 2Y Elem");
    setFNotes(m ? m.notes : "");
    setFSource(m ? m.source : "");
    dialogRef.current?.showModal();
  }

  async function handleModelSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    const id = editingModel ? editingModel.id : `custom-${Date.now()}`;
    const entry: GeyserModel = {
      id,
      brand: fBrand.trim(),
      model: fModel.trim(),
      sku: fSku.trim() || "CUSTOM",
      w: parseFloat(fW),
      d: parseFloat(fD),
      h: parseFloat(fH),
      watts: parseInt(fWatts, 10) || 3000,
      pressure: fPressure.trim(),
      ipx: fIpx,
      tank: fTank.trim() || "SS304",
      element: fElem.trim() || "Copper",
      weightLb: parseFloat(fWeight) || null,
      warranty: fWarranty.trim(),
      notes: fNotes.trim(),
      body: editingModel ? editingModel.body : "ABS",
      thermostat: editingModel ? editingModel.thermostat : "Auto Cut-off",
      kit: editingModel ? editingModel.kit : "Wall kit, manual",
      safety: editingModel ? editingModel.safety : "PRV, Thermal Cutout",
      cert: editingModel ? editingModel.cert : "ISI",
      verStatus: editingModel ? editingModel.verStatus : "User Added",
      source: fSource.trim() || (editingModel ? editingModel.source : "#"),
      prices: editingModel ? editingModel.prices : [],
      photos: editingModel ? editingModel.photos || [] : [],
    };
    const nextModels = editingModel
      ? models.map((m) => (m.id === id ? entry : m))
      : [...models, entry];
    setSelectedId(id);
    dialogRef.current?.close();
    await persistModels(nextModels);
  }

  async function handleDeleteModel(id: string) {
    if (!isAdmin) return;
    if (!confirm("Delete this geyser model from the explorer?")) return;
    const nextModels = models.filter((m) => m.id !== id);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    await persistModels(nextModels);
  }

  async function handleResetDefaults() {
    if (!isAdmin) return;
    if (
      !confirm(
        "Reset geyser explorer models back to the default 27 verified models? (Uploaded photos on custom edits will be cleared.)",
      )
    )
      return;
    setCompareIds([]);
    await persistModels(DEFAULT_GEYSER_MODELS);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(models, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "India_3L_Instant_Geyser_Research.json";
    a.click();
  }

  function exportCsv() {
    const header = [
      "Brand",
      "Model",
      "SKU",
      "Width_in",
      "Depth_in",
      "Height_in",
      "Install_H_in",
      "Volume_cu_in",
      "IPX",
      "Wattage",
      "Pressure",
      "Tank",
      "Element",
      "Weight_lb",
      "Warranty",
      "Lowest_INR",
    ];
    const rows = models.map((m) => [
      m.brand,
      m.model,
      m.sku,
      m.w,
      m.d,
      m.h,
      (m.h + 8).toFixed(2),
      (m.w * m.d * m.h).toFixed(2),
      m.ipx,
      m.watts,
      m.pressure,
      m.tank,
      m.element,
      m.weightLb ?? "",
      m.warranty,
      lowestGeyserPrice(m) ?? "",
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    a.download = "India_3L_Instant_Geyser_Research.csv";
    a.click();
  }

  // Electricity calc values
  const dT = Math.max(1, calcTout - calcTin);
  const effRatio = calcEff / 100;
  const idealKwh = 3.0 * 0.0011622 * dT;
  const actualKwh = idealKwh / effRatio;
  const time3kw = (actualKwh / 3.0) * 60;
  const time45kw = (actualKwh / 4.5) * 60;
  const costCycle = actualKwh * calcTariff;
  const dailyCost = costCycle * calcCycles;
  const monthlyCost = dailyCost * 30;
  const annualCost = dailyCost * 365;

  const compareItems = compareIds
    .map((id) => models.find((m) => m.id === id))
    .filter((m): m is GeyserModel => Boolean(m));

  return (
    <div className="space-y-4">
      {/* Explorer Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <rect x="4" y="3" width="16" height="18" rx="3" />
                <line x1="8" y1="8" x2="16" y2="8" />
                <circle cx="12" cy="14" r="2.5" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                3L Instant Geyser Explorer &amp; Exact Dimension Studio
              </h3>
              <p className="text-[11px] text-slate-500">
                Verified IPX4 splash protection, official dimensions (&lt;9.00&quot;
                width), to-scale blueprints &amp; actual product photos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              ● {ipx4Count} Verified IPX4
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
              Showing {filteredModels.length} of {models.length}
            </span>
            {savingModels && (
              <span className="inline-flex items-center gap-1 text-[11px] text-indigo-600 font-semibold">
                <Loader2 className="h-3 w-3 animate-spin" />
                Saving...
              </span>
            )}
          </div>
        </div>

        {/* Sub-Tabs & Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <nav className="flex flex-wrap gap-1.5" aria-label="Geyser Explorer views">
            {(
              [
                ["studio", "Blueprint Studio"],
                ["catalog", "Catalog & Filters"],
                ["compare", `Compare (${compareIds.length}/4)`],
                ["calc", "Electricity Calc"],
                ["audit", "Excluded & Audit"],
              ] as [GeyserSubTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  subTab === id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-1.5">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={ipx4Only}
                onChange={(e) => setIpx4Only(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              IPX4 Only
            </label>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openModelDialog(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Model
              </button>
            )}
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3 w-3" />
              CSV
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              JSON
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: BLUEPRINT STUDIO */}
      {subTab === "studio" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Model List */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col max-h-[820px]">
            <div className="p-3 border-b border-slate-200">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Select a Model to Inspect
                </span>
                <span className="text-[10px] text-slate-400">W × D × H (in)</span>
              </div>
              <input
                type="text"
                value={studioSearch}
                onChange={(e) => setStudioSearch(e.target.value)}
                placeholder="Search brand, model, SKU, IPX4..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="overflow-y-auto p-2 space-y-1.5 flex-1">
              {filteredModels.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No models match your filters.
                </div>
              ) : (
                filteredModels.map((m) => {
                  const lp = lowestGeyserPrice(m);
                  const kg = weightToKg(m.weightLb);
                  const rt = getGeyserRating(m);
                  const photoCount = (m.photos || []).length;
                  const active = activeModel?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                        active
                          ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-300"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-xs text-slate-900">
                          {m.brand} {m.model}
                        </div>
                        <div className="font-bold text-xs text-slate-900 shrink-0">
                          {lp ? `₹${lp.toLocaleString("en-IN")}` : "—"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5 font-mono">
                        <span>
                          {m.w.toFixed(2)}&quot; × {m.d.toFixed(2)}&quot; ×{" "}
                          {m.h.toFixed(2)}&quot;
                        </span>
                        <span>{m.pressure}</span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 gap-1">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${ipxBadgeClass(m.ipx)}`}
                          >
                            {m.ipx}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {kg ? `${kg} kg` : "Wt: —"}
                          </span>
                          {photoCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                              <Camera className="h-2.5 w-2.5" />
                              {photoCount}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 truncate max-w-[105px]">
                          {m.tank}
                        </span>
                      </div>

                      {/* Meter Rating, Stars & Popularity */}
                      <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1">
                          <span className="text-[10px] font-bold text-indigo-700">
                            {rt.score}/10
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden max-w-[72px]">
                            <div
                              className="h-full bg-indigo-600 rounded-full"
                              style={{ width: `${Number(rt.score) * 10}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span
                            className="text-[10px] text-amber-500 tracking-tighter"
                            title={`${rt.stars} / 5 user rating`}
                          >
                            {rt.starStr}{" "}
                            <span className="text-slate-600 font-semibold">
                              {rt.stars}
                            </span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            {rt.pop}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Blueprint Inspector + Actual Geyser Photo Upload Gallery */}
          <div className="lg:col-span-8 space-y-4">
            {activeModel && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                {/* Inspector Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-lg font-bold text-slate-900">
                        {activeModel.brand} {activeModel.model} (
                        {(activeModel.watts / 1000).toFixed(
                          activeModel.watts % 1000 ? 1 : 0,
                        )}
                        kW)
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${ipxBadgeClass(activeModel.ipx)}`}
                      >
                        {activeModel.ipx}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      EXACT OFFICIAL DIMENSIONS: W {activeModel.w.toFixed(2)}
                      &quot; × D {activeModel.d.toFixed(2)}&quot; × H{" "}
                      {activeModel.h.toFixed(2)}&quot; | SKU: {activeModel.sku}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showBuffer}
                        onChange={(e) => setShowBuffer(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      1&quot; Clearance
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPipes}
                        onChange={(e) => setShowPipes(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      8&quot; Pipe Zone
                    </label>
                    <a
                      href={activeModel.source || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      Official Page
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Actual Geyser Photos Section (Manual Upload per Model) */}
                <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Camera className="h-4 w-4 text-sky-600" />
                      <span className="text-xs font-bold text-slate-900">
                        Actual Geyser Photos — {activeModel.brand}{" "}
                        {activeModel.model} ({(activeModel.photos || []).length})
                      </span>
                    </div>
                    {isAdmin && (
                      <label className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer transition">
                        {uploadingPhotos ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {uploadingPhotos ? "Uploading..." : "Upload Photos"}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          disabled={uploadingPhotos}
                          onChange={(e) => {
                            void handleUploadModelPhotos(
                              activeModel.id,
                              e.target.files,
                            );
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {(activeModel.photos || []).length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {(activeModel.photos || []).map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-square shadow-xs"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenLightbox(url)}
                            className="w-full h-full cursor-pointer block"
                            title="Click to zoom"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`${activeModel.brand} ${activeModel.model} photo ${idx + 1}`}
                              className="w-full h-full object-contain p-1 group-hover:scale-105 transition"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                              <ZoomIn className="h-2.5 w-2.5" />
                              Zoom
                            </span>
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteModelPhoto(activeModel.id, url)
                              }
                              className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-white/90 hover:bg-rose-600 hover:text-white text-rose-600 border border-slate-200 shadow-xs cursor-pointer transition"
                              title="Remove photo"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : isAdmin ? (
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingPhoto(true);
                      }}
                      onDragLeave={() => setIsDraggingPhoto(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingPhoto(false);
                        void handleUploadModelPhotos(
                          activeModel.id,
                          e.dataTransfer.files,
                        );
                      }}
                      className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-3.5 text-center cursor-pointer transition ${
                        isDraggingPhoto
                          ? "border-sky-600 bg-sky-100/60"
                          : "border-sky-300 bg-white/80 hover:border-sky-500"
                      }`}
                    >
                      <Upload className="h-5 w-5 text-sky-600 mb-1" />
                      <span className="text-xs font-semibold text-slate-700">
                        Drag &amp; drop or click to upload actual photos of{" "}
                        {activeModel.brand} {activeModel.model}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5">
                        Supports multiple images • Saved permanently for this
                        model
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        disabled={uploadingPhotos}
                        onChange={(e) => {
                          void handleUploadModelPhotos(
                            activeModel.id,
                            e.target.files,
                          );
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      No actual product photos uploaded for this model yet.
                    </p>
                  )}
                </div>

                {/* SVG Blueprint Canvas */}
                <div className="blueprint-grid rounded-xl border border-slate-200 p-3 flex items-center justify-center overflow-x-auto">
                  <div className="w-full flex justify-center min-w-[500px]">
                    <BlueprintSvg
                      m={activeModel}
                      showBuffer={showBuffer}
                      showPipes={showPipes}
                    />
                  </div>
                </div>

                {/* 4 Key Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Lowest Price
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {lowestGeyserPrice(activeModel)
                        ? `₹${lowestGeyserPrice(activeModel)!.toLocaleString("en-IN")}`
                        : "Unverified"}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Pressure Rating
                    </div>
                    <div className="text-base font-bold text-indigo-600 mt-0.5">
                      {activeModel.pressure}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Tank &amp; Element
                    </div>
                    <div className="text-[11px] font-semibold text-slate-800 mt-0.5 leading-snug">
                      {activeModel.tank} • {activeModel.element}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Warranty
                    </div>
                    <div className="text-[11px] font-semibold text-slate-800 mt-0.5 leading-snug">
                      {activeModel.warranty}
                    </div>
                  </div>
                </div>

                {/* Detailed Spec Strip */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
                    <div>
                      <span className="font-semibold text-slate-600">
                        Body / IPX:
                      </span>{" "}
                      {activeModel.body} ({activeModel.ipx})
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">
                        Thermostat &amp; Safety:
                      </span>{" "}
                      {activeModel.thermostat} • {activeModel.safety}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">
                        In-Box Kit:
                      </span>{" "}
                      {activeModel.kit || "Unverified"}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
                    <div>
                      <span className="font-semibold text-slate-600">
                        Weight:
                      </span>{" "}
                      {weightToKg(activeModel.weightLb)
                        ? `${weightToKg(activeModel.weightLb)} kg (${activeModel.weightLb!.toFixed(2)} lb)`
                        : "Unverified"}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">
                        Bounding Volume:
                      </span>{" "}
                      {(activeModel.w * activeModel.d * activeModel.h).toFixed(
                        2,
                      )}{" "}
                      cu in
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">
                        Install Height (H+8&quot;):
                      </span>{" "}
                      {(activeModel.h + 8).toFixed(2)}&quot; (H + 8.00&quot;)
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">
                        Cert / Status:
                      </span>{" "}
                      {activeModel.cert} • {activeModel.verStatus}
                    </div>
                  </div>
                </div>

                {/* Highlights */}
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-indigo-900">Key Highlights:</strong>{" "}
                    {activeModel.notes || "—"}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(activeModel.id)}
                      className="px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer"
                    >
                      {compareIds.includes(activeModel.id)
                        ? "✓ In Compare"
                        : "+ Compare"}
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openModelDialog(activeModel)}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                {/* Verified Retailer Prices */}
                <div>
                  <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Verified Retailer Prices &amp; Direct Links
                  </h5>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Verified retailer prices"
                    className="overflow-x-auto border border-slate-200 rounded-xl"
                  >
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Retailer</th>
                          <th className="px-3 py-2">MRP</th>
                          <th className="px-3 py-2">Selling Price</th>
                          <th className="px-3 py-2">Stock</th>
                          <th className="px-3 py-2">Verified</th>
                          <th className="px-3 py-2">Link</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(activeModel.prices || []).length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-3 py-3 text-center text-slate-400"
                            >
                              No retailer prices recorded.
                            </td>
                          </tr>
                        ) : (
                          activeModel.prices.map((p, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-medium text-slate-800">
                                {p.retailer}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                ₹{Number(p.mrp || 0).toLocaleString("en-IN")}
                              </td>
                              <td className="px-3 py-2 font-bold text-slate-900">
                                ₹{Number(p.price || 0).toLocaleString("en-IN")}
                              </td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                                  {p.stock || "In Stock"}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                                {formatOrdinalDate(p.date || GEYSER_VERIFY_DATE)}
                              </td>
                              <td className="px-3 py-2">
                                <a
                                  href={p.url || "#"}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-indigo-600 hover:underline font-semibold"
                                >
                                  Open ↗
                                </a>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CATALOG WITH ROW-HEADER FILTERS */}
      {subTab === "catalog" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600">
              Use the <strong>row-header filters</strong> below each column
              title. Hover the info icon for definitions.
            </div>
            <button
              type="button"
              onClick={() => {
                setFltModel("");
                setFltMaxW("");
                setFltMaxInstH("");
                setFltIpx("");
                setFltPressure("");
                setFltTank("");
                setFltMaxPrice("");
                setIpx4Only(false);
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="3L Geyser catalog table"
            className="overflow-x-auto max-h-[680px]"
          >
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Model &amp; SKU
                      <InfoTip text="Official brand, series name, and SKU/model code." />
                    </div>
                    <input
                      value={fltModel}
                      onChange={(e) => setFltModel(e.target.value)}
                      placeholder="Filter model/SKU..."
                      className="mt-1.5 w-36 px-2 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      W × D × H (in)
                      <InfoTip text='Actual cabinet width, depth, and height in inches. Strictly <9.00" wide.' />
                    </div>
                    <input
                      type="number"
                      step="0.1"
                      value={fltMaxW}
                      onChange={(e) => setFltMaxW(e.target.value)}
                      placeholder="Max W (in)"
                      className="mt-1.5 w-24 px-2 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Install H
                      <InfoTip text='Cabinet height + 8.00" vertical allowance for bottom pipes & valves.' />
                    </div>
                    <input
                      type="number"
                      step="0.5"
                      value={fltMaxInstH}
                      onChange={(e) => setFltMaxInstH(e.target.value)}
                      placeholder="Max H+8"
                      className="mt-1.5 w-20 px-2 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      IPX
                      <InfoTip text="Ingress protection against water splashes. IPX4 is bathroom splash-proof." />
                    </div>
                    <select
                      value={fltIpx}
                      onChange={(e) => setFltIpx(e.target.value)}
                      className="mt-1.5 w-24 px-1.5 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    >
                      <option value="">All</option>
                      <option value="IPX4">IPX4 Only</option>
                      <option value="Variant IPX4">Variant IPX4</option>
                      <option value="No IPX4">No IPX4</option>
                    </select>
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Pressure
                      <InfoTip text="Maximum working pressure. 8.0 Bar is ideal for high-rise towers." />
                    </div>
                    <select
                      value={fltPressure}
                      onChange={(e) => setFltPressure(e.target.value)}
                      className="mt-1.5 w-20 px-1.5 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    >
                      <option value="">All</option>
                      <option value="8.0 Bar">8.0 Bar</option>
                      <option value="6.5 Bar">6.5 Bar</option>
                      <option value="6.0 Bar">6.0 Bar</option>
                    </select>
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Tank &amp; Element
                      <InfoTip text="Inner tank grade/coating and heating element alloy." />
                    </div>
                    <input
                      value={fltTank}
                      onChange={(e) => setFltTank(e.target.value)}
                      placeholder="Filter tank..."
                      className="mt-1.5 w-28 px-2 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    Weight
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Lowest ₹
                      <InfoTip text="Lowest verified selling price across tracked retailers." />
                    </div>
                    <input
                      type="number"
                      step="100"
                      value={fltMaxPrice}
                      onChange={(e) => setFltMaxPrice(e.target.value)}
                      placeholder="Max ₹"
                      className="mt-1.5 w-20 px-2 py-1 text-[11px] font-normal border border-slate-300 rounded bg-white"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredModels.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-6 text-center text-slate-400"
                    >
                      No models match the active filters.
                    </td>
                  </tr>
                ) : (
                  filteredModels.map((m) => {
                    const lp = lowestGeyserPrice(m);
                    const inComp = compareIds.includes(m.id);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2">
                          <div className="font-bold text-slate-900">
                            {m.brand} {m.model}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {m.sku}
                            {(m.photos || []).length > 0 &&
                              ` • ${(m.photos || []).length} photo(s)`}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-700 whitespace-nowrap">
                          {m.w.toFixed(2)} × {m.d.toFixed(2)} × {m.h.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-700">
                          {(m.h + 8).toFixed(2)}&quot;
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${ipxBadgeClass(m.ipx)}`}
                          >
                            {m.ipx}
                          </span>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {m.pressure}
                        </td>
                        <td
                          className="px-3 py-2 max-w-[160px] truncate"
                          title={`${m.tank} • ${m.element}`}
                        >
                          {m.tank}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {m.weightLb ? `${weightToKg(m.weightLb)} kg` : "—"}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                          {lp ? `₹${lp.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(m.id);
                              setSubTab("studio");
                            }}
                            className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold hover:bg-indigo-100 cursor-pointer"
                          >
                            SVG
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(m.id)}
                            className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                              inComp
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {inComp ? "✓" : "+Cmp"}
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openModelDialog(m)}
                                className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold hover:bg-slate-200 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteModel(m.id)}
                                className="px-2 py-1 rounded bg-rose-50 text-rose-600 text-[10px] font-semibold hover:bg-rose-100 cursor-pointer"
                              >
                                Del
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COMPARE */}
      {subTab === "compare" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-900">
              Side-by-Side Comparison (up to 4 models)
            </h4>
            {compareItems.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>
          {compareItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Select 2 to 4 models from the Blueprint Studio or Catalog to
              compare them side by side.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="p-2.5 bg-slate-50 text-slate-600 font-semibold w-40">
                      Specification
                    </th>
                    {compareItems.map((m) => (
                      <th
                        key={m.id}
                        className="p-2.5 bg-indigo-50/60 font-bold text-slate-900 min-w-[160px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            {m.brand} {m.model}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(m.id)}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-2.5 font-semibold text-slate-600 bg-slate-50/50">
                      Actual Photos
                    </td>
                    {compareItems.map((m) => (
                      <td key={m.id} className="p-2.5">
                        {(m.photos || []).length > 0 ? (
                          <button
                            type="button"
                            onClick={() => onOpenLightbox(m.photos![0])}
                            className="h-16 w-16 rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.photos![0]}
                              alt={m.model}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ) : (
                          <span className="text-slate-400">No photo</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {(
                    [
                      [
                        "Dimensions (W×D×H in)",
                        (m) =>
                          `${m.w.toFixed(2)}" × ${m.d.toFixed(2)}" × ${m.h.toFixed(2)}"`,
                      ],
                      ['Install Height (H+8")', (m) => `${(m.h + 8).toFixed(2)}"`],
                      [
                        "Bounding Vol (cu in)",
                        (m) => (m.w * m.d * m.h).toFixed(2),
                      ],
                      ["IPX Rating", (m) => m.ipx],
                      ["Wattage", (m) => `${m.watts} W`],
                      ["Pressure", (m) => m.pressure],
                      ["Tank", (m) => m.tank],
                      ["Element", (m) => m.element],
                      [
                        "Weight",
                        (m) =>
                          m.weightLb
                            ? `${weightToKg(m.weightLb)} kg (${m.weightLb.toFixed(2)} lb)`
                            : "Unverified",
                      ],
                      ["Warranty", (m) => m.warranty],
                      [
                        "Lowest Price",
                        (m) => {
                          const lp = lowestGeyserPrice(m);
                          return lp
                            ? `₹${lp.toLocaleString("en-IN")}`
                            : "Unverified";
                        },
                      ],
                    ] as [string, (m: GeyserModel) => string][]
                  ).map(([label, fn]) => (
                    <tr key={label}>
                      <td className="p-2.5 font-semibold text-slate-600 bg-slate-50/50">
                        {label}
                      </td>
                      {compareItems.map((m) => (
                        <td key={m.id} className="p-2.5 text-slate-800">
                          {fn(m)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ELECTRICITY CALCULATOR */}
      {subTab === "calc" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5">
            <h4 className="text-sm font-bold text-slate-900">
              Thermodynamic Parameters
            </h4>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Inlet Water Temp (°C): {calcTin}
              </label>
              <input
                type="range"
                min={5}
                max={35}
                value={calcTin}
                onChange={(e) => setCalcTin(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Target Outlet Temp (°C): {calcTout}
              </label>
              <input
                type="range"
                min={35}
                max={75}
                value={calcTout}
                onChange={(e) => setCalcTout(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Thermal Efficiency (%): {calcEff}%
              </label>
              <input
                type="range"
                min={80}
                max={98}
                value={calcEff}
                onChange={(e) => setCalcEff(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Electricity Tariff (₹/kWh)
              </label>
              <input
                type="number"
                step="0.5"
                value={calcTariff}
                onChange={(e) => setCalcTariff(Number(e.target.value) || 8.5)}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Daily 3L Cycles
              </label>
              <select
                value={calcCycles}
                onChange={(e) => setCalcCycles(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={1}>1 cycle/day (Minimal)</option>
                <option value={2}>2 cycles/day (Couple)</option>
                <option value={3}>3 cycles/day (Kitchen/Wash)</option>
                <option value={5}>5 cycles/day (Family)</option>
                <option value={8}>8 cycles/day (Heavy)</option>
                <option value={10}>10 cycles/day (Commercial)</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
            <h4 className="text-sm font-bold text-slate-900">
              Energy &amp; Running Cost Output (3.0L Batch)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ["ΔT Temperature Rise", `${dT} °C`],
                ["Energy / 3L Cycle", `${actualKwh.toFixed(4)} kWh`],
                [
                  "Heat Time (3kW / 4.5kW)",
                  `${time3kw.toFixed(2)}m / ${time45kw.toFixed(2)}m`,
                ],
                ["Cost / Cycle", `₹${costCycle.toFixed(2)}`],
                ["Monthly Cost (30d)", `₹${monthlyCost.toFixed(0)}`],
                ["Annual Cost (365d)", `₹${annualCost.toFixed(0)}`],
              ].map(([l, v]) => (
                <div
                  key={l}
                  className="bg-slate-50 rounded-xl p-3 border border-slate-200"
                >
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    {l}
                  </div>
                  <div className="text-base font-bold text-indigo-700 mt-1">
                    {v}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
              <strong>Wattage vs. Consumption:</strong> A 3000W (3 kW) rating
              determines heating <em>speed</em> (~2.2–3.8 min for ΔT 30–50°C),
              not wasted energy. Actual electricity used (kWh) depends on water
              mass, temperature rise (ΔT), and efficiency.
            </p>
          </div>
        </div>
      )}

      {/* TAB 5: EXCLUDED & AUDIT */}
      {subTab === "audit" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            Excluded Models (Width ≥ 9.00 inches)
          </h4>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold">
                <tr>
                  <th className="px-3 py-2">Brand &amp; Model</th>
                  <th className="px-3 py-2">Width (in)</th>
                  <th className="px-3 py-2">Reason Excluded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {EXCLUDED_GEYSER_MODELS.map((e) => (
                  <tr key={e.name}>
                    <td className="px-3 py-2 font-semibold text-slate-800">
                      {e.name}
                    </td>
                    <td className="px-3 py-2 font-mono text-rose-600">{e.w}</td>
                    <td className="px-3 py-2 text-slate-600">{e.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Native <dialog> Add/Edit Model Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="geyser-modal-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto rounded-2xl border border-slate-200 shadow-2xl p-0 w-[94vw] max-w-2xl backdrop:bg-slate-900/40"
      >
        <form onSubmit={handleModelSubmit} className="p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h1
              id="geyser-modal-title"
              className="text-base font-bold text-slate-900"
            >
              {editingModel ? "Edit Geyser Model" : "Add Geyser Model"}
            </h1>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close modal"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="font-semibold text-slate-600">Brand</label>
              <input
                required
                value={fBrand}
                onChange={(e) => setFBrand(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Model</label>
              <input
                required
                value={fModel}
                onChange={(e) => setFModel(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">SKU</label>
              <input
                value={fSku}
                onChange={(e) => setFSku(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">
                Width (in &lt;9)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={fW}
                onChange={(e) => setFW(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Depth (in)</label>
              <input
                type="number"
                step="0.01"
                required
                value={fD}
                onChange={(e) => setFD(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">
                Height (in)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={fH}
                onChange={(e) => setFH(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">
                Wattage (W)
              </label>
              <input
                type="number"
                value={fWatts}
                onChange={(e) => setFWatts(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Pressure</label>
              <input
                value={fPressure}
                onChange={(e) => setFPressure(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">IPX Rating</label>
              <select
                value={fIpx}
                onChange={(e) => setFIpx(e.target.value)}
                className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
              >
                <option>IPX4</option>
                <option>Variant IPX4</option>
                <option>No IPX4</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600">Tank</label>
              <input
                value={fTank}
                onChange={(e) => setFTank(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Element</label>
              <input
                value={fElem}
                onChange={(e) => setFElem(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">
                Weight (lb)
              </label>
              <input
                type="number"
                step="0.01"
                value={fWeight}
                onChange={(e) => setFWeight(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="font-semibold text-slate-600">Warranty</label>
              <input
                value={fWarranty}
                onChange={(e) => setFWarranty(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="font-semibold text-slate-600">
                Official Source URL
              </label>
              <input
                value={fSource}
                onChange={(e) => setFSource(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="font-semibold text-slate-600">
                Body / Safety / Notes
              </label>
              <input
                value={fNotes}
                onChange={(e) => setFNotes(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              Save Model
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

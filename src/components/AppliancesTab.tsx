"use client";

import { useEffect, useState } from "react";
import {
  Ruler,
  Wind,
  Tv,
  Refrigerator,
  Wrench,
  FileText,
  Calendar,
  Image as ImageIcon,
  ArrowRight,
  Flame,
  Zap,
  Pencil,
  Trash2,
  Plus,
  Check,
  X,
  Upload,
  Loader2,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import type {
  AppliancePurchase,
  HomeDb,
  MeasurementEntry,
  UserRole,
} from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { GeyserExplorer } from "./GeyserExplorer";
import { ElectricalLayoutTab } from "./ElectricalLayoutTab";
import { patchHomeDb } from "@/lib/home-patch";
import { compressImageFile } from "@/lib/image-compress";
import { formatOrdinalDate } from "@/lib/date-format";

interface AppliancesTabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  initialView?: "overview" | "details" | "electrical";
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenAppliancesMedia: () => void;
}

type AppliancesView = "overview" | "details" | "electrical";
type DetailTool = "geyser";

export function AppliancesTab({
  db,
  role,
  editMode = false,
  initialView = "overview",
  onDbChange,
  onOpenLightbox,
  onOpenAppliancesMedia,
}: AppliancesTabProps) {
  const isAdmin = role === "admin";
  const [view, setView] = useState<AppliancesView>(initialView);
  const [detailTool, setDetailTool] = useState<DetailTool>("geyser");

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  // Measurement inline edit/add state
  const [editingMeasId, setEditingMeasId] = useState<string | null>(null);
  const [measDraft, setMeasDraft] = useState<MeasurementEntry | null>(null);
  const [addingGroup, setAddingGroup] = useState<
    MeasurementEntry["group"] | null
  >(null);
  const [newLabel, setNewLabel] = useState("");
  const [newDims, setNewDims] = useState("");
  const [newNotes, setNewNotes] = useState("");

  // Purchase inline edit/add state
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(
    null,
  );
  const [purchaseDraft, setPurchaseDraft] =
    useState<AppliancePurchase | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const hidden = db.hiddenSections?.appliances || [];
  const isHidden = (key: string) => hidden.includes(key);

  async function toggleHideSection(key: string) {
    if (!isAdmin) return;
    const next = isHidden(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];
    const updated = await patchHomeDb({
      hiddenSections: { ...(db.hiddenSections || {}), appliances: next },
    });
    onDbChange(updated);
  }

  async function saveMeasurements(next: MeasurementEntry[]) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({ measurements: next });
      onDbChange(updated);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveMeasEdit() {
    if (!measDraft) return;
    await saveMeasurements(
      db.measurements.map((m) => (m.id === measDraft.id ? measDraft : m)),
    );
    setEditingMeasId(null);
    setMeasDraft(null);
  }

  async function handleAddMeasurement(group: MeasurementEntry["group"]) {
    if (!newLabel.trim() || !newDims.trim()) return;
    const entry: MeasurementEntry = {
      id: `m-${Date.now()}`,
      group,
      label: newLabel.trim(),
      dimensions: newDims.trim(),
      notes: newNotes.trim() || undefined,
    };
    await saveMeasurements([...db.measurements, entry]);
    setAddingGroup(null);
    setNewLabel("");
    setNewDims("");
    setNewNotes("");
  }

  async function handleDeleteMeasurement(id: string) {
    if (!confirm("Delete this measurement item?")) return;
    await saveMeasurements(db.measurements.filter((m) => m.id !== id));
  }

  async function savePurchases(next: AppliancePurchase[]) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({ appliancePurchases: next });
      onDbChange(updated);
    } finally {
      setSaving(false);
    }
  }

  function startNewPurchase() {
    const draft: AppliancePurchase = {
      id: `ap-${Date.now()}`,
      brand: "",
      model: "",
      specs: "",
      quantity: 1,
      dimensions: "",
      vendor: "",
      invoiceNo: "",
      purchaseDate: new Date().toISOString().slice(0, 10),
      deliveryDate: new Date().toISOString().slice(0, 10),
      unitPrice: 0,
      grandTotal: 0,
      paymentNotes: "",
      installationDate: "",
      installers: "",
      installationBreakdown: [],
      installationTotal: 0,
      notes: "",
      images: [],
    };
    setEditingPurchaseId("__new__");
    setPurchaseDraft(draft);
  }

  async function handleSavePurchase() {
    if (!purchaseDraft) return;
    const exists = db.appliancePurchases.some((p) => p.id === purchaseDraft.id);
    const next = exists
      ? db.appliancePurchases.map((p) =>
          p.id === purchaseDraft.id ? purchaseDraft : p,
        )
      : [purchaseDraft, ...db.appliancePurchases];
    await savePurchases(next);
    setEditingPurchaseId(null);
    setPurchaseDraft(null);
  }

  async function handleDeletePurchase(id: string) {
    if (!confirm("Delete this appliance purchase record?")) return;
    await savePurchases(db.appliancePurchases.filter((p) => p.id !== id));
  }

  async function handleUploadPurchaseImage(file: File | null) {
    if (!file || !purchaseDraft) return;
    setUploadingImg(true);
    try {
      const ready = await compressImageFile(file);
      const fd = new FormData();
      fd.append("file", ready);
      fd.append("prefix", "appliance");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) {
        setPurchaseDraft({
          ...purchaseDraft,
          images: [...purchaseDraft.images, data.url],
        });
      }
    } finally {
      setUploadingImg(false);
    }
  }

  const groups: {
    key: MeasurementEntry["group"];
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    iconColor: string;
  }[] = [
    {
      key: "appliances",
      title: "Appliances Dimensions",
      icon: Refrigerator,
      accentText: "text-emerald-700",
      iconColor: "text-emerald-600",
    },
    {
      key: "furniture",
      title: "Furniture Dimensions",
      icon: Tv,
      accentText: "text-indigo-700",
      iconColor: "text-indigo-600",
    },
    {
      key: "vents",
      title: "AC Vent Measurements",
      icon: Wind,
      accentText: "text-sky-700",
      iconColor: "text-sky-600",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header + Sub-Section Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
              <Ruler className="h-5 w-5 text-sky-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                Appliances, Purchases &amp; Measurements
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Exact appliance dimensions, purchases &amp; interactive
                Appliances Details research studio
              </p>
            </div>
          </div>

          <button
            onClick={onOpenAppliancesMedia}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer shrink-0 shadow-sm"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Appliances Media
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Section Filter Bar: Appliances & Sizes vs Appliances Details (Geyser Explorer) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView("overview")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                view === "overview"
                  ? "bg-sky-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              Appliances &amp; Sizes
            </button>
            <button
              type="button"
              onClick={() => setView("electrical")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                view === "electrical"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Electrical Layout (Switchboards)
            </button>
            <button
              type="button"
              onClick={() => setView("details")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                view === "details"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Appliances Details (Geyser Explorer)
            </button>
          </div>

          {view === "details" && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500">
                Appliance Filter:
              </span>
              <button
                type="button"
                onClick={() => setDetailTool("geyser")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  detailTool === "geyser"
                    ? "bg-indigo-100 text-indigo-800 border border-indigo-300"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                3L Instant Geyser Explorer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* VIEW 3: ELECTRICAL LAYOUT & SWITCHBOARDS */}
      {view === "electrical" && (
        <ElectricalLayoutTab
          db={db}
          role={role}
          editMode={editMode}
          onDbChange={onDbChange}
          onOpenLightbox={onOpenLightbox}
        />
      )}

      {/* VIEW 2: APPLIANCES DETAILS -> 3L GEYSER EXPLORER */}
      {view === "details" && detailTool === "geyser" && (
        <GeyserExplorer
          db={db}
          role={role}
          onDbChange={onDbChange}
          onOpenLightbox={onOpenLightbox}
        />
      )}

      {/* VIEW 1: APPLIANCES & SIZES OVERVIEW */}
      {view === "overview" && (
        <div className="space-y-4">
          {isAdmin && hidden.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <span>Hidden sections: {hidden.join(", ")}</span>
              <button
                type="button"
                onClick={async () => {
                  const updated = await patchHomeDb({
                    hiddenSections: {
                      ...(db.hiddenSections || {}),
                      appliances: [],
                    },
                  });
                  onDbChange(updated);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 font-semibold cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Restore Hidden Sections
              </button>
            </div>
          )}

          {/* Measurements Summary (3 columns) */}
          {!isHidden("measurements") && (
            <div className="space-y-2">
              {isAdmin && editMode && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void toggleHideSection("measurements")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <EyeOff className="h-3 w-3" />
                    Hide Measurements Grid
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {groups.map((grp) => {
                  const Icon = grp.icon;
                  const items = db.measurements.filter(
                    (m) => m.group === grp.key,
                  );
                  return (
                    <div
                      key={grp.key}
                      className={`rounded-2xl border bg-white p-3.5 shadow-sm space-y-2.5 ${
                        editMode
                          ? "border-indigo-300 ring-1 ring-indigo-100"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Icon className={`h-4 w-4 ${grp.iconColor}`} />
                          {grp.title}
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setAddingGroup(
                                addingGroup === grp.key ? null : grp.key,
                              );
                              setNewLabel("");
                              setNewDims("");
                              setNewNotes("");
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                        )}
                      </div>

                      {isAdmin && addingGroup === grp.key && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 space-y-1.5 text-xs">
                          <input
                            value={newLabel}
                            onChange={(e) => setNewLabel(e.target.value)}
                            placeholder="Item label (e.g. Geyser Slot)"
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          />
                          <input
                            value={newDims}
                            onChange={(e) => setNewDims(e.target.value)}
                            placeholder='Dimensions (e.g. 8.5" × 14")'
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono"
                          />
                          <input
                            value={newNotes}
                            onChange={(e) => setNewNotes(e.target.value)}
                            placeholder="Optional note"
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          />
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setAddingGroup(null)}
                              className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleAddMeasurement(grp.key)}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        {items.map((item) =>
                          isAdmin &&
                          editingMeasId === item.id &&
                          measDraft ? (
                            <div
                              key={item.id}
                              className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-2.5 space-y-1.5 text-xs"
                            >
                              <input
                                value={measDraft.label}
                                onChange={(e) =>
                                  setMeasDraft({
                                    ...measDraft,
                                    label: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                              />
                              <input
                                value={measDraft.dimensions}
                                onChange={(e) =>
                                  setMeasDraft({
                                    ...measDraft,
                                    dimensions: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                              />
                              <input
                                value={measDraft.notes || ""}
                                onChange={(e) =>
                                  setMeasDraft({
                                    ...measDraft,
                                    notes: e.target.value || undefined,
                                  })
                                }
                                placeholder="Note"
                                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                              />
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMeasId(null);
                                    setMeasDraft(null);
                                  }}
                                  className="p-1 rounded bg-white border border-slate-300 text-slate-600 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleSaveMeasEdit()}
                                  className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={item.id}
                              className="group rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-800">
                                  {item.label}
                                </div>
                                <div
                                  className={`text-xs font-mono font-bold ${grp.accentText} mt-0.5`}
                                >
                                  {item.dimensions}
                                </div>
                                {item.notes && (
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {item.notes}
                                  </div>
                                )}
                              </div>
                              {isAdmin && (
                                <div
                                  className={`flex items-center gap-1 shrink-0 ${
                                    editMode
                                      ? "opacity-100"
                                      : "opacity-0 group-hover:opacity-100"
                                  } transition`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMeasId(item.id);
                                      setMeasDraft({ ...item });
                                    }}
                                    className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                                    title="Edit measurement"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteMeasurement(item.id)
                                    }
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    title="Delete measurement"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Purchased Appliances & Installation Cards */}
          {!isHidden("purchases") && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Appliance Purchases &amp; Installation Records (
                  {db.appliancePurchases.length})
                </h3>
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={startNewPurchase}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Purchase
                    </button>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() => void toggleHideSection("purchases")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
                      >
                        <EyeOff className="h-3 w-3" />
                        Hide Section
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* New / Edit Purchase Inline Editor */}
              {isAdmin && editingPurchaseId && purchaseDraft && (
                <div className="rounded-2xl border-2 border-indigo-300 bg-indigo-50/30 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-indigo-900">
                      {editingPurchaseId === "__new__"
                        ? "Add New Appliance Purchase"
                        : `Edit ${purchaseDraft.brand} ${purchaseDraft.model}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPurchaseId(null);
                        setPurchaseDraft(null);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="font-semibold text-slate-600">
                        Brand
                      </label>
                      <input
                        value={purchaseDraft.brand}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            brand: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Model
                      </label>
                      <input
                        value={purchaseDraft.model}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            model: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Qty
                      </label>
                      <input
                        type="number"
                        value={purchaseDraft.quantity}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            quantity: Number(e.target.value) || 1,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Dimensions
                      </label>
                      <input
                        value={purchaseDraft.dimensions}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            dimensions: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="font-semibold text-slate-600">
                        Specs / Title
                      </label>
                      <input
                        value={purchaseDraft.specs}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            specs: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="font-semibold text-slate-600">
                        Vendor
                      </label>
                      <input
                        value={purchaseDraft.vendor}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            vendor: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Invoice No
                      </label>
                      <input
                        value={purchaseDraft.invoiceNo}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            invoiceNo: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Purchase Date
                      </label>
                      <input
                        value={purchaseDraft.purchaseDate}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            purchaseDate: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Delivery Date
                      </label>
                      <input
                        value={purchaseDraft.deliveryDate}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            deliveryDate: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Unit Price (₹)
                      </label>
                      <input
                        type="number"
                        value={purchaseDraft.unitPrice}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            unitPrice: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Grand Total (₹)
                      </label>
                      <input
                        type="number"
                        value={purchaseDraft.grandTotal}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            grandTotal: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Install Total (₹)
                      </label>
                      <input
                        type="number"
                        value={purchaseDraft.installationTotal}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            installationTotal: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Install Date
                      </label>
                      <input
                        value={purchaseDraft.installationDate}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            installationDate: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">
                        Installers
                      </label>
                      <input
                        value={purchaseDraft.installers}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            installers: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-4">
                      <label className="font-semibold text-slate-600">
                        Payment Notes
                      </label>
                      <textarea
                        rows={2}
                        value={purchaseDraft.paymentNotes}
                        onChange={(e) =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            paymentNotes: e.target.value,
                          })
                        }
                        className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                  </div>

                  {/* Installation breakdown editor */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">
                        Installation Breakdown Rows
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPurchaseDraft({
                            ...purchaseDraft,
                            installationBreakdown: [
                              ...purchaseDraft.installationBreakdown,
                              { item: "", amount: 0 },
                            ],
                          })
                        }
                        className="text-indigo-700 font-semibold hover:underline cursor-pointer"
                      >
                        + Add Row
                      </button>
                    </div>
                    {purchaseDraft.installationBreakdown.map((row, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          value={row.item}
                          onChange={(e) => {
                            const copy = [
                              ...purchaseDraft.installationBreakdown,
                            ];
                            copy[idx] = { ...row, item: e.target.value };
                            setPurchaseDraft({
                              ...purchaseDraft,
                              installationBreakdown: copy,
                            });
                          }}
                          placeholder="Item"
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1"
                        />
                        <input
                          type="number"
                          value={row.amount}
                          onChange={(e) => {
                            const copy = [
                              ...purchaseDraft.installationBreakdown,
                            ];
                            copy[idx] = {
                              ...row,
                              amount: Number(e.target.value) || 0,
                            };
                            setPurchaseDraft({
                              ...purchaseDraft,
                              installationBreakdown: copy,
                            });
                          }}
                          className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPurchaseDraft({
                              ...purchaseDraft,
                              installationBreakdown:
                                purchaseDraft.installationBreakdown.filter(
                                  (_, i) => i !== idx,
                                ),
                            })
                          }
                          className="text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Invoice Images */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">
                        Bill / Invoice Images ({purchaseDraft.images.length})
                      </span>
                      <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer">
                        {uploadingImg ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingImg}
                          onChange={(e) =>
                            void handleUploadPurchaseImage(
                              e.target.files?.[0] || null,
                            )
                          }
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {purchaseDraft.images.map((u, idx) => (
                        <div
                          key={idx}
                          className="relative h-14 w-14 rounded-lg overflow-hidden border border-slate-300 bg-white"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={u}
                            alt="Bill"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPurchaseDraft({
                                ...purchaseDraft,
                                images: purchaseDraft.images.filter(
                                  (_, i) => i !== idx,
                                ),
                              })
                            }
                            className="absolute top-0.5 right-0.5 bg-white/90 text-rose-600 rounded p-0.5 cursor-pointer"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-indigo-200">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPurchaseId(null);
                        setPurchaseDraft(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSavePurchase()}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save Purchase"}
                    </button>
                  </div>
                </div>
              )}

              {db.appliancePurchases.map((app) => (
                <div
                  key={app.id}
                  className={`rounded-2xl border bg-white p-4 shadow-sm space-y-4 ${
                    editMode
                      ? "border-indigo-300 ring-1 ring-indigo-100"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          {app.brand} • Qty {app.quantity}
                        </span>
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                          {app.model}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          Size: {app.dimensions}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        {app.specs}
                      </h4>
                      <p className="text-xs text-slate-500">{app.vendor}</p>
                    </div>

                    <div className="flex items-start justify-between lg:justify-end gap-3 shrink-0">
                      <div className="text-left lg:text-right">
                        <div className="text-[11px] text-slate-500">
                          Units Total ({app.quantity} × ₹
                          {app.unitPrice.toLocaleString("en-IN")})
                        </div>
                        <div className="text-xl font-bold text-slate-900">
                          ₹{app.grandTotal.toLocaleString("en-IN")}
                        </div>
                        <div className="text-xs font-semibold text-emerald-700">
                          + ₹{app.installationTotal.toLocaleString("en-IN")}{" "}
                          Installation
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPurchaseId(app.id);
                              setPurchaseDraft(structuredClone(app));
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 cursor-pointer"
                            title="Edit purchase"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePurchase(app.id)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-600 cursor-pointer"
                            title="Delete purchase"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <FileText className="h-3.5 w-3.5 text-indigo-600" />
                        Purchase &amp; Payments
                      </div>
                      <div className="space-y-1 text-slate-600">
                        <div>
                          <strong className="text-slate-800">Invoice:</strong>{" "}
                          {app.invoiceNo}
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          <strong className="text-slate-800">Purchased:</strong>{" "}
                          {formatOrdinalDate(app.purchaseDate)} •{" "}
                          <strong className="text-slate-800">Delivered:</strong>{" "}
                          {formatOrdinalDate(app.deliveryDate)}
                        </div>
                        <p className="pt-0.5 leading-relaxed">
                          {app.paymentNotes}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-bold text-emerald-900">
                          <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                          Installation ({formatOrdinalDate(app.installationDate)})
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          By {app.installers}
                        </span>
                      </div>
                      <div className="space-y-1 pt-0.5">
                        {app.installationBreakdown.map((row, idx) => (
                          <div
                            key={`${row.item}-${idx}`}
                            className="flex items-center justify-between text-slate-700"
                          >
                            <span>{row.item}</span>
                            <span className="font-mono font-semibold">
                              ₹{row.amount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between pt-1 mt-1 border-t border-emerald-200 font-bold text-slate-900">
                          <span>Total Paid</span>
                          <span className="font-mono">
                            ₹{app.installationTotal.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <ImageIcon className="h-3.5 w-3.5 text-sky-600" />
                        Attached Bill / Invoice
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {app.images.map((imgUrl) => (
                          <button
                            key={imgUrl}
                            onClick={() => onOpenLightbox(imgUrl)}
                            className="group relative h-28 w-full rounded-xl overflow-hidden border border-slate-300 hover:border-emerald-500 bg-white cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt="Invoice"
                              className="h-full w-full object-cover group-hover:scale-105 transition"
                            />
                            <span className="absolute bottom-1.5 right-1.5 rounded bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                              Zoom
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Universal Admin Upload / Note / PDF / AI Parse Panel */}
          <SectionAdminPanel
            section="appliances"
            sectionLabel="Appliances & Measurements (Bills, Warranties, PDFs & Notes)"
            db={db}
            role={role}
            onDbChange={onDbChange}
            onOpenLightbox={onOpenLightbox}
          />
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  Home,
  Car,
  Bike,
  Wifi,
  IndianRupee,
  ExternalLink,
  Copy,
  Check,
  Users,
  Building2,
  Maximize2,
  Search,
  Dumbbell,
  Image as ImageIcon,
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  X,
  Upload,
  Loader2,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import type {
  FlatProjectInfo,
  GymDetailsInfo,
  HomeDb,
  HouseSummaryInfo,
  NeighbourEntry,
  UserRole,
} from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";
import { patchHomeDb } from "@/lib/home-patch";
import { compressImageFile } from "@/lib/image-compress";
import { formatOrdinalDate } from "@/lib/date-format";

interface HouseSummaryTabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenO104Images: () => void;
}

export function HouseSummaryTab({
  db,
  role,
  editMode = false,
  onDbChange,
  onOpenLightbox,
  onOpenO104Images,
}: HouseSummaryTabProps) {
  const isAdmin = role === "admin";
  const { houseSummary, homeInfo } = db;
  const { gym } = houseSummary;

  const [copiedWifi, setCopiedWifi] = useState(false);
  const [neighbourQuery, setNeighbourQuery] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline section edit toggles
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerDraft, setHeaderDraft] = useState({
    society: homeInfo.society,
    sector: homeInfo.sector,
    city: homeInfo.city,
    pinCode: homeInfo.pinCode,
    billsSiteUrl: houseSummary.billsSiteUrl,
  });

  const [editingArea, setEditingArea] = useState(false);
  const [areaDraft, setAreaDraft] = useState({
    totalArea: houseSummary.totalArea,
    carpetWithBalcony: houseSummary.carpetWithBalcony,
    carpetWithoutBalcony: houseSummary.carpetWithoutBalcony,
    commonArea: houseSummary.commonArea,
    room01Size: houseSummary.room01Size,
    extraDimensions: [...houseSummary.extraDimensions],
  });
  const [newDimInput, setNewDimInput] = useState("");

  const [editingQuickInfo, setEditingQuickInfo] = useState(false);
  const [quickDraft, setQuickDraft] = useState({
    carParking: houseSummary.carParking,
    twoWheelerParking: houseSummary.twoWheelerParking,
    maintenanceMonthly: houseSummary.maintenanceMonthly,
    viharaClubWifi: houseSummary.viharaClubWifi,
  });

  const [editingGym, setEditingGym] = useState(false);
  const [gymDraft, setGymDraft] = useState<GymDetailsInfo>(
    structuredClone(gym),
  );
  const [uploadingGymImg, setUploadingGymImg] = useState(false);

  // Neighbour inline add/edit
  const [addingNeighbour, setAddingNeighbour] = useState(false);
  const [newNb, setNewNb] = useState({ flat: "", name: "", notes: "" });
  const [editingNbId, setEditingNbId] = useState<string | null>(null);
  const [nbDraft, setNbDraft] = useState<NeighbourEntry | null>(null);

  // Flat Projects inline add/edit
  const [addingProject, setAddingProject] = useState(false);
  const [newProj, setNewProj] = useState<FlatProjectInfo>({
    code: "",
    description: "",
  });

  const hidden = db.hiddenSections?.house104 || [];
  const isHidden = (key: string) => hidden.includes(key);

  async function toggleHideSection(key: string) {
    if (!isAdmin) return;
    const next = isHidden(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];
    const updated = await patchHomeDb({
      hiddenSections: { ...(db.hiddenSections || {}), house104: next },
    });
    onDbChange(updated);
  }

  async function saveSummaryPatch(patch: Partial<HouseSummaryInfo>) {
    setSaving(true);
    try {
      const updated = await patchHomeDb({
        houseSummary: { ...houseSummary, ...patch },
      });
      onDbChange(updated);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveHeader() {
    setSaving(true);
    try {
      const updated = await patchHomeDb({
        homeInfo: {
          ...homeInfo,
          society: headerDraft.society,
          sector: headerDraft.sector,
          city: headerDraft.city,
          pinCode: headerDraft.pinCode,
        },
        houseSummary: {
          ...houseSummary,
          billsSiteUrl: headerDraft.billsSiteUrl,
        },
      });
      onDbChange(updated);
      setEditingHeader(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveArea() {
    await saveSummaryPatch({
      totalArea: areaDraft.totalArea,
      carpetWithBalcony: areaDraft.carpetWithBalcony,
      carpetWithoutBalcony: areaDraft.carpetWithoutBalcony,
      commonArea: areaDraft.commonArea,
      room01Size: areaDraft.room01Size,
      extraDimensions: areaDraft.extraDimensions,
    });
    setEditingArea(false);
  }

  async function handleSaveQuickInfo() {
    await saveSummaryPatch(quickDraft);
    setEditingQuickInfo(false);
  }

  async function handleSaveGym() {
    await saveSummaryPatch({ gym: gymDraft });
    setEditingGym(false);
  }

  async function handleUploadGymImage(file: File | null) {
    if (!file) return;
    setUploadingGymImg(true);
    try {
      const ready = await compressImageFile(file);
      const fd = new FormData();
      fd.append("file", ready);
      fd.append("prefix", "gym");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) {
        setGymDraft((prev) => ({ ...prev, images: [...prev.images, data.url!] }));
      }
    } finally {
      setUploadingGymImg(false);
    }
  }

  async function handleAddNeighbour() {
    if (!newNb.flat.trim() || !newNb.name.trim()) return;
    const entry: NeighbourEntry = {
      id: `nb-${Date.now()}`,
      flat: newNb.flat.trim(),
      name: newNb.name.trim(),
      notes: newNb.notes.trim() || undefined,
    };
    await saveSummaryPatch({
      neighbours: [...houseSummary.neighbours, entry],
    });
    setNewNb({ flat: "", name: "", notes: "" });
    setAddingNeighbour(false);
  }

  async function handleSaveNeighbourEdit() {
    if (!nbDraft) return;
    await saveSummaryPatch({
      neighbours: houseSummary.neighbours.map((n) =>
        n.id === nbDraft.id ? nbDraft : n,
      ),
    });
    setEditingNbId(null);
    setNbDraft(null);
  }

  async function handleDeleteNeighbour(id: string) {
    if (!confirm("Delete this neighbour entry?")) return;
    await saveSummaryPatch({
      neighbours: houseSummary.neighbours.filter((n) => n.id !== id),
    });
  }

  async function handleAddProject() {
    if (!newProj.code.trim() || !newProj.description.trim()) return;
    await saveSummaryPatch({
      flatProjects: [
        ...houseSummary.flatProjects,
        { code: newProj.code.trim(), description: newProj.description.trim() },
      ],
    });
    setNewProj({ code: "", description: "" });
    setAddingProject(false);
  }

  async function handleDeleteProject(code: string) {
    if (!confirm(`Delete flat project "${code}"?`)) return;
    await saveSummaryPatch({
      flatProjects: houseSummary.flatProjects.filter((p) => p.code !== code),
    });
  }

  function copyWifi() {
    navigator.clipboard.writeText(houseSummary.viharaClubWifi);
    setCopiedWifi(true);
    setTimeout(() => setCopiedWifi(false), 1800);
  }

  const filteredNeighbours = houseSummary.neighbours.filter((n) => {
    const q = neighbourQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.flat.toLowerCase().includes(q) ||
      n.name.toLowerCase().includes(q) ||
      (n.notes || "").toLowerCase().includes(q)
    );
  });

  const editRing = editMode
    ? "border-indigo-300 ring-1 ring-indigo-100"
    : "border-slate-200";

  return (
    <div className="space-y-3">
      {/* Compact Header Banner */}
      <div
        className={`rounded-xl border bg-white p-3 sm:p-3.5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 ${editRing}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Home className="h-4 w-4 text-amber-600" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                O-104 Summary
              </h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {homeInfo.society} • {homeInfo.sector}, {homeInfo.city} •{" "}
                {homeInfo.pinCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Flat area, parking, Vihara gym pass, Wi-Fi, maintenance &amp;
              neighbours
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setHeaderDraft({
                  society: homeInfo.society,
                  sector: homeInfo.sector,
                  city: homeInfo.city,
                  pinCode: homeInfo.pinCode,
                  billsSiteUrl: houseSummary.billsSiteUrl,
                });
                setEditingHeader((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 px-2 py-1 text-[11px] font-semibold text-slate-600 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
          )}
          <button
            onClick={onOpenO104Images}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition cursor-pointer shadow-xs"
          >
            <ImageIcon className="h-3 w-3" />
            O-104 Photos
            <ArrowRight className="h-3 w-3" />
          </button>
          <a
            href={houseSummary.billsSiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition shrink-0"
          >
            Liberty Online
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Inline Header Editor */}
      {isAdmin && editingHeader && (
        <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-3 space-y-2 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input
              value={headerDraft.society}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, society: e.target.value })
              }
              placeholder="Society"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              value={headerDraft.sector}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, sector: e.target.value })
              }
              placeholder="Sector"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              value={headerDraft.city}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, city: e.target.value })
              }
              placeholder="City"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              value={headerDraft.pinCode}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, pinCode: e.target.value })
              }
              placeholder="PIN"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              value={headerDraft.billsSiteUrl}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, billsSiteUrl: e.target.value })
              }
              placeholder="Bills Portal URL"
              className="col-span-2 sm:col-span-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditingHeader(false)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveHeader()}
              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Restore Hidden Sections Bar (Admin) */}
      {isAdmin && hidden.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900">
          <span>Hidden sections: {hidden.join(", ")}</span>
          <button
            type="button"
            onClick={async () => {
              const updated = await patchHomeDb({
                hiddenSections: { ...(db.hiddenSections || {}), house104: [] },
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

      {/* Compact Flat Area + Parking / Maintenance / Wi-Fi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Flat Area & Layout (Compact) */}
        {!isHidden("area") && (
          <div
            className={`lg:col-span-7 rounded-xl border bg-white p-3 shadow-sm space-y-2 ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Maximize2 className="h-3.5 w-3.5 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Flat Area &amp; Layout
                </h3>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAreaDraft({
                        totalArea: houseSummary.totalArea,
                        carpetWithBalcony: houseSummary.carpetWithBalcony,
                        carpetWithoutBalcony: houseSummary.carpetWithoutBalcony,
                        commonArea: houseSummary.commonArea,
                        room01Size: houseSummary.room01Size,
                        extraDimensions: [...houseSummary.extraDimensions],
                      });
                      setEditingArea((v) => !v);
                    }}
                    className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                    title="Edit flat area"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("area")}
                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hide section"
                    >
                      <EyeOff className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {isAdmin && editingArea ? (
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Total Area
                    </label>
                    <input
                      value={areaDraft.totalArea}
                      onChange={(e) =>
                        setAreaDraft({ ...areaDraft, totalArea: e.target.value })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Carpet (w/ Balcony)
                    </label>
                    <input
                      value={areaDraft.carpetWithBalcony}
                      onChange={(e) =>
                        setAreaDraft({
                          ...areaDraft,
                          carpetWithBalcony: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Carpet (No Balcony)
                    </label>
                    <input
                      value={areaDraft.carpetWithoutBalcony}
                      onChange={(e) =>
                        setAreaDraft({
                          ...areaDraft,
                          carpetWithoutBalcony: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Common Area
                    </label>
                    <input
                      value={areaDraft.commonArea}
                      onChange={(e) =>
                        setAreaDraft({
                          ...areaDraft,
                          commonArea: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Room 01 Size
                    </label>
                    <input
                      value={areaDraft.room01Size}
                      onChange={(e) =>
                        setAreaDraft({
                          ...areaDraft,
                          room01Size: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold text-slate-500">
                    Extra Dimensions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {areaDraft.extraDimensions.map((d, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-mono"
                      >
                        {d}
                        <button
                          type="button"
                          onClick={() =>
                            setAreaDraft({
                              ...areaDraft,
                              extraDimensions: areaDraft.extraDimensions.filter(
                                (_, i) => i !== idx,
                              ),
                            })
                          }
                          className="text-rose-500 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <div className="flex gap-1">
                      <input
                        value={newDimInput}
                        onChange={(e) => setNewDimInput(e.target.value)}
                        placeholder="Add dim..."
                        className="w-32 rounded border border-slate-300 px-2 py-0.5 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newDimInput.trim()) return;
                          setAreaDraft({
                            ...areaDraft,
                            extraDimensions: [
                              ...areaDraft.extraDimensions,
                              newDimInput.trim(),
                            ],
                          });
                          setNewDimInput("");
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 text-white text-[11px] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingArea(false)}
                    className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveArea()}
                    className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-2">
                    <div className="text-[10px] font-semibold text-emerald-800">
                      Total Area
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                      {houseSummary.totalArea}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                    <div className="text-[10px] font-semibold text-slate-500">
                      Carpet (w/ Balc.)
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                      {houseSummary.carpetWithBalcony}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                    <div className="text-[10px] font-semibold text-slate-500">
                      Carpet (No Balc.)
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                      {houseSummary.carpetWithoutBalcony}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                    <div className="text-[10px] font-semibold text-slate-500">
                      Common Area
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">
                      {houseSummary.commonArea}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-500 font-medium">Room 01:</span>
                  <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-semibold text-indigo-800">
                    {houseSummary.room01Size}
                  </span>
                  {houseSummary.extraDimensions.map((dim) => (
                    <span
                      key={dim}
                      className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-slate-700"
                    >
                      {dim}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Compact Parking, Maintenance & Club Wi-Fi */}
        {!isHidden("utilities") && (
          <div
            className={`${isHidden("area") ? "lg:col-span-12" : "lg:col-span-5"} rounded-xl border bg-white p-3 shadow-sm space-y-2 ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Parking, Maintenance &amp; Wi-Fi
              </span>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickDraft({
                        carParking: houseSummary.carParking,
                        twoWheelerParking: houseSummary.twoWheelerParking,
                        maintenanceMonthly: houseSummary.maintenanceMonthly,
                        viharaClubWifi: houseSummary.viharaClubWifi,
                      });
                      setEditingQuickInfo((v) => !v);
                    }}
                    className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                    title="Edit parking & Wi-Fi"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("utilities")}
                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hide section"
                    >
                      <EyeOff className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {isAdmin && editingQuickInfo ? (
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Car Parking
                    </label>
                    <input
                      value={quickDraft.carParking}
                      onChange={(e) =>
                        setQuickDraft({
                          ...quickDraft,
                          carParking: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      2W Parking
                    </label>
                    <input
                      value={quickDraft.twoWheelerParking}
                      onChange={(e) =>
                        setQuickDraft({
                          ...quickDraft,
                          twoWheelerParking: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Maintenance
                    </label>
                    <input
                      value={quickDraft.maintenanceMonthly}
                      onChange={(e) =>
                        setQuickDraft({
                          ...quickDraft,
                          maintenanceMonthly: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">
                      Club Wi-Fi
                    </label>
                    <input
                      value={quickDraft.viharaClubWifi}
                      onChange={(e) =>
                        setQuickDraft({
                          ...quickDraft,
                          viharaClubWifi: e.target.value,
                        })
                      }
                      className="w-full mt-0.5 rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingQuickInfo(false)}
                    className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveQuickInfo()}
                    className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Car className="h-3 w-3 text-sky-600" />
                    Car Parking
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5 font-mono">
                    {houseSummary.carParking}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Bike className="h-3 w-3 text-emerald-600" />
                    2W Parking
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5 font-mono">
                    {houseSummary.twoWheelerParking}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <IndianRupee className="h-3 w-3 text-amber-600" />
                    Maintenance
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {houseSummary.maintenanceMonthly}
                  </div>
                </div>
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 px-2.5 py-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-800">
                      <Wifi className="h-3 w-3 text-indigo-600" />
                      Club Wi-Fi
                    </span>
                    <button
                      onClick={copyWifi}
                      className="p-0.5 rounded hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                      title="Copy Wi-Fi password"
                    >
                      {copiedWifi ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5 font-mono truncate">
                    {houseSummary.viharaClubWifi}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Vihara Fitness Centre (Gym) Card */}
      {!isHidden("gym") && (
        <div
          className={`rounded-xl border bg-white p-3 sm:p-3.5 shadow-sm space-y-2.5 ${editRing}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Dumbbell className="h-3.5 w-3.5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                  {gym.centreName} — Gym Pass &amp; Fees
                </h3>
                <p className="text-[10px] text-slate-500">{gym.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                {gym.passId} • {gym.category}
              </span>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGymDraft(structuredClone(gym));
                      setEditingGym((v) => !v);
                    }}
                    className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                    title="Edit gym details"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("gym")}
                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hide gym card"
                    >
                      <EyeOff className="h-3 w-3" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {isAdmin && editingGym ? (
            <div className="space-y-2.5 text-xs border-t border-slate-100 pt-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  value={gymDraft.centreName}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, centreName: e.target.value })
                  }
                  placeholder="Centre Name"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.passId}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, passId: e.target.value })
                  }
                  placeholder="Pass ID"
                  className="rounded border border-slate-300 px-2 py-1 font-mono"
                />
                <input
                  value={gymDraft.memberName}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, memberName: e.target.value })
                  }
                  placeholder="Member"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.flatNo}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, flatNo: e.target.value })
                  }
                  placeholder="Flat"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.validFrom}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, validFrom: e.target.value })
                  }
                  placeholder="Valid From"
                  className="rounded border border-slate-300 px-2 py-1 font-mono"
                />
                <input
                  value={gymDraft.validTo}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, validTo: e.target.value })
                  }
                  placeholder="Valid To"
                  className="rounded border border-slate-300 px-2 py-1 font-mono"
                />
                <input
                  value={gymDraft.morningTimings || ""}
                  onChange={(e) =>
                    setGymDraft({
                      ...gymDraft,
                      morningTimings: e.target.value,
                    })
                  }
                  placeholder="Morning Timings (6:00 AM – 10:00 AM)"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.eveningTimings || ""}
                  onChange={(e) =>
                    setGymDraft({
                      ...gymDraft,
                      eveningTimings: e.target.value,
                    })
                  }
                  placeholder="Evening Timings (5:00 PM – 9:00 PM)"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.weeklyOff || ""}
                  onChange={(e) =>
                    setGymDraft({
                      ...gymDraft,
                      weeklyOff: e.target.value,
                    })
                  }
                  placeholder="Weekly Off (Friday Off)"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.offerHeading}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, offerHeading: e.target.value })
                  }
                  placeholder="Offer Heading"
                  className="rounded border border-slate-300 px-2 py-1"
                />
                <input
                  value={gymDraft.offerNote}
                  onChange={(e) =>
                    setGymDraft({ ...gymDraft, offerNote: e.target.value })
                  }
                  placeholder="Offer Note"
                  className="rounded border border-slate-300 px-2 py-1"
                />
              </div>

              {/* Fee rows editor */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600">
                    Fee Structure Rows
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGymDraft({
                        ...gymDraft,
                        fees: [
                          ...gymDraft.fees,
                          {
                            memberType: "",
                            monthly: "",
                            quarterly: "",
                            halfYearly: "",
                            yearly: "",
                          },
                        ],
                      })
                    }
                    className="text-indigo-700 font-semibold hover:underline cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>
                {gymDraft.fees.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-11 gap-1 items-center">
                    <input
                      value={row.memberType}
                      onChange={(e) => {
                        const fees = [...gymDraft.fees];
                        fees[idx] = { ...row, memberType: e.target.value };
                        setGymDraft({ ...gymDraft, fees });
                      }}
                      placeholder="Type"
                      className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                    />
                    <input
                      value={row.monthly}
                      onChange={(e) => {
                        const fees = [...gymDraft.fees];
                        fees[idx] = { ...row, monthly: e.target.value };
                        setGymDraft({ ...gymDraft, fees });
                      }}
                      placeholder="Monthly"
                      className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                    />
                    <input
                      value={row.quarterly}
                      onChange={(e) => {
                        const fees = [...gymDraft.fees];
                        fees[idx] = { ...row, quarterly: e.target.value };
                        setGymDraft({ ...gymDraft, fees });
                      }}
                      placeholder="Quarterly"
                      className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                    />
                    <input
                      value={row.halfYearly}
                      onChange={(e) => {
                        const fees = [...gymDraft.fees];
                        fees[idx] = { ...row, halfYearly: e.target.value };
                        setGymDraft({ ...gymDraft, fees });
                      }}
                      placeholder="Half-Yearly"
                      className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                    />
                    <input
                      value={row.yearly}
                      onChange={(e) => {
                        const fees = [...gymDraft.fees];
                        fees[idx] = { ...row, yearly: e.target.value };
                        setGymDraft({ ...gymDraft, fees });
                      }}
                      placeholder="Yearly"
                      className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setGymDraft({
                          ...gymDraft,
                          fees: gymDraft.fees.filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 flex justify-center text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Gym images editor */}
              <div className="flex flex-wrap items-center gap-2">
                {gymDraft.images.map((u, idx) => (
                  <div
                    key={idx}
                    className="relative h-11 w-16 rounded border border-slate-300 overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setGymDraft({
                          ...gymDraft,
                          images: gymDraft.images.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute top-0.5 right-0.5 bg-white/90 text-rose-600 rounded p-0.5 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
                <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer">
                  {uploadingGymImg ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  Add Photo
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingGymImg}
                    onChange={(e) =>
                      void handleUploadGymImage(e.target.files?.[0] || null)
                    }
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingGym(false)}
                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveGym()}
                  className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Save Gym
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-500">Member: </span>
                  <strong className="text-slate-900">
                    {gym.memberName} ({gym.age})
                  </strong>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <span className="text-slate-500">Flat: </span>
                  <strong className="text-slate-900">{gym.flatNo}</strong>
                </div>
                <div className="rounded-lg bg-emerald-50/60 border border-emerald-200 px-2.5 py-1.5">
                  <span className="text-emerald-800">From: </span>
                  <strong className="text-slate-900">
                    {formatOrdinalDate(gym.validFrom)}
                  </strong>
                </div>
                <div className="rounded-lg bg-amber-50/60 border border-amber-200 px-2.5 py-1.5">
                  <span className="text-amber-800">To: </span>
                  <strong className="text-slate-900">
                    {formatOrdinalDate(gym.validTo)}
                  </strong>
                </div>
                <div className="rounded-lg bg-sky-50/60 border border-sky-200 px-2.5 py-1.5">
                  <span className="text-sky-800">Morning: </span>
                  <strong className="text-slate-900">
                    {gym.morningTimings || "6:00 AM – 10:00 AM"}
                  </strong>
                </div>
                <div className="rounded-lg bg-indigo-50/60 border border-indigo-200 px-2.5 py-1.5">
                  <span className="text-indigo-800">Evening: </span>
                  <strong className="text-slate-900">
                    {gym.eveningTimings || "5:00 PM – 9:00 PM"}
                  </strong>
                </div>
                <div className="rounded-lg bg-rose-50/70 border border-rose-200 px-2.5 py-1.5">
                  <span className="text-rose-700">Closed: </span>
                  <strong className="text-rose-900">
                    {gym.weeklyOff || "Friday (Off)"}
                  </strong>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-1.5 font-bold">Member</th>
                      <th className="px-2.5 py-1.5 font-bold">Monthly</th>
                      <th className="px-2.5 py-1.5 font-bold">Quarterly</th>
                      <th className="px-2.5 py-1.5 font-bold">Half-Yearly</th>
                      <th className="px-2.5 py-1.5 font-bold">Yearly</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {gym.fees.map((row, idx) => (
                      <tr
                        key={`${row.memberType}-${idx}`}
                        className="hover:bg-slate-50/60"
                      >
                        <td className="px-2.5 py-1.5 font-bold">
                          {row.memberType}
                        </td>
                        <td className="px-2.5 py-1.5">{row.monthly}</td>
                        <td className="px-2.5 py-1.5">{row.quarterly}</td>
                        <td className="px-2.5 py-1.5">{row.halfYearly}</td>
                        <td className="px-2.5 py-1.5">{row.yearly}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-[10px] text-slate-500">
                  <strong>{formatOrdinalDate(gym.offerHeading)}:</strong>{" "}
                  {gym.offerNote}
                </p>
                <div className="flex gap-1.5 shrink-0">
                  {gym.images.map((imgUrl, idx) => (
                    <button
                      key={imgUrl}
                      onClick={() => onOpenLightbox(imgUrl)}
                      className="group relative h-11 w-16 rounded-md overflow-hidden border border-slate-300 hover:border-rose-400 bg-white cursor-pointer"
                      title="View gym photo"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`Gym photo ${idx + 1}`}
                        className="h-full w-full object-cover group-hover:scale-105 transition"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Compact Known Neighbours & Society Flat Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {!isHidden("neighbours") && (
          <div
            className={`${isHidden("projects") ? "lg:col-span-3" : "lg:col-span-2"} rounded-xl border bg-white p-3 sm:p-3.5 shadow-sm space-y-2.5 ${editRing}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-600" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  Known Neighbours ({houseSummary.neighbours.length})
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <Search className="h-3 w-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={neighbourQuery}
                    onChange={(e) => setNeighbourQuery(e.target.value)}
                    placeholder="Filter..."
                    className="w-32 sm:w-40 rounded-lg border border-slate-300 bg-slate-50 pl-7 pr-2 py-1 text-[11px] text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAddingNeighbour((v) => !v)}
                      className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() => void toggleHideSection("neighbours")}
                        className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Hide section"
                      >
                        <EyeOff className="h-3 w-3" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {isAdmin && addingNeighbour && (
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/50 p-2">
                <input
                  value={newNb.flat}
                  onChange={(e) => setNewNb({ ...newNb, flat: e.target.value })}
                  placeholder="Flat (O-304)"
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
                <input
                  value={newNb.name}
                  onChange={(e) => setNewNb({ ...newNb, name: e.target.value })}
                  placeholder="Name"
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
                <div className="flex gap-1">
                  <input
                    value={newNb.notes}
                    onChange={(e) =>
                      setNewNb({ ...newNb, notes: e.target.value })
                    }
                    placeholder="Note"
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleAddNeighbour()}
                    className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
              {filteredNeighbours.map((nb) =>
                isAdmin && editingNbId === nb.id && nbDraft ? (
                  <div
                    key={nb.id}
                    className="rounded-lg border border-indigo-300 bg-indigo-50/40 p-2 space-y-1 text-xs"
                  >
                    <input
                      value={nbDraft.flat}
                      onChange={(e) =>
                        setNbDraft({ ...nbDraft, flat: e.target.value })
                      }
                      className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-mono"
                    />
                    <input
                      value={nbDraft.name}
                      onChange={(e) =>
                        setNbDraft({ ...nbDraft, name: e.target.value })
                      }
                      className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                    />
                    <input
                      value={nbDraft.notes || ""}
                      onChange={(e) =>
                        setNbDraft({
                          ...nbDraft,
                          notes: e.target.value || undefined,
                        })
                      }
                      placeholder="Note"
                      className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                    />
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNbId(null);
                          setNbDraft(null);
                        }}
                        className="p-0.5 rounded bg-white border border-slate-300 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveNeighbourEdit()}
                        className="p-0.5 rounded bg-emerald-600 text-white cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={nb.id}
                    className="group rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {nb.name}
                      </div>
                      {nb.notes && (
                        <div className="text-[10px] text-slate-500 truncate">
                          {nb.notes}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-emerald-800">
                        {nb.flat}
                      </span>
                      {isAdmin && (
                        <div
                          className={`flex items-center ${editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNbId(nb.id);
                              setNbDraft({ ...nb });
                            }}
                            className="p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteNeighbour(nb.id)}
                            className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        )}

        {/* Compact Society Flat Projects */}
        {!isHidden("projects") && (
          <div
            className={`${isHidden("neighbours") ? "lg:col-span-3" : ""} rounded-xl border bg-white p-3 sm:p-3.5 shadow-sm space-y-2 h-fit ${editRing}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  Society Flat Projects
                </h3>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAddingProject((v) => !v)}
                    className="p-1 rounded hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 cursor-pointer"
                    title="Add flat project"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => void toggleHideSection("projects")}
                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hide section"
                    >
                      <EyeOff className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {isAdmin && addingProject && (
              <div className="flex gap-1.5">
                <input
                  value={newProj.code}
                  onChange={(e) =>
                    setNewProj({ ...newProj, code: e.target.value })
                  }
                  placeholder="Code"
                  className="w-20 rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                />
                <input
                  value={newProj.description}
                  onChange={(e) =>
                    setNewProj({ ...newProj, description: e.target.value })
                  }
                  placeholder="Description"
                  className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void handleAddProject()}
                  className="px-2 py-1 rounded bg-emerald-600 text-white text-xs cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              {houseSummary.flatProjects.map((proj) => (
                <div
                  key={proj.code}
                  className="group rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 flex items-center justify-between gap-2"
                >
                  <span className="font-mono text-xs font-bold text-indigo-700">
                    {proj.code}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-700">
                      {proj.description}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteProject(proj.code)}
                        className={`text-slate-400 hover:text-rose-600 cursor-pointer ${editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Towers {homeInfo.towersRange} • {homeInfo.sector}, {homeInfo.city}{" "}
              ({homeInfo.pinCode})
            </p>
          </div>
        )}
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel for O-104 */}
      <SectionAdminPanel
        section="house104"
        sectionLabel="O-104 (Construction, Society & General Notes)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />
    </div>
  );
}

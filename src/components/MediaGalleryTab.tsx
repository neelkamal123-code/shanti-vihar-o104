"use client";

import { useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Calendar,
  Flame,
  Zap,
  Ruler,
  Upload,
  Trash2,
  Loader2,
  Home,
  Building,
  FileText,
  ExternalLink,
} from "lucide-react";
import type { HomeDb, MediaCategory, O104RoomTag, UserRole } from "@/lib/types";

interface MediaGalleryTabProps {
  db: HomeDb;
  role: UserRole;
  initialCategory?: MediaCategory | "all";
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
}

const CATEGORY_TABS: {
  id: MediaCategory | "all";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "o104", label: "O-104 Images", icon: Building },
  { id: "o102", label: "O-102 Media", icon: Home },
  { id: "gas", label: "Gas (HCG PNG)", icon: Flame },
  { id: "electricity", label: "Electricity Meter", icon: Zap },
  { id: "appliances", label: "Appliances & Sizes", icon: Ruler },
  { id: "all", label: "All Media", icon: ImageIcon },
];

const ROOM_FILTERS: { id: O104RoomTag | "all_rooms"; label: string }[] = [
  { id: "all_rooms", label: "All Rooms" },
  { id: "room1", label: "Room 1" },
  { id: "room2", label: "Room 2" },
  { id: "drawing_room", label: "Drawing Room" },
  { id: "balconies", label: "Balconies" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "gym_society", label: "Gym / Society" },
];

export function MediaGalleryTab({
  db,
  role,
  initialCategory = "o104",
  onDbChange,
  onOpenLightbox,
}: MediaGalleryTabProps) {
  const isAdmin = role === "admin";
  const [activeCat, setActiveCat] = useState<MediaCategory | "all">(
    initialCategory,
  );
  const [activeRoom, setActiveRoom] = useState<O104RoomTag | "all_rooms">(
    "all_rooms",
  );
  const [showUpload, setShowUpload] = useState(false);
  const [uploadCat, setUploadCat] = useState<MediaCategory>("o104");
  const [uploadRoom, setUploadRoom] = useState<O104RoomTag>("room1");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (initialCategory) setActiveCat(initialCategory);
  }, [initialCategory]);

  const gasEventImages = db.gasEvents.flatMap((ev) =>
    (ev.images || []).map((url, idx) => ({
      id: `ev-${ev.id}-${idx}`,
      standaloneId: null as string | null,
      category: "gas" as MediaCategory,
      roomTag: undefined as O104RoomTag | undefined,
      url,
      mimeType: url.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : "image/jpeg",
      title: ev.title,
      date: ev.date,
      subtitle: ev.source,
    })),
  );

  const standaloneImages = (db.mediaItems || []).map((m) => ({
    id: m.id,
    standaloneId: m.id,
    category: m.category,
    roomTag: m.roomTag,
    url: m.url,
    mimeType:
      m.mimeType ||
      (m.url.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
    title: m.title,
    date: m.date,
    subtitle: m.notes || m.category,
  }));

  const allItems = [...standaloneImages, ...gasEventImages];
  const categoryFiltered =
    activeCat === "all"
      ? allItems
      : allItems.filter((i) => i.category === activeCat);

  const visibleItems =
    activeCat === "o104" && activeRoom !== "all_rooms"
      ? categoryFiltered.filter((i) => i.roomTag === activeRoom)
      : categoryFiltered;

  const counts = {
    o104: allItems.filter((i) => i.category === "o104").length,
    o102: allItems.filter((i) => i.category === "o102").length,
    gas: allItems.filter((i) => i.category === "gas").length,
    electricity: allItems.filter((i) => i.category === "electricity").length,
    appliances: allItems.filter((i) => i.category === "appliances").length,
    all: allItems.length,
  };

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", uploadCat);
      if (uploadCat === "o104") fd.append("roomTag", uploadRoom);
      fd.append("title", title.trim() || file.name);
      fd.append("notes", notes.trim());
      const res = await fetch("/api/media", { method: "POST", body: fd });
      const data = (await res.json()) as { db?: HomeDb };
      if (res.ok && data.db) {
        onDbChange(data.db);
        setTitle("");
        setNotes("");
        setFile(null);
        setShowUpload(false);
        setActiveCat(uploadCat);
        if (uploadCat === "o104") setActiveRoom(uploadRoom);
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteStandalone(id: string) {
    if (!confirm("Delete this uploaded file?")) return;
    const res = await fetch(`/api/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { db?: HomeDb };
    if (res.ok && data.db) {
      onDbChange(data.db);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center">
            <ImageIcon className="h-5 w-5 text-sky-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Media, Room Photos &amp; PDFs Archive
            </h2>
            <p className="text-xs text-slate-500">
              O-104 Rooms, O-102, Gas (HCG), Electricity Meter, and Appliances
              &amp; Sizes
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setUploadCat(activeCat === "all" ? "o104" : activeCat);
              setShowUpload(!showUpload);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Photo / PDF
          </button>
        )}
      </div>

      {/* Category Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeCat === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveCat(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                active
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* O-104 Room Sub-Filters */}
      {activeCat === "o104" && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 px-2">
            O-104 Rooms:
          </span>
          {ROOM_FILTERS.map((rf) => {
            const active = activeRoom === rf.id;
            const roomCount =
              rf.id === "all_rooms"
                ? categoryFiltered.length
                : categoryFiltered.filter((i) => i.roomTag === rf.id).length;
            return (
              <button
                key={rf.id}
                onClick={() => setActiveRoom(rf.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {rf.label} ({roomCount})
              </button>
            );
          })}
        </div>
      )}

      {/* Admin Upload Form */}
      {showUpload && isAdmin && (
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Section
            </label>
            <select
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value as MediaCategory)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="o104">O-104 Images</option>
              <option value="o102">O-102 Media</option>
              <option value="gas">Gas (HCG PNG)</option>
              <option value="electricity">Electricity Meter</option>
              <option value="appliances">Appliances &amp; Sizes</option>
            </select>
          </div>

          {uploadCat === "o104" ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                O-104 Room / Area
              </label>
              <select
                value={uploadRoom}
                onChange={(e) => setUploadRoom(e.target.value as O104RoomTag)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="room1">Room 1</option>
                <option value="room2">Room 2</option>
                <option value="drawing_room">Drawing Room</option>
                <option value="balconies">Balconies</option>
                <option value="kitchen">Kitchen</option>
                <option value="bathrooms">Bathrooms</option>
                <option value="gym_society">Gym / Society</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title / Caption *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Kitchen Cabinets Progress / Room 1 Wardrobe"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Image or PDF File *
            </label>
            <input
              required
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 file:text-slate-800"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Save File"
              )}
            </button>
          </div>
        </form>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No files in this folder yet.{" "}
          {isAdmin && "Click 'Upload Photo / PDF' above to add one."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => {
            const isPdf = item.mimeType === "application/pdf";
            return (
              <div
                key={item.id}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-emerald-400 shadow-sm transition"
              >
                {isPdf ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-[4/3] bg-rose-50 flex flex-col items-center justify-center gap-2 text-rose-700 hover:bg-rose-100/70 transition"
                  >
                    <FileText className="h-10 w-10" />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      Open PDF Document
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ) : (
                  <div
                    onClick={() => onOpenLightbox(item.url)}
                    className="aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                )}
                <div className="p-3.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                      <Calendar className="h-3 w-3" />
                      <span>{item.date}</span>
                      {item.roomTag && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-indigo-700">
                            {ROOM_FILTERS.find((r) => r.id === item.roomTag)
                              ?.label || item.roomTag}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">
                      {item.title}
                    </p>
                  </div>
                  {isAdmin && item.standaloneId && (
                    <button
                      onClick={() => handleDeleteStandalone(item.standaloneId!)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

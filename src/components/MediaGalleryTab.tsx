"use client";

import { useEffect, useRef, useState } from "react";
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
  X,
  FolderUp,
  Car,
  Search,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckSquare,
  Square,
  Share2,
  FolderInput,
} from "lucide-react";
import type { HomeDb, MediaCategory, O104RoomTag, UserRole } from "@/lib/types";
import { compressImageFile } from "@/lib/image-compress";
import { formatOrdinalDate } from "@/lib/date-format";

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
  { id: "o104", label: "O-104 Media", icon: Building },
  { id: "o102", label: "O-102 Media", icon: Home },
  { id: "wagonr", label: "WagonR", icon: Car },
  { id: "gas", label: "Gas (HCG PNG)", icon: Flame },
  { id: "electricity", label: "Electricity Meter", icon: Zap },
  { id: "appliances", label: "Appliances & Sizes", icon: Ruler },
  { id: "all", label: "All Media", icon: ImageIcon },
];

const O104_ROOM_FILTERS: { id: O104RoomTag | "all_rooms"; label: string }[] = [
  { id: "all_rooms", label: "All" },
  { id: "room1", label: "Room 1" },
  { id: "room2", label: "Room 2" },
  { id: "drawing_room", label: "Drawing Room" },
  { id: "balconies", label: "Balconies" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "gym_society", label: "Gym / Society" },
  { id: "misc", label: "Misc" },
];

const O102_ROOM_FILTERS: { id: O104RoomTag | "all_rooms"; label: string }[] = [
  { id: "all_rooms", label: "All" },
  { id: "room1", label: "Room 1" },
  { id: "room2", label: "Room 2" },
  { id: "drawing_room", label: "Drawing Room" },
  { id: "balconies", label: "Balconies" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "misc", label: "Misc" },
];

const UPLOAD_ROOMS_O104: { id: O104RoomTag; label: string }[] = [
  { id: "room1", label: "Room 1" },
  { id: "room2", label: "Room 2" },
  { id: "drawing_room", label: "Drawing Room" },
  { id: "balconies", label: "Balconies" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "gym_society", label: "Gym / Society" },
  { id: "misc", label: "Misc" },
];

const UPLOAD_ROOMS_O102: { id: O104RoomTag; label: string }[] = [
  { id: "room1", label: "Room 1" },
  { id: "room2", label: "Room 2" },
  { id: "drawing_room", label: "Drawing Room" },
  { id: "balconies", label: "Balconies" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "misc", label: "Misc" },
];

const WAGONR_SUB_FILTERS: { id: O104RoomTag | "all_rooms"; label: string }[] = [
  { id: "all_rooms", label: "All" },
  { id: "bills", label: "Bills" },
  { id: "car_images", label: "Car Images" },
];

const UPLOAD_ROOMS_WAGONR: { id: O104RoomTag; label: string }[] = [
  { id: "bills", label: "Bills" },
  { id: "car_images", label: "Car Images" },
];

const ALL_SUB_LABELS: { id: O104RoomTag; label: string }[] = [
  ...UPLOAD_ROOMS_O104,
  ...UPLOAD_ROOMS_WAGONR,
];

export function MediaGalleryTab({
  db,
  role,
  initialCategory = "o104",
  onDbChange,
  onOpenLightbox,
}: MediaGalleryTabProps) {
  const isAdmin = role === "admin";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeCat, setActiveCat] = useState<MediaCategory | "all">(
    initialCategory,
  );
  const [activeRoom, setActiveRoom] = useState<O104RoomTag | "all_rooms">(
    "all_rooms",
  );
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [moveCat, setMoveCat] = useState<MediaCategory>("o104");
  const [moveRoom, setMoveRoom] = useState<O104RoomTag>("room1");
  const [bulkMoving, setBulkMoving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(24);

  // Destination prompt when dropping/selecting files while on "All Media" or "O-104 Media -> All"
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [destCat, setDestCat] = useState<MediaCategory>("o104");
  const [destRoom, setDestRoom] = useState<O104RoomTag>("room1");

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

  const hasSubFilters =
    activeCat === "o104" || activeCat === "o102" || activeCat === "wagonr";
  const currentRoomFilters =
    activeCat === "wagonr"
      ? WAGONR_SUB_FILTERS
      : activeCat === "o102"
        ? O102_ROOM_FILTERS
        : O104_ROOM_FILTERS;

  const roomFiltered =
    hasSubFilters && activeRoom !== "all_rooms"
      ? categoryFiltered.filter((i) => i.roomTag === activeRoom)
      : categoryFiltered;

  const q = searchQuery.trim().toLowerCase();
  const visibleItems = roomFiltered
    .filter((i) => {
      if (!q) return true;
      const roomLabel =
        ALL_SUB_LABELS.find((r) => r.id === i.roomTag)?.label || "";
      return (
        i.title.toLowerCase().includes(q) ||
        i.date.toLowerCase().includes(q) ||
        formatOrdinalDate(i.date).toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        roomLabel.toLowerCase().includes(q)
      );
    })
    .sort((a, b) =>
      sortOrder === "desc"
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date),
    );

  const paginatedItems = visibleItems.slice(0, visibleLimit);
  const hasMoreItems = visibleItems.length > visibleLimit;

  const allVisibleIds = visibleItems.map((i) => i.id);
  const allVisibleSelected =
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => selectedIds.includes(id));

  const selectedItems = visibleItems.filter((i) => selectedIds.includes(i.id));
  const selectedDeletableStandaloneIds = selectedItems
    .map((i) => i.standaloneId)
    .filter((id): id is string => Boolean(id));

  function toggleSelectId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleSelectAllToggle() {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allVisibleIds);
    }
  }

  async function shareMediaList(
    itemsToShare: { url: string; title: string; mimeType: string }[],
  ) {
    if (itemsToShare.length === 0 || !isAdmin) return;
    setSharing(true);
    setShareFeedback("");
    try {
      const origin = window.location.origin;
      const fullUrls = itemsToShare.map((it) =>
        it.url.startsWith("http") ? it.url : `${origin}${it.url}`,
      );

      if (navigator.share) {
        try {
          const files: File[] = [];
          for (let i = 0; i < itemsToShare.length; i++) {
            const res = await fetch(fullUrls[i], { cache: "force-cache" });
            const blob = await res.blob();
            const rawName =
              itemsToShare[i].url.split("/").pop()?.split("?")[0] ||
              `file-${i + 1}.jpg`;
            files.push(
              new File([blob], rawName, {
                type: blob.type || itemsToShare[i].mimeType || "image/jpeg",
              }),
            );
          }
          if (navigator.canShare && navigator.canShare({ files })) {
            await navigator.share({
              title:
                itemsToShare.length === 1
                  ? itemsToShare[0].title
                  : `Shanti Vihar O-104 (${itemsToShare.length} files)`,
              files,
            });
            return;
          }
        } catch {
          // Fall through to URL/text share
        }

        await navigator.share({
          title:
            itemsToShare.length === 1
              ? itemsToShare[0].title
              : `Shanti Vihar O-104 (${itemsToShare.length} files)`,
          text: fullUrls.join("\n"),
          url: itemsToShare.length === 1 ? fullUrls[0] : undefined,
        });
      } else {
        await navigator.clipboard.writeText(fullUrls.join("\n"));
        setShareFeedback(
          itemsToShare.length === 1
            ? "Image link copied!"
            : `${itemsToShare.length} links copied!`,
        );
        setTimeout(() => setShareFeedback(""), 2200);
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setSharing(false);
    }
  }

  async function handleBulkMove() {
    if (selectedDeletableStandaloneIds.length === 0) return;
    setBulkMoving(true);
    try {
      const hasSub =
        moveCat === "o104" || moveCat === "o102" || moveCat === "wagonr";
      const res = await fetch("/api/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedDeletableStandaloneIds,
          category: moveCat,
          roomTag: hasSub ? moveRoom : null,
        }),
      });
      const data = (await res.json()) as { db?: HomeDb };
      if (res.ok && data.db) {
        onDbChange(data.db);
        setSelectedIds([]);
        setSelectMode(false);
        setShowMoveModal(false);
        setActiveCat(moveCat);
        setActiveRoom(hasSub ? moveRoom : "all_rooms");
      }
    } finally {
      setBulkMoving(false);
    }
  }

  async function handleBulkDelete() {
    if (selectedDeletableStandaloneIds.length === 0) return;
    if (
      !confirm(
        `Delete ${selectedDeletableStandaloneIds.length} selected file${selectedDeletableStandaloneIds.length > 1 ? "s" : ""}?`,
      )
    )
      return;
    setBulkDeleting(true);
    try {
      const res = await fetch(
        `/api/media?ids=${encodeURIComponent(selectedDeletableStandaloneIds.join(","))}`,
        { method: "DELETE" },
      );
      const data = (await res.json()) as { db?: HomeDb };
      if (res.ok && data.db) {
        onDbChange(data.db);
        setSelectedIds([]);
        setSelectMode(false);
      }
    } finally {
      setBulkDeleting(false);
    }
  }

  const counts = {
    o104: allItems.filter((i) => i.category === "o104").length,
    o102: allItems.filter((i) => i.category === "o102").length,
    wagonr: allItems.filter((i) => i.category === "wagonr").length,
    gas: allItems.filter((i) => i.category === "gas").length,
    electricity: allItems.filter((i) => i.category === "electricity").length,
    appliances: allItems.filter((i) => i.category === "appliances").length,
    all: allItems.length,
  };

  const needsDestinationPrompt =
    activeCat === "all" || (hasSubFilters && activeRoom === "all_rooms");

  function getActiveTargetLabel(): string {
    if (activeCat === "all") return "Choose folder on drop";
    if (hasSubFilters) {
      const catLabel =
        activeCat === "o104"
          ? "O-104 Media"
          : activeCat === "o102"
            ? "O-102 Media"
            : "WagonR";
      if (activeRoom === "all_rooms") return `Choose ${catLabel} folder on drop`;
      const rLabel =
        ALL_SUB_LABELS.find((r) => r.id === activeRoom)?.label || activeRoom;
      return `${catLabel} → ${rLabel}`;
    }
    return CATEGORY_TABS.find((c) => c.id === activeCat)?.label || activeCat;
  }

  async function uploadFilesToTarget(
    files: File[],
    targetCat: MediaCategory,
    targetRoom?: O104RoomTag,
  ) {
    if (files.length === 0) return;
    setUploading(true);
    let latestDb: HomeDb | null = null;
    let uploadedCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        setUploadStatus(
          `Compressing & uploading ${i + 1} of ${files.length}...`,
        );
        const readyFile = await compressImageFile(files[i]);
        const fd = new FormData();
        fd.append("files", readyFile);
        fd.append("category", targetCat);
        if (
          (targetCat === "o104" || targetCat === "o102" || targetCat === "wagonr") &&
          targetRoom
        ) {
          fd.append("roomTag", targetRoom);
        }
        const res = await fetch("/api/media", { method: "POST", body: fd });
        const data = (await res.json()) as { db?: HomeDb; error?: string };
        if (res.ok && data.db) {
          latestDb = data.db;
          uploadedCount++;
          onDbChange(data.db);
        } else {
          setUploadStatus(
            data.error || `Failed on file ${i + 1} (${files[i].name}).`,
          );
        }
      }

      if (latestDb) {
        setActiveCat(targetCat);
        if (
          (targetCat === "o104" || targetCat === "o102" || targetCat === "wagonr") &&
          targetRoom
        ) {
          setActiveRoom(targetRoom);
        }
        setUploadStatus(
          `Uploaded ${uploadedCount} of ${files.length} file${files.length > 1 ? "s" : ""} successfully!`,
        );
        setTimeout(() => setUploadStatus(""), 2800);
      }
    } catch {
      setUploadStatus("Network error while uploading.");
    } finally {
      setUploading(false);
      setPendingFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleIncomingFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !isAdmin) return;
    const files = Array.from(fileList).filter((f) => f.size > 0);
    if (files.length === 0) return;

    if (needsDestinationPrompt) {
      const nextCat = activeCat === "all" ? "o104" : activeCat;
      setDestCat(nextCat);
      setDestRoom(nextCat === "wagonr" ? "bills" : "room1");
      setPendingFiles(files);
    } else {
      const targetCat = activeCat as MediaCategory;
      const targetRoom =
        targetCat === "o104" || targetCat === "o102" || targetCat === "wagonr"
          ? (activeRoom as O104RoomTag)
          : undefined;
      void uploadFilesToTarget(files, targetCat, targetRoom);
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
              Media, Flat Photos &amp; PDFs Archive
            </h2>
            <p className="text-xs text-slate-500">
              O-104 Media, O-102 Media, Gas (HCG), Electricity Meter, and
              Appliances &amp; Sizes
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Select Multiple Photos / PDFs
          </button>
        )}
      </div>

      {/* Category Sub-Tabs + Search, Sort & Bulk Select Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeCat === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveCat(tab.id);
                  setActiveRoom("all_rooms");
                  setSelectedIds([]);
                  setVisibleLimit(24);
                }}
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

        {/* Search + Icon-only Sort + Admin Multi-Select Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search images, PDFs, rooms, dates..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            onClick={() => setSortOrder((s) => (s === "desc" ? "asc" : "desc"))}
            className="p-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shrink-0"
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

          {isAdmin && allVisibleIds.length > 0 && (
            <>
              <button
                onClick={() => {
                  setSelectMode((m) => !m);
                  setSelectedIds([]);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  selectMode
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                {selectMode ? "Done" : "Select"}
              </button>

              {selectMode && (
                <>
                  <button
                    onClick={handleSelectAllToggle}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-800 cursor-pointer"
                  >
                    {allVisibleSelected ? "Deselect All" : "Select All"} (
                    {allVisibleIds.length})
                  </button>

                  {selectedItems.length > 0 && (
                    <button
                      onClick={() => void shareMediaList(selectedItems)}
                      disabled={sharing}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {sharing
                        ? "Sharing..."
                        : `Share (${selectedItems.length})`}
                    </button>
                  )}

                  {selectedDeletableStandaloneIds.length > 0 && (
                    <>
                      <button
                        onClick={() => {
                          const defaultCat =
                            activeCat === "all" ? "o104" : activeCat;
                          setMoveCat(defaultCat);
                          setMoveRoom(
                            defaultCat === "wagonr" ? "bills" : "room1",
                          );
                          setShowMoveModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white cursor-pointer"
                      >
                        <FolderInput className="h-3.5 w-3.5" />
                        Move ({selectedDeletableStandaloneIds.length})
                      </button>

                      <button
                        onClick={handleBulkDelete}
                        disabled={bulkDeleting}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {bulkDeleting
                          ? "Deleting..."
                          : `Delete (${selectedDeletableStandaloneIds.length})`}
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </div>
        {shareFeedback && (
          <div className="text-xs font-semibold text-emerald-700">
            {shareFeedback}
          </div>
        )}
      </div>

      {/* O-104 / O-102 / WagonR Sub-Filters */}
      {hasSubFilters && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 px-2">
            {activeCat === "o104"
              ? "O-104 Media:"
              : activeCat === "o102"
                ? "O-102 Media:"
                : "WagonR:"}
          </span>
          {currentRoomFilters.map((rf) => {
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

      {/* Admin Drag & Drop Multi-Upload Zone */}
      {isAdmin && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleIncomingFiles(e.dataTransfer.files);
          }}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition cursor-pointer ${
            isDragging
              ? "border-emerald-500 bg-emerald-50"
              : "border-slate-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/30"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.pdf"
            onChange={(e) => handleIncomingFiles(e.target.files)}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-1.5">
            {uploading ? (
              <Loader2 className="h-7 w-7 text-emerald-600 animate-spin" />
            ) : (
              <FolderUp className="h-7 w-7 text-emerald-600" />
            )}
            <p className="text-sm font-semibold text-slate-800">
              {uploading
                ? uploadStatus
                : "Drag & drop multiple images or PDFs here (or click to browse)"}
            </p>
            <p className="text-xs text-slate-500">
              No title/caption needed •{" "}
              <span className="font-semibold text-emerald-700">
                {needsDestinationPrompt
                  ? "Will ask which folder/room to save into"
                  : `Auto-uploads directly to ${getActiveTargetLabel()}`}
              </span>
            </p>
            {!uploading && uploadStatus && (
              <span className="mt-1 text-xs font-semibold text-emerald-700">
                {uploadStatus}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Gallery Grid */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No files in this folder yet.{" "}
          {isAdmin && "Drag & drop images or PDFs into the box above to upload."}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedItems.map((item) => {
            const isPdf = item.mimeType === "application/pdf";
            const isSelectable = isAdmin;
            const isSelected = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (selectMode && isSelectable) {
                    toggleSelectId(item.id);
                  }
                }}
                className={`group relative rounded-2xl border bg-white overflow-hidden shadow-sm transition ${
                  isSelected
                    ? "border-indigo-500 ring-2 ring-indigo-500/30"
                    : "border-slate-200 hover:border-emerald-400"
                } ${selectMode && isSelectable ? "cursor-pointer" : ""}`}
              >
                {selectMode && isSelectable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectId(item.id);
                    }}
                    className="absolute top-2.5 left-2.5 z-10 p-1 rounded-lg bg-white/95 shadow border border-slate-200 text-indigo-600 cursor-pointer"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                )}
                {isPdf ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      if (selectMode && isSelectable) e.preventDefault();
                    }}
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
                    onClick={() => {
                      if (!selectMode) onOpenLightbox(item.url);
                    }}
                    className="aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                )}
                <div className="p-3.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                      <Calendar className="h-3 w-3" />
                      <span>{formatOrdinalDate(item.date)}</span>
                      {item.roomTag && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-indigo-700">
                            {ALL_SUB_LABELS.find((r) => r.id === item.roomTag)
                              ?.label || item.roomTag}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">
                      {item.title}
                    </p>
                  </div>
                  {isAdmin && (
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => void shareMediaList([item])}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                        title="Share file (Admin only)"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      {item.standaloneId && (
                        <button
                          onClick={() =>
                            handleDeleteStandalone(item.standaloneId!)
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete file (Admin only)"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          </div>
          {hasMoreItems && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 24)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer"
              >
                Load More ({visibleItems.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bulk Move Modal (Admin Only) */}
      {showMoveModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setShowMoveModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Move {selectedDeletableStandaloneIds.length} File
                {selectedDeletableStandaloneIds.length > 1 ? "s" : ""} To
              </h3>
              <button
                onClick={() => setShowMoveModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Section
                </label>
                <select
                  value={moveCat}
                  onChange={(e) => {
                    const next = e.target.value as MediaCategory;
                    setMoveCat(next);
                    if (next === "wagonr") setMoveRoom("bills");
                    else if (next === "o104" || next === "o102")
                      setMoveRoom("room1");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="o104">O-104 Media</option>
                  <option value="o102">O-102 Media</option>
                  <option value="wagonr">WagonR</option>
                  <option value="gas">Gas (HCG PNG)</option>
                  <option value="electricity">Electricity Meter</option>
                  <option value="appliances">Appliances &amp; Sizes</option>
                </select>
              </div>

              {(moveCat === "o104" ||
                moveCat === "o102" ||
                moveCat === "wagonr") && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {moveCat === "o104"
                      ? "O-104 Room / Area"
                      : moveCat === "o102"
                        ? "O-102 Room / Area"
                        : "WagonR Folder"}
                  </label>
                  <select
                    value={moveRoom}
                    onChange={(e) => setMoveRoom(e.target.value as O104RoomTag)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {(moveCat === "wagonr"
                      ? UPLOAD_ROOMS_WAGONR
                      : moveCat === "o104"
                        ? UPLOAD_ROOMS_O104
                        : UPLOAD_ROOMS_O102
                    ).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMoveModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkMoving}
                onClick={handleBulkMove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
              >
                {bulkMoving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Moving...
                  </>
                ) : (
                  `Move ${selectedDeletableStandaloneIds.length} File${selectedDeletableStandaloneIds.length > 1 ? "s" : ""}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Destination Picker Modal (Shown only when dropping on "All" filter) */}
      {pendingFiles.length > 0 && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Where do you want to upload {pendingFiles.length} file
                {pendingFiles.length > 1 ? "s" : ""}?
              </h3>
              <button
                onClick={() => setPendingFiles([])}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-28 overflow-y-auto rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1 text-xs text-slate-700">
              {pendingFiles.map((f, i) => (
                <div key={i} className="truncate font-medium">
                  • {f.name}
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Section
                </label>
                <select
                  value={destCat}
                  onChange={(e) => {
                    const next = e.target.value as MediaCategory;
                    setDestCat(next);
                    if (next === "wagonr") setDestRoom("bills");
                    else if (next === "o104" || next === "o102") setDestRoom("room1");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="o104">O-104 Media</option>
                  <option value="o102">O-102 Media</option>
                  <option value="wagonr">WagonR</option>
                  <option value="gas">Gas (HCG PNG)</option>
                  <option value="electricity">Electricity Meter</option>
                  <option value="appliances">Appliances &amp; Sizes</option>
                </select>
              </div>

              {(destCat === "o104" ||
                destCat === "o102" ||
                destCat === "wagonr") && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {destCat === "o104"
                      ? "O-104 Room / Area"
                      : destCat === "o102"
                        ? "O-102 Room / Area"
                        : "WagonR Folder"}
                  </label>
                  <select
                    value={destRoom}
                    onChange={(e) => setDestRoom(e.target.value as O104RoomTag)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {(destCat === "wagonr"
                      ? UPLOAD_ROOMS_WAGONR
                      : destCat === "o104"
                        ? UPLOAD_ROOMS_O104
                        : UPLOAD_ROOMS_O102
                    ).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingFiles([])}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() =>
                  uploadFilesToTarget(
                    pendingFiles,
                    destCat,
                    destCat === "o104" ||
                      destCat === "o102" ||
                      destCat === "wagonr"
                      ? destRoom
                      : undefined,
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  `Upload ${pendingFiles.length} File${pendingFiles.length > 1 ? "s" : ""}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

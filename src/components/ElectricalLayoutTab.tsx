"use client";

import { useMemo, useState } from "react";
import {
  Zap,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  AlertTriangle,
  Info,
  Check,
  X,
  Search,
  Image as ImageIcon,
  RotateCcw,
  Move,
  Ruler,
  Sliders,
  ChevronDown,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import type {
  ElectricalItem,
  ElectricalRoom,
  ElectricalSwitch,
  HomeDb,
  UserRole,
} from "@/lib/types";
import { DEFAULT_ELECTRICAL_LAYOUT } from "@/lib/electrical-defaults";
import { patchHomeDb } from "@/lib/home-patch";
import { compressImageFile } from "@/lib/image-compress";

interface ElectricalLayoutTabProps {
  db: HomeDb;
  role: UserRole;
  editMode?: boolean;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
}

/** Identify the Main Board for a room so it always renders first */
function isMainBoardItem(item: ElectricalItem): boolean {
  if (item.id === "dr-9") return true;
  if (item.kind !== "board") return false;
  const text = `${item.locationTag || ""} ${item.title || ""}`;
  return /\bmain\b/i.test(text);
}

/** Realistic modular 5-pin socket SVG */
function SocketModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border-2 border-slate-300 bg-white px-2.5 py-2 shadow-inner min-w-[54px] h-[68px]"
      title={`Socket ${index}`}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-8 h-8 text-slate-700"
        fill="currentColor"
      >
        {/* Top Earth pin */}
        <circle cx="20" cy="8" r="3.4" />
        {/* Outer 16A/6A left & right */}
        <circle cx="9" cy="22" r="2.6" />
        <circle cx="31" cy="22" r="2.6" />
        {/* Inner 6A left & right */}
        <circle cx="14.5" cy="28" r="2.2" />
        <circle cx="25.5" cy="28" r="2.2" />
      </svg>
      <span className="text-[9px] font-bold tracking-tight text-slate-500 mt-0.5">
        SOCK {index}
      </span>
    </div>
  );
}

/** Interactive rocker switch tile */
function SwitchModule({
  num,
  label,
  isRed,
  active,
  onClick,
}: {
  num: number;
  label: string;
  isRed?: boolean;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Switch ${num}: ${label}`}
      className={`group relative flex flex-col items-center justify-between rounded-lg border-2 px-1.5 py-1.5 w-[44px] h-[68px] transition cursor-pointer select-none ${
        active
          ? isRed
            ? "border-rose-500 bg-rose-50 shadow-sm"
            : "border-indigo-500 bg-indigo-50 shadow-sm"
          : isRed
            ? "border-rose-300 bg-rose-50/50 hover:border-rose-400"
            : "border-slate-300 bg-white hover:border-indigo-300"
      }`}
    >
      {/* Top LED indicator */}
      <span
        className={`w-3.5 h-1 rounded-full transition ${
          active
            ? isRed
              ? "bg-rose-500"
              : "bg-emerald-500"
            : isRed
              ? "bg-rose-300"
              : "bg-slate-200"
        }`}
      />
      {/* Rocker body */}
      <div
        className={`w-6 h-7 rounded border flex items-center justify-center text-[10px] font-extrabold transition ${
          active
            ? isRed
              ? "border-rose-400 bg-white text-rose-700 translate-y-[1px]"
              : "border-indigo-400 bg-white text-indigo-700 translate-y-[1px]"
            : isRed
              ? "border-rose-200 bg-white text-rose-700"
              : "border-slate-200 bg-slate-50 text-slate-700"
        }`}
      >
        S{num}
      </div>
      <span className="text-[8px] font-semibold text-slate-400 leading-none">
        {active ? "ON" : "OFF"}
      </span>
    </button>
  );
}

/** Fan regulator rotary dial module */
function RegulatorModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border-2 border-sky-300 bg-sky-50/60 px-2 py-1.5 min-w-[54px] h-[68px] shadow-inner"
      title={`Fan Regulator ${index}`}
    >
      <div className="relative w-8 h-8 rounded-full border-2 border-sky-600 bg-white flex items-center justify-center shadow-sm">
        <div className="w-0.5 h-3 bg-sky-700 rounded-full -translate-y-1 rotate-45" />
      </div>
      <span className="text-[9px] font-bold text-sky-700 mt-1">REG {index}</span>
    </div>
  );
}

/** Complete Visual Modular Switchboard Plate */
function VisualSwitchboardPlate({
  item,
  activeSwitchId,
  onToggleSwitch,
}: {
  item: ElectricalItem;
  activeSwitchId: string | null;
  onToggleSwitch: (swId: string) => void;
}) {
  const sockets = Math.max(0, item.sockets || 0);
  const regulators = Math.max(0, item.regulators || 0);
  const switches = item.switches || [];
  const totalSwitches = Math.max(switches.length, item.switchesCount || 0);

  const isRedBoard = item.highlight === "red";
  const isAmberBoard = item.highlight === "amber";
  const isDoubtBoard = item.highlight === "doubt";

  return (
    <div
      className={`rounded-xl border-2 p-3 transition ${
        isRedBoard
          ? "border-rose-300 bg-gradient-to-b from-rose-50/70 to-slate-50"
          : isDoubtBoard
            ? "border-purple-300 bg-gradient-to-b from-purple-50/70 to-slate-50"
            : isAmberBoard
              ? "border-amber-300 bg-gradient-to-b from-amber-50/60 to-slate-50"
              : "border-slate-300 bg-gradient-to-b from-slate-100 to-slate-50"
      }`}
    >
      {/* Plate bezel top bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
        <div className="flex items-center gap-1.5">
          {item.moduleSize && (
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${
                isRedBoard
                  ? "bg-rose-600 text-white"
                  : isDoubtBoard
                    ? "bg-purple-700 text-white"
                    : "bg-slate-800 text-white"
              }`}
            >
              {item.moduleSize}
            </span>
          )}
          {item.moduleBreakdown && (
            <span className="text-[10px] font-mono text-slate-600 bg-white/80 px-1.5 py-0.5 rounded border border-slate-200">
              {item.moduleBreakdown}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
          {sockets > 0 && <span>{sockets} Sock</span>}
          {totalSwitches > 0 && <span>{totalSwitches} Sw</span>}
          {regulators > 0 && <span>{regulators} Reg</span>}
        </div>
      </div>

      {/* Inner modular wall plate */}
      <div className="rounded-lg border border-slate-300/90 bg-slate-200/60 p-2.5 shadow-inner">
        <div className="flex flex-wrap items-center gap-2">
          {/* Sockets */}
          {Array.from({ length: sockets }).map((_, idx) => (
            <SocketModule key={`sock-${idx}`} index={idx + 1} />
          ))}

          {/* Switches */}
          {Array.from({ length: totalSwitches }).map((_, idx) => {
            const sw = switches[idx];
            const swId = sw?.id || `${item.id}-s-${idx + 1}`;
            const num = sw?.number ?? idx + 1;
            const label = sw?.label || `Switch ${num}`;
            return (
              <SwitchModule
                key={swId}
                num={num}
                label={label}
                isRed={sw?.highlight === "red"}
                active={activeSwitchId === swId}
                onClick={() => onToggleSwitch(swId)}
              />
            );
          })}

          {/* Fan Regulators */}
          {Array.from({ length: regulators }).map((_, idx) => (
            <RegulatorModule key={`reg-${idx}`} index={idx + 1} />
          ))}

          {sockets === 0 && totalSwitches === 0 && regulators === 0 && (
            <div className="text-[11px] text-slate-500 italic py-2 px-1">
              No modular slots configured
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ElectricalLayoutTab({
  db,
  role,
  editMode = false,
  onDbChange,
  onOpenLightbox,
}: ElectricalLayoutTabProps) {
  const isAdmin = role === "admin";
  const rooms = db.electricalLayout || DEFAULT_ELECTRICAL_LAYOUT;

  const [selectedRoomId, setSelectedRoomId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [redOnly, setRedOnly] = useState(false);
  const [doubtOnly, setDoubtOnly] = useState(false);
  // By default all rooms are collapsed
  const [expandedRooms, setExpandedRooms] = useState<Record<string, boolean>>(
    {},
  );
  const [activeSwitchMap, setActiveSwitchMap] = useState<
    Record<string, string | null>
  >({});

  function toggleRoomExpanded(roomId: string) {
    setExpandedRooms((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  }

  function expandAllRooms() {
    const next: Record<string, boolean> = {};
    for (const r of rooms) next[r.id] = true;
    setExpandedRooms(next);
  }

  function collapseAllRooms() {
    setExpandedRooms({});
  }

  // Saving / uploading state
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Admin inline editors
  const [addingRoom, setAddingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomSubtitle, setNewRoomSubtitle] = useState("");

  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomDraft, setRoomDraft] = useState<{
    name: string;
    subtitle: string;
  }>({ name: "", subtitle: "" });

  const [editingItem, setEditingItem] = useState<{
    roomId: string;
    itemId: string; // "__new__" for new item
    draft: ElectricalItem;
  } | null>(null);

  async function persistLayout(nextRooms: ElectricalRoom[], msg?: string) {
    setSaving(true);
    setStatusMsg(null);
    try {
      const updated = await patchHomeDb({ electricalLayout: nextRooms });
      onDbChange(updated);
      if (msg) {
        setStatusMsg(msg);
        setTimeout(() => setStatusMsg(null), 2600);
      }
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Failed to save electrical layout changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Stats
  const stats = useMemo(() => {
    let boards = 0;
    let instructions = 0;
    let redCount = 0;
    let doubtCount = 0;
    let photos = 0;
    for (const r of rooms) {
      photos += (r.photos || []).length;
      for (const it of r.items) {
        if (it.kind === "board") boards++;
        else instructions++;
        if (
          it.highlight === "red" ||
          (it.switches || []).some((s) => s.highlight === "red")
        ) {
          redCount++;
        }
        if (it.highlight === "doubt") {
          doubtCount++;
        }
        photos += (it.photos || []).length;
      }
    }
    return {
      rooms: rooms.length,
      boards,
      instructions,
      redCount,
      doubtCount,
      photos,
    };
  }, [rooms]);

  // Filtered rooms & items
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms
      .filter((r) => selectedRoomId === "all" || r.id === selectedRoomId)
      .map((r) => {
        const items = r.items.filter((it) => {
          if (redOnly) {
            const hasRed =
              it.highlight === "red" ||
              (it.switches || []).some((s) => s.highlight === "red");
            if (!hasRed) return false;
          }
          if (doubtOnly && it.highlight !== "doubt") return false;
          if (!q) return true;
          const hay = [
            r.name,
            r.subtitle,
            it.itemNumber,
            it.title,
            it.locationTag,
            it.moduleSize,
            it.moduleBreakdown,
            it.heightNote,
            it.instructionText,
            it.highlight === "doubt" ? "doubt" : "",
            ...(it.switches || []).map((s) => `switch ${s.number} ${s.label}`),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        });
        return {
          ...r,
          items: [...items].sort((a, b) => {
            const aMain = isMainBoardItem(a) ? 0 : 1;
            const bMain = isMainBoardItem(b) ? 0 : 1;
            return aMain - bMain;
          }),
        };
      })
      .filter((r) => r.items.length > 0 || (!q && !redOnly && !doubtOnly));
  }, [rooms, selectedRoomId, searchQuery, redOnly, doubtOnly]);

  // Upload helper for Room or Item
  async function handleUploadPhotos(
    files: FileList | null,
    target: { type: "room"; roomId: string } | { type: "item"; roomId: string; itemId: string },
  ) {
    if (!files || files.length === 0 || !isAdmin) return;
    const key =
      target.type === "room"
        ? `room-${target.roomId}`
        : `item-${target.roomId}-${target.itemId}`;
    setUploadingKey(key);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const ready = await compressImageFile(file);
        const fd = new FormData();
        fd.append("file", ready);
        fd.append("prefix", "electrical");
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Image upload failed.");
        }
        uploadedUrls.push(data.url);
      }

      const nextRooms = rooms.map((r) => {
        if (r.id !== target.roomId) return r;
        if (target.type === "room") {
          return { ...r, photos: [...(r.photos || []), ...uploadedUrls] };
        }
        return {
          ...r,
          items: r.items.map((it) =>
            it.id === target.itemId
              ? { ...it, photos: [...(it.photos || []), ...uploadedUrls] }
              : it,
          ),
        };
      });

      await persistLayout(
        nextRooms,
        `Uploaded ${uploadedUrls.length} photo${uploadedUrls.length > 1 ? "s" : ""}.`,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleDeletePhoto(
    target: { type: "room"; roomId: string } | { type: "item"; roomId: string; itemId: string },
    photoUrl: string,
  ) {
    if (!isAdmin || !confirm("Remove this photo from this section?")) return;
    const nextRooms = rooms.map((r) => {
      if (r.id !== target.roomId) return r;
      if (target.type === "room") {
        return {
          ...r,
          photos: (r.photos || []).filter((p) => p !== photoUrl),
        };
      }
      return {
        ...r,
        items: r.items.map((it) =>
          it.id === target.itemId
            ? { ...it, photos: (it.photos || []).filter((p) => p !== photoUrl) }
            : it,
        ),
      };
    });
    await persistLayout(nextRooms, "Photo removed.");
  }

  // Room CRUD
  async function handleAddRoom() {
    if (!newRoomName.trim()) return;
    const newRoom: ElectricalRoom = {
      id: `elec-room-${Date.now()}`,
      name: newRoomName.trim(),
      subtitle: newRoomSubtitle.trim() || undefined,
      photos: [],
      items: [],
    };
    await persistLayout([...rooms, newRoom], `Added room "${newRoom.name}".`);
    setAddingRoom(false);
    setNewRoomName("");
    setNewRoomSubtitle("");
    setSelectedRoomId(newRoom.id);
  }

  async function handleSaveRoomEdit(roomId: string) {
    if (!roomDraft.name.trim()) return;
    const nextRooms = rooms.map((r) =>
      r.id === roomId
        ? {
            ...r,
            name: roomDraft.name.trim(),
            subtitle: roomDraft.subtitle.trim() || undefined,
          }
        : r,
    );
    await persistLayout(nextRooms, "Room updated.");
    setEditingRoomId(null);
  }

  async function handleDeleteRoom(roomId: string, roomName: string) {
    if (
      !isAdmin ||
      !confirm(`Delete "${roomName}" and all its switchboards/instructions?`)
    ) {
      return;
    }
    const nextRooms = rooms.filter((r) => r.id !== roomId);
    await persistLayout(nextRooms, `Deleted "${roomName}".`);
    if (selectedRoomId === roomId) setSelectedRoomId("all");
  }

  // Item CRUD
  function startNewItem(roomId: string, kind: ElectricalItem["kind"] = "board") {
    const room = rooms.find((r) => r.id === roomId);
    const nextNum = String((room?.items.length || 0) + 1);
    const draft: ElectricalItem =
      kind === "board"
        ? {
            id: `elec-item-${Date.now()}`,
            kind: "board",
            itemNumber: nextNum,
            title: "Board (1 Socket, 2 Switches)",
            locationTag: "",
            moduleSize: "4M",
            moduleBreakdown: "",
            heightNote: "",
            sockets: 1,
            switchesCount: 2,
            regulators: 0,
            switches: [
              { id: `sw-${Date.now()}-1`, number: 1, label: "For the Socket" },
              { id: `sw-${Date.now()}-2`, number: 2, label: "Light" },
            ],
            instructionText: "",
            highlight: "none",
            photos: [],
          }
        : {
            id: `elec-item-${Date.now()}`,
            kind,
            itemNumber: nextNum,
            title: kind === "note" ? "Important Note" : "Electrician Instruction",
            locationTag: "",
            instructionText: "",
            highlight: "amber",
            photos: [],
          };

    setExpandedRooms((prev) => ({ ...prev, [roomId]: true }));
    setEditingItem({ roomId, itemId: "__new__", draft });
  }

  async function handleSaveItem() {
    if (!editingItem) return;
    const { roomId, itemId, draft } = editingItem;
    if (!draft.title.trim()) return;

    const cleaned: ElectricalItem = {
      ...draft,
      title: draft.title.trim(),
      itemNumber: draft.itemNumber?.trim() || undefined,
      locationTag: draft.locationTag?.trim() || undefined,
      moduleSize: draft.moduleSize?.trim() || undefined,
      moduleBreakdown: draft.moduleBreakdown?.trim() || undefined,
      heightNote: draft.heightNote?.trim() || undefined,
      instructionText: draft.instructionText?.trim() || undefined,
      switches:
        draft.kind === "board"
          ? (draft.switches || []).map((s, idx) => ({
              ...s,
              number: Number(s.number) || idx + 1,
              label: s.label.trim() || `Switch ${idx + 1}`,
            }))
          : undefined,
    };

    const nextRooms = rooms.map((r) => {
      if (r.id !== roomId) return r;
      if (itemId === "__new__") {
        return { ...r, items: [...r.items, cleaned] };
      }
      return {
        ...r,
        items: r.items.map((it) => (it.id === itemId ? cleaned : it)),
      };
    });

    await persistLayout(
      nextRooms,
      itemId === "__new__" ? "Added new electrical section." : "Section updated.",
    );
    setEditingItem(null);
  }

  async function handleDeleteItem(roomId: string, itemId: string, title: string) {
    if (!isAdmin || !confirm(`Delete "${title}"?`)) return;
    const nextRooms = rooms.map((r) =>
      r.id === roomId
        ? { ...r, items: r.items.filter((it) => it.id !== itemId) }
        : r,
    );
    await persistLayout(nextRooms, "Section deleted.");
  }

  async function handleResetDefaults() {
    if (
      !isAdmin ||
      !confirm(
        "Reset Electrical Layout to the original 5-room blueprint from Electrical_Layout_main.docx? Any custom edits/photos in this layout will be replaced.",
      )
    ) {
      return;
    }
    await persistLayout(DEFAULT_ELECTRICAL_LAYOUT, "Reset to default blueprint.");
    setSelectedRoomId("all");
  }

  return (
    <div className="space-y-4">
      {/* Top Banner + Stats + Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <Zap className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Electrical Notes &amp; Modular Switchboard Layout
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Interactive room-by-room switchboard plates, module sizes,
                electrician instructions &amp; per-section photo attachments
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setAddingRoom((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Room
                </button>
                <button
                  type="button"
                  onClick={() => void handleResetDefaults()}
                  disabled={saving}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                  title="Reset to default blueprint"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </>
            ) : (
              <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Switch to Admin to edit boards or upload photos
              </span>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Rooms
            </div>
            <div className="text-base font-extrabold text-slate-900">
              {stats.rooms}
            </div>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-indigo-600">
              Switchboards
            </div>
            <div className="text-base font-extrabold text-indigo-900">
              {stats.boards}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-amber-700">
              Instructions / Notes
            </div>
            <div className="text-base font-extrabold text-amber-900">
              {stats.instructions}
            </div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-rose-600">
              Red Priority
            </div>
            <div className="text-base font-extrabold text-rose-700">
              {stats.redCount}
            </div>
          </div>
          <div className="rounded-xl border border-purple-200 bg-purple-50/60 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-purple-700">
              Doubts
            </div>
            <div className="text-base font-extrabold text-purple-800">
              {stats.doubtCount}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-emerald-700">
              Section Photos
            </div>
            <div className="text-base font-extrabold text-emerald-900">
              {stats.photos}
            </div>
          </div>
        </div>

        {/* Status banner */}
        {statusMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {statusMsg}
          </div>
        )}

        {/* Add Room Inline Form */}
        {isAdmin && addingRoom && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/40 p-3 flex flex-wrap items-end gap-2 text-xs">
            <div className="flex-1 min-w-[160px]">
              <label className="font-semibold text-slate-700">Room Name *</label>
              <input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="e.g. Balcony / Bathroom 02"
                className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="font-semibold text-slate-700">
                Subtitle (Optional)
              </label>
              <input
                value={newRoomSubtitle}
                onChange={(e) => setNewRoomSubtitle(e.target.value)}
                placeholder="e.g. Switchboards & Lights"
                className="w-full mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAddingRoom(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || !newRoomName.trim()}
                onClick={() => void handleAddRoom()}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                Save Room
              </button>
            </div>
          </div>
        )}

        {/* Room Filter Pills + Search + Red Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedRoomId("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                selectedRoomId === "all"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Rooms ({rooms.length})
            </button>
            {rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedRoomId(r.id);
                  setExpandedRooms((prev) => ({ ...prev, [r.id]: true }));
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  selectedRoomId === r.id
                    ? "bg-amber-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {r.name}
                <span className="ml-1 opacity-75">({r.items.length})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-48">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search switch, TV, WiFi, 8M..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={redOnly}
                onChange={(e) => setRedOnly(e.target.checked)}
                className="rounded text-rose-600 focus:ring-rose-500"
              />
              Red
            </label>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={doubtOnly}
                onChange={(e) => setDoubtOnly(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500"
              />
              Doubt
            </label>
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={expandAllRooms}
                className="px-2 py-1 rounded-lg text-slate-700 hover:bg-white hover:shadow-xs cursor-pointer"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAllRooms}
                className="px-2 py-1 rounded-lg text-slate-700 hover:bg-white hover:shadow-xs cursor-pointer"
              >
                Collapse All
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Room Sections */}
      {filteredRooms.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No switchboards or instructions match your current filter.
        </div>
      ) : (
        filteredRooms.map((room) => {
          const isUploadingRoom = uploadingKey === `room-${room.id}`;
          const hasActiveFilter =
            Boolean(searchQuery.trim()) || redOnly || doubtOnly;
          const isExpanded = hasActiveFilter || Boolean(expandedRooms[room.id]);
          const roomDoubts = room.items.filter(
            (it) => it.highlight === "doubt",
          ).length;
          const roomReds = room.items.filter(
            (it) =>
              it.highlight === "red" ||
              (it.switches || []).some((s) => s.highlight === "red"),
          ).length;
          return (
            <section
              key={room.id}
              className={`rounded-2xl border bg-white shadow-sm overflow-hidden ${
                editMode
                  ? "border-indigo-300 ring-1 ring-indigo-100"
                  : "border-slate-200"
              }`}
            >
              {/* Room Header */}
              <div
                className={`p-4 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  isExpanded ? "border-b border-slate-200" : ""
                }`}
              >
                {isAdmin && editingRoomId === room.id ? (
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      value={roomDraft.name}
                      onChange={(e) =>
                        setRoomDraft({ ...roomDraft, name: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                    />
                    <input
                      value={roomDraft.subtitle}
                      onChange={(e) =>
                        setRoomDraft({ ...roomDraft, subtitle: e.target.value })
                      }
                      placeholder="Subtitle"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveRoomEdit(room.id)}
                      className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRoomId(null)}
                      className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleRoomExpanded(room.id)}
                    className="flex flex-wrap items-center gap-2 text-left cursor-pointer group flex-1"
                  >
                    <span className="h-6 w-6 rounded-lg bg-white border border-slate-200 group-hover:border-slate-300 flex items-center justify-center text-slate-600 shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <h4 className="text-base font-extrabold text-slate-900">
                      {room.name}
                    </h4>
                    {room.subtitle && (
                      <span className="text-xs font-medium text-slate-500">
                        ({room.subtitle})
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-700">
                      {room.items.length} items
                    </span>
                    {roomReds > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                        {roomReds} Red
                      </span>
                    )}
                    {roomDoubts > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                        {roomDoubts} Doubt
                      </span>
                    )}
                    {(room.photos || []).length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                        {room.photos!.length} Photo{room.photos!.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </button>
                )}

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer">
                      {isUploadingRoom ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      Room Photo
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={isUploadingRoom}
                        onChange={(e) => {
                          void handleUploadPhotos(e.target.files, {
                            type: "room",
                            roomId: room.id,
                          });
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => startNewItem(room.id, "board")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add Board
                    </button>
                    <button
                      type="button"
                      onClick={() => startNewItem(room.id, "instruction")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add Note
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoomId(room.id);
                        setRoomDraft({
                          name: room.name,
                          subtitle: room.subtitle || "",
                        });
                      }}
                      className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 hover:text-indigo-600 cursor-pointer"
                      title="Edit room name"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRoom(room.id, room.name)}
                      className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete room"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Collapsible Room Body */}
              {isExpanded && (
                <>
              {/* Room-level Uploaded Photos */}
              {(room.photos || []).length > 0 && (
                <div className="px-4 py-2.5 bg-slate-50/40 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
                  <span className="text-[10px] font-bold uppercase text-slate-500 shrink-0 flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" />
                    Room Photos ({room.photos!.length}):
                  </span>
                  {room.photos!.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative shrink-0 group">
                      <img
                        src={url}
                        alt={`${room.name} photo ${idx + 1}`}
                        onClick={() => onOpenLightbox(url)}
                        className="h-14 w-14 object-cover rounded-lg border border-slate-300 cursor-zoom-in hover:opacity-90"
                      />
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeletePhoto(
                              { type: "room", roomId: room.id },
                              url,
                            )
                          }
                          className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer opacity-90 hover:opacity-100"
                          title="Remove photo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Inline New Item Editor for this Room */}
              {isAdmin &&
                editingItem &&
                editingItem.roomId === room.id &&
                editingItem.itemId === "__new__" && (
                  <div className="p-4 border-b border-indigo-200 bg-indigo-50/30">
                    <ItemEditorForm
                      draft={editingItem.draft}
                      isNew
                      saving={saving}
                      onChange={(next) =>
                        setEditingItem({ ...editingItem, draft: next })
                      }
                      onCancel={() => setEditingItem(null)}
                      onSave={() => void handleSaveItem()}
                    />
                  </div>
                )}

              {/* Room Items Grid */}
              <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {room.items.map((item) => {
                  const isEditingThis =
                    isAdmin &&
                    editingItem &&
                    editingItem.roomId === room.id &&
                    editingItem.itemId === item.id;

                  if (isEditingThis) {
                    return (
                      <div
                        key={item.id}
                        className="lg:col-span-2 rounded-2xl border-2 border-indigo-300 bg-indigo-50/30 p-4"
                      >
                        <ItemEditorForm
                          draft={editingItem.draft}
                          isNew={false}
                          saving={saving}
                          onChange={(next) =>
                            setEditingItem({ ...editingItem, draft: next })
                          }
                          onCancel={() => setEditingItem(null)}
                          onSave={() => void handleSaveItem()}
                        />
                      </div>
                    );
                  }

                  const isRed = item.highlight === "red";
                  const isAmber = item.highlight === "amber";
                  const isDoubt = item.highlight === "doubt";
                  const isUploadingThis =
                    uploadingKey === `item-${room.id}-${item.id}`;
                  const activeSwId = activeSwitchMap[item.id] || null;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                        isRed
                          ? "border-rose-300 bg-rose-50/30 shadow-sm"
                          : isDoubt
                            ? "border-purple-300 bg-purple-50/35 shadow-sm"
                            : isAmber
                              ? "border-amber-300 bg-amber-50/25 shadow-sm"
                              : "border-slate-200 bg-white shadow-sm"
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            {item.itemNumber && (
                              <span
                                className={`h-6 min-w-[24px] px-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 ${
                                  isRed
                                    ? "bg-rose-600 text-white"
                                    : isDoubt
                                      ? "bg-purple-600 text-white"
                                      : isAmber
                                        ? "bg-amber-500 text-white"
                                        : "bg-slate-800 text-white"
                                }`}
                              >
                                {item.itemNumber}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isMainBoardItem(item) && (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-emerald-600 text-white shadow-xs">
                                    Main Board
                                  </span>
                                )}
                                {isDoubt && (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-purple-600 text-white shadow-xs">
                                    <HelpCircle className="h-3 w-3" />
                                    Doubt
                                  </span>
                                )}
                                <h5
                                  className={`text-sm font-bold leading-snug ${
                                    isRed
                                      ? "text-rose-800"
                                      : isDoubt
                                        ? "text-purple-900"
                                        : "text-slate-900"
                                  }`}
                                >
                                  {item.title}
                                </h5>
                                {item.locationTag && (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {item.locationTag}
                                  </span>
                                )}
                              </div>
                              {item.heightNote && (
                                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 mt-1">
                                  <Ruler className="h-3 w-3" />
                                  {item.heightNote}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Card Actions */}
                          {isAdmin && (
                            <div className="flex items-center gap-1 shrink-0">
                              <label
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[10px] font-semibold cursor-pointer"
                                title="Upload photo for this section"
                              >
                                {isUploadingThis ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Upload className="h-3 w-3" />
                                )}
                                Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  disabled={isUploadingThis}
                                  onChange={(e) => {
                                    void handleUploadPhotos(e.target.files, {
                                      type: "item",
                                      roomId: room.id,
                                      itemId: item.id,
                                    });
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingItem({
                                    roomId: room.id,
                                    itemId: item.id,
                                    draft: JSON.parse(JSON.stringify(item)),
                                  })
                                }
                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                                title="Edit section"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDeleteItem(
                                    room.id,
                                    item.id,
                                    item.title,
                                  )
                                }
                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
                                title="Delete section"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Instruction / Warning Banner */}
                        {item.instructionText && (
                          <div
                            className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-start gap-2 ${
                              isRed
                                ? "bg-rose-100/90 border border-rose-300 text-rose-900"
                                : isDoubt
                                  ? "bg-purple-100/90 border border-purple-300 text-purple-900"
                                  : "bg-amber-100/80 border border-amber-300 text-amber-900"
                            }`}
                          >
                            {isRed ? (
                              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                            ) : isDoubt ? (
                              <HelpCircle className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                            ) : (
                              <Move className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            )}
                            <span>{item.instructionText}</span>
                          </div>
                        )}

                        {/* Visual Switchboard Plate (for Boards) */}
                        {item.kind === "board" && (
                          <>
                            <VisualSwitchboardPlate
                              item={item}
                              activeSwitchId={activeSwId}
                              onToggleSwitch={(swId) =>
                                setActiveSwitchMap((prev) => ({
                                  ...prev,
                                  [item.id]: prev[item.id] === swId ? null : swId,
                                }))
                              }
                            />

                            {/* Switch Mapping Legend */}
                            {(item.switches || []).length > 0 && (
                              <div className="space-y-1">
                                {(item.switches || []).map((sw) => {
                                  const swRed = sw.highlight === "red";
                                  const isSelected = activeSwId === sw.id;
                                  return (
                                    <button
                                      key={sw.id}
                                      type="button"
                                      onClick={() =>
                                        setActiveSwitchMap((prev) => ({
                                          ...prev,
                                          [item.id]:
                                            prev[item.id] === sw.id
                                              ? null
                                              : sw.id,
                                        }))
                                      }
                                      className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                                        isSelected
                                          ? swRed
                                            ? "bg-rose-100 border border-rose-300 text-rose-900 font-semibold"
                                            : "bg-indigo-50 border border-indigo-300 text-indigo-900 font-semibold"
                                          : swRed
                                            ? "bg-rose-50/70 border border-rose-200 text-rose-800 font-semibold"
                                            : "bg-slate-50/80 border border-slate-100 text-slate-700 hover:bg-slate-100"
                                      }`}
                                    >
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                                          swRed
                                            ? "bg-rose-600 text-white"
                                            : isSelected
                                              ? "bg-indigo-600 text-white"
                                              : "bg-slate-200 text-slate-800"
                                        }`}
                                      >
                                        S{sw.number}
                                      </span>
                                      <span className="leading-snug">
                                        {sw.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {(item.regulators || 0) > 0 && (
                              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900">
                                <Sliders className="h-3.5 w-3.5 text-sky-600" />
                                <span>
                                  {item.regulators} Fan Regulator
                                  {(item.regulators || 0) > 1 ? "s" : ""} on board
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* Individual Section Uploaded Photos */}
                      {(item.photos || []).length > 0 && (
                        <div className="pt-2.5 border-t border-slate-200/70">
                          <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                            <ImageIcon className="h-3 w-3" />
                            Uploaded Photos ({item.photos!.length})
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {item.photos!.map((url, idx) => (
                              <div
                                key={`${url}-${idx}`}
                                className="relative group"
                              >
                                <img
                                  src={url}
                                  alt={`${item.title} photo ${idx + 1}`}
                                  onClick={() => onOpenLightbox(url)}
                                  className="h-16 w-16 object-cover rounded-xl border border-slate-300 cursor-zoom-in hover:opacity-90"
                                />
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeletePhoto(
                                        {
                                          type: "item",
                                          roomId: room.id,
                                          itemId: item.id,
                                        },
                                        url,
                                      )
                                    }
                                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                                    title="Delete photo"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
                </>
              )}
            </section>
          );
        })
      )}

      {/* Legend Footer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
          <Info className="h-3.5 w-3.5 text-indigo-600" />
          Tip:
        </span>
        <span>
          Click a room header to expand/collapse, or click any switch (
          <strong>S1, S2...</strong>) on a board plate to highlight what it
          controls.
        </span>
        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
          Red = Priority / Do-not-touch
        </span>
        <span className="inline-flex items-center gap-1 text-purple-700 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600 inline-block" />
          Purple = Doubt / Needs confirmation
        </span>
      </div>
    </div>
  );
}

/** Admin Inline Form for Creating or Editing a Board / Instruction / Note */
function ItemEditorForm({
  draft,
  isNew,
  saving,
  onChange,
  onCancel,
  onSave,
}: {
  draft: ElectricalItem;
  isNew: boolean;
  saving: boolean;
  onChange: (next: ElectricalItem) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const switches = draft.switches || [];

  function updateSwitch(idx: number, patch: Partial<ElectricalSwitch>) {
    const next = switches.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...draft, switches: next, switchesCount: next.length });
  }

  function addSwitch() {
    const nextNum = switches.length + 1;
    const next: ElectricalSwitch[] = [
      ...switches,
      {
        id: `sw-${Date.now()}-${nextNum}`,
        number: nextNum,
        label: "",
        highlight: "none",
      },
    ];
    onChange({ ...draft, switches: next, switchesCount: next.length });
  }

  function removeSwitch(idx: number) {
    const next = switches.filter((_, i) => i !== idx);
    onChange({ ...draft, switches: next, switchesCount: next.length });
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-sm text-indigo-900">
          {isNew ? "Add Switchboard / Instruction" : `Edit: ${draft.title}`}
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label className="font-semibold text-slate-600">Type</label>
          <select
            value={draft.kind}
            onChange={(e) =>
              onChange({
                ...draft,
                kind: e.target.value as ElectricalItem["kind"],
              })
            }
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="board">Switchboard</option>
            <option value="instruction">Electrician Instruction</option>
            <option value="note">Important Note</option>
          </select>
        </div>

        <div>
          <label className="font-semibold text-slate-600">Item # / Tag</label>
          <input
            value={draft.itemNumber || ""}
            onChange={(e) => onChange({ ...draft, itemNumber: e.target.value })}
            placeholder="e.g. 1, 2, Note"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div className="col-span-2">
          <label className="font-semibold text-slate-600">Title *</label>
          <input
            value={draft.title}
            onChange={(e) => onChange({ ...draft, title: e.target.value })}
            placeholder="e.g. Board (2 Sockets, 4 Switches)"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-600">Location Tag</label>
          <input
            value={draft.locationTag || ""}
            onChange={(e) => onChange({ ...draft, locationTag: e.target.value })}
            placeholder="e.g. main, wifi, TV, SOFA"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-600">Highlight Color</label>
          <select
            value={draft.highlight || "none"}
            onChange={(e) =>
              onChange({
                ...draft,
                highlight: e.target.value as ElectricalItem["highlight"],
              })
            }
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="none">Normal</option>
            <option value="amber">Amber (Move / Placement)</option>
            <option value="red">Red (Priority / Do Not Touch)</option>
            <option value="doubt">Doubt (Purple — Needs Confirmation)</option>
          </select>
        </div>

        {draft.kind === "board" && (
          <>
            <div>
              <label className="font-semibold text-slate-600">Module Size</label>
              <input
                value={draft.moduleSize || ""}
                onChange={(e) =>
                  onChange({ ...draft, moduleSize: e.target.value })
                }
                placeholder="e.g. 8M, 6M, 4M, 12M"
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">
                Module Breakdown
              </label>
              <input
                value={draft.moduleBreakdown || ""}
                onChange={(e) =>
                  onChange({ ...draft, moduleBreakdown: e.target.value })
                }
                placeholder="e.g. 5M+2M+1M = 8M"
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">Sockets</label>
              <input
                type="number"
                min={0}
                value={draft.sockets ?? 0}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    sockets: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">
                Switches Count
              </label>
              <input
                type="number"
                min={0}
                value={draft.switchesCount ?? switches.length}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    switchesCount: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">Regulators</label>
              <input
                type="number"
                min={0}
                value={draft.regulators ?? 0}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    regulators: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">
                Height / Size Note
              </label>
              <input
                value={draft.heightNote || ""}
                onChange={(e) =>
                  onChange({ ...draft, heightNote: e.target.value })
                }
                placeholder="e.g. Height: 30 inches"
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
          </>
        )}

        <div className="col-span-2 sm:col-span-4">
          <label className="font-semibold text-slate-600">
            Instruction / Special Note
          </label>
          <input
            value={draft.instructionText || ""}
            onChange={(e) =>
              onChange({ ...draft, instructionText: e.target.value })
            }
            placeholder='e.g. move up (AC socket) / do not touch the WIFI socket'
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>
      </div>

      {/* Dynamic Switches Editor */}
      {draft.kind === "board" && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">
              Individual Switches ({switches.length})
            </span>
            <button
              type="button"
              onClick={addSwitch}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Add Switch
            </button>
          </div>
          <div className="space-y-1.5">
            {switches.map((sw, idx) => (
              <div key={sw.id} className="flex flex-wrap items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={sw.number}
                  onChange={(e) =>
                    updateSwitch(idx, { number: Number(e.target.value) || 1 })
                  }
                  className="w-12 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold"
                />
                <input
                  value={sw.label}
                  onChange={(e) => updateSwitch(idx, { label: e.target.value })}
                  placeholder="What does this switch control?"
                  className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-2.5 py-1"
                />
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sw.highlight === "red"}
                    onChange={(e) =>
                      updateSwitch(idx, {
                        highlight: e.target.checked ? "red" : "none",
                      })
                    }
                    className="rounded text-rose-600"
                  />
                  Red
                </label>
                <button
                  type="button"
                  onClick={() => removeSwitch(idx)}
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Remove switch"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving || !draft.title.trim()}
          onClick={onSave}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Save Changes
        </button>
      </div>
    </div>
  );
}

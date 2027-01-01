"use client";

import { useMemo, useRef, useState } from "react";
import {
  Zap,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  Info,
  Check,
  X,
  Search,
  Image as ImageIcon,
  Ruler,
  Sliders,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Copy,
  Package,
  Layers,
  ShieldCheck,
  Sparkles,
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

/** Detect if a switch is a Spare switch */
function isSwitchSpare(sw: ElectricalSwitch): boolean {
  return Boolean(sw.isSpare) || /\bspare\b/i.test(sw.label || "");
}

/** Parse numeric module count from strings like "8M", "12m", "2M" */
function parseModuleNumber(mod?: string): number {
  if (!mod) return 0;
  const m = String(mod).match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

/** Normalize plate label e.g. "8m" -> "8M" */
function normalizePlateLabel(mod?: string): string {
  const n = parseModuleNumber(mod);
  return n > 0 ? `${n}M` : "Unspecified";
}

/** Compute exact module breakdown for a single board:
 *  Socket (6A or 16A Power) = 2M
 *  Switch (Normal or 20A AC) = 1M
 *  Regulator = 1M
 *  Blanker = 1M
 */
function getBoardModuleMath(item: ElectricalItem) {
  const normalSockets = Math.max(0, item.sockets || 0);
  const powerSockets = Math.max(0, item.powerSockets || 0);
  const powerSwitches = Math.max(0, item.powerSwitches || 0);
  const normalSwitches = Math.max(
    0,
    item.switchesCount !== undefined
      ? item.switchesCount
      : powerSwitches > 0
        ? 0
        : (item.switches || []).length,
  );
  const regulators = Math.max(0, item.regulators || 0);
  const explicitBlankers = Math.max(0, item.blankers || 0);

  const usedModules =
    (normalSockets + powerSockets) * 2 +
    normalSwitches * 1 +
    powerSwitches * 1 +
    regulators * 1 +
    explicitBlankers * 1;

  const plateModules = parseModuleNumber(item.moduleSize);
  const autoFillBlankers =
    plateModules > usedModules ? plateModules - usedModules : 0;
  const overflowModules =
    plateModules > 0 && usedModules > plateModules
      ? usedModules - plateModules
      : 0;

  return {
    normalSockets,
    powerSockets,
    normalSwitches,
    powerSwitches,
    regulators,
    explicitBlankers,
    autoFillBlankers,
    totalBlankers: explicitBlankers + autoFillBlankers,
    usedModules,
    plateModules,
    overflowModules,
  };
}

/** Realistic modular 6A 5-pin socket SVG (2M) */
function SocketModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border-2 border-slate-300 bg-white px-2.5 py-2 shadow-inner min-w-[56px] h-[68px]"
      title={`6A Socket ${index} (2M)`}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-7 h-7 text-slate-700"
        fill="currentColor"
      >
        <circle cx="20" cy="8" r="3.4" />
        <circle cx="9" cy="22" r="2.6" />
        <circle cx="31" cy="22" r="2.6" />
        <circle cx="14.5" cy="28" r="2.2" />
        <circle cx="25.5" cy="28" r="2.2" />
      </svg>
      <span className="text-[8px] font-bold tracking-tight text-slate-500 mt-0.5">
        6A S{index} (2M)
      </span>
    </div>
  );
}

/** Realistic 16A/20A Power Socket SVG (2M) for AC / Geyser / Oven */
function PowerSocketModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border-2 border-orange-300 bg-orange-50/70 px-2.5 py-2 shadow-inner min-w-[60px] h-[68px]"
      title={`16A/20A Power Socket ${index} (2M)`}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-7 h-7 text-orange-800"
        fill="currentColor"
      >
        <circle cx="20" cy="9" r="4" />
        <circle cx="11" cy="26" r="3.5" />
        <circle cx="29" cy="26" r="3.5" />
      </svg>
      <span className="text-[8px] font-extrabold tracking-tight text-orange-800 mt-0.5">
        16A P{index} (2M)
      </span>
    </div>
  );
}

/** Interactive rocker switch tile (1M) */
function SwitchModule({
  num,
  label,
  isSpare,
  active,
  onClick,
}: {
  num: number;
  label: string;
  isSpare?: boolean;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Switch ${num}: ${label} (1M)`}
      className={`group relative flex flex-col items-center justify-between rounded-lg border-2 px-1.5 py-1.5 w-[44px] h-[68px] transition cursor-pointer select-none ${
        active
          ? "border-indigo-500 bg-indigo-50 shadow-sm"
          : isSpare
            ? "border-dashed border-slate-400 bg-slate-50 hover:border-indigo-400"
            : "border-slate-300 bg-white hover:border-indigo-300"
      }`}
    >
      <span
        className={`w-3.5 h-1 rounded-full transition ${
          active ? "bg-emerald-500" : "bg-slate-200"
        }`}
      />
      <div
        className={`w-6 h-7 rounded border flex items-center justify-center text-[10px] font-extrabold transition ${
          active
            ? "border-indigo-400 bg-white text-indigo-700 translate-y-[1px]"
            : "border-slate-200 bg-slate-50 text-slate-700"
        }`}
      >
        S{num}
      </div>
      <span className="text-[7px] font-bold text-slate-400 leading-none uppercase">
        {isSpare ? "SPARE" : active ? "ON" : "1M"}
      </span>
    </button>
  );
}

/** 20A/25A Heavy Power / AC MCB Switch tile (1M) */
function PowerSwitchModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-between rounded-lg border-2 border-orange-400 bg-orange-50 px-1.5 py-1.5 w-[48px] h-[68px] shadow-inner"
      title={`20A/25A AC / Power Switch ${index} (1M)`}
    >
      <span className="w-3.5 h-1.5 rounded-sm bg-orange-500" />
      <div className="w-7 h-7 rounded border border-orange-300 bg-white flex items-center justify-center text-[9px] font-extrabold text-orange-800">
        20A
      </div>
      <span className="text-[7px] font-bold text-orange-700 leading-none">
        MCB (1M)
      </span>
    </div>
  );
}

/** Fan regulator rotary dial module (1M) */
function RegulatorModule({ index }: { index: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border-2 border-sky-300 bg-sky-50/70 px-1.5 py-1.5 w-[48px] h-[68px] shadow-inner"
      title={`Fan Regulator ${index} (1M)`}
    >
      <div className="relative w-7 h-7 rounded-full border-2 border-sky-600 bg-white flex items-center justify-center shadow-sm">
        <div className="w-0.5 h-2.5 bg-sky-700 rounded-full -translate-y-0.5 rotate-45" />
      </div>
      <span className="text-[8px] font-bold text-sky-700 mt-1">
        REG {index}
      </span>
    </div>
  );
}

/** Blanker / Dummy Plate module (1M) */
function BlankerModule({
  index,
  isAuto,
}: {
  index: number;
  isAuto?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border-2 px-1.5 py-1.5 w-[44px] h-[68px] ${
        isAuto
          ? "border-dashed border-slate-300 bg-slate-100/70 text-slate-400"
          : "border-slate-300 bg-slate-100 text-slate-500 shadow-inner"
      }`}
      title={
        isAuto
          ? `Auto-fill 1M Blanker (empty slot on plate)`
          : `1M Blanker Plate ${index} (kept for future use)`
      }
    >
      <div className="w-5 h-7 rounded border border-slate-300/80 bg-white/70" />
      <span className="text-[7px] font-bold mt-1 uppercase">
        {isAuto ? "AUTO" : "BLANK"}
      </span>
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
  const math = getBoardModuleMath(item);
  const switches = item.switches || [];
  const isDoubtBoard = item.highlight === "doubt";

  return (
    <div
      className={`rounded-xl border-2 p-3 transition ${
        isDoubtBoard
          ? "border-purple-300 bg-gradient-to-b from-purple-50/70 to-slate-50"
          : "border-slate-300 bg-gradient-to-b from-slate-100 to-slate-50"
      }`}
    >
      {/* Plate bezel top bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.moduleSize && (
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${
                isDoubtBoard
                  ? "bg-purple-700 text-white"
                  : "bg-slate-800 text-white"
              }`}
            >
              {normalizePlateLabel(item.moduleSize)} PLATE
            </span>
          )}
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
              math.overflowModules > 0
                ? "bg-rose-50 text-rose-700 border-rose-300 font-bold"
                : "bg-white/80 text-slate-600 border-slate-200"
            }`}
          >
            {math.usedModules}M used
            {math.plateModules > 0 ? ` / ${math.plateModules}M` : ""}
            {math.autoFillBlankers > 0
              ? ` (+${math.autoFillBlankers}M blanker)`
              : ""}
            {math.overflowModules > 0
              ? ` (+${math.overflowModules}M over!)`
              : ""}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-500">
          {math.normalSockets > 0 && <span>{math.normalSockets}× 6A Sock</span>}
          {math.powerSockets > 0 && (
            <span className="text-orange-700">{math.powerSockets}× 16A Sock</span>
          )}
          {math.normalSwitches > 0 && <span>{math.normalSwitches}× Sw</span>}
          {math.powerSwitches > 0 && (
            <span className="text-orange-700">{math.powerSwitches}× 20A Sw</span>
          )}
          {math.regulators > 0 && (
            <span className="text-sky-700">{math.regulators}× Reg</span>
          )}
          {math.totalBlankers > 0 && (
            <span>{math.totalBlankers}× Blank</span>
          )}
        </div>
      </div>

      {/* Inner modular wall plate */}
      <div className="rounded-lg border border-slate-300/90 bg-slate-200/60 p-2.5 shadow-inner">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: math.normalSockets }).map((_, idx) => (
            <SocketModule key={`sock-${idx}`} index={idx + 1} />
          ))}

          {Array.from({ length: math.powerSockets }).map((_, idx) => (
            <PowerSocketModule key={`psock-${idx}`} index={idx + 1} />
          ))}

          {Array.from({ length: math.normalSwitches }).map((_, idx) => {
            const sw = switches[idx];
            const swId = sw?.id || `${item.id}-s-${idx + 1}`;
            const num = sw?.number ?? idx + 1;
            const label = sw?.label || `Switch ${num}`;
            return (
              <SwitchModule
                key={swId}
                num={num}
                label={label}
                isSpare={sw ? isSwitchSpare(sw) : false}
                active={activeSwitchId === swId}
                onClick={() => onToggleSwitch(swId)}
              />
            );
          })}

          {Array.from({ length: math.powerSwitches }).map((_, idx) => (
            <PowerSwitchModule key={`psw-${idx}`} index={idx + 1} />
          ))}

          {Array.from({ length: math.regulators }).map((_, idx) => (
            <RegulatorModule key={`reg-${idx}`} index={idx + 1} />
          ))}

          {Array.from({ length: math.explicitBlankers }).map((_, idx) => (
            <BlankerModule key={`blk-${idx}`} index={idx + 1} />
          ))}

          {Array.from({ length: math.autoFillBlankers }).map((_, idx) => (
            <BlankerModule
              key={`autoblk-${idx}`}
              index={math.explicitBlankers + idx + 1}
              isAuto
            />
          ))}

          {math.usedModules === 0 && math.autoFillBlankers === 0 && (
            <div className="text-[11px] text-slate-500 italic py-2 px-1">
              No modular slots configured — click Edit to set modules
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const BRAND_GUIDE = [
  {
    brand: "Legrand (Mylinc / Lyncus / Arteor)",
    tier: "Most Popular & Durable",
    notes:
      "Mylinc is best value for full home; Lyncus/Arteor for sleek flat finish. 1M fan regulator & 2M blankers readily available.",
  },
  {
    brand: "Schneider Electric (Livia / Zencelo)",
    tier: "Premium Modern Finish",
    notes:
      "Livia is crisp matte/gloss budget-friendly; Zencelo has full-flat switches. Very smooth rocker feel.",
  },
  {
    brand: "Havells (Fabio / Coral) / Crabtree (Athena)",
    tier: "Value + Easy Local Availability",
    notes:
      "Crabtree Athena has subtle metallic trims; Havells Fabio is economical and widely stocked in local markets.",
  },
  {
    brand: "Anchor Panasonic (Roma / Penta Modular)",
    tier: "Budget & Universal Fit",
    notes:
      "Easiest spare availability anywhere in India; fits almost all existing concealed GI metal boxes cleanly.",
  },
  {
    brand: "Goldmedal (Curve / Air)",
    tier: "Designer Plates",
    notes:
      "Wide variety of glass/matte frame finishes if you want custom colors for living room/bedrooms.",
  },
];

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
  const [doubtOnly, setDoubtOnly] = useState(false);

  // Interactive BOM filter (click any Cover Plate size or Modular Insert card to filter matching boards)
  type BomFilter =
    | { type: "plate"; size: string }
    | {
        type: "module";
        kind:
          | "normalSwitches"
          | "powerSwitches"
          | "normalSockets"
          | "powerSockets"
          | "regulators"
          | "blankers";
        label: string;
      }
    | null;
  const [bomFilter, setBomFilter] = useState<BomFilter>(null);
  const roomsAnchorRef = useRef<HTMLDivElement | null>(null);

  function toggleBomFilter(next: NonNullable<BomFilter>) {
    const isSame =
      bomFilter &&
      bomFilter.type === next.type &&
      (next.type === "plate"
        ? bomFilter.type === "plate" && bomFilter.size === next.size
        : bomFilter.type === "module" && bomFilter.kind === next.kind);

    if (isSame) {
      setBomFilter(null);
    } else {
      setBomFilter(next);
      setSelectedRoomId("all");
      setTimeout(() => {
        roomsAnchorRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    }
  }

  // Panels toggles
  const [showBomSummary, setShowBomSummary] = useState(true);
  const [showBrandGuide, setShowBrandGuide] = useState(false);
  const [showSparesPanel, setShowSparesPanel] = useState(false);

  // By default all rooms are collapsed
  const [expandedRooms, setExpandedRooms] = useState<Record<string, boolean>>(
    {},
  );
  // Individual boards collapse map (key = item.id -> true means collapsed)
  const [collapsedBoards, setCollapsedBoards] = useState<
    Record<string, boolean>
  >({});
  const [activeSwitchMap, setActiveSwitchMap] = useState<
    Record<string, string | null>
  >({});

  // Duplicate popover state
  const [duplicatingKey, setDuplicatingKey] = useState<{
    roomId: string;
    itemId: string;
    targetRoomId: string;
  } | null>(null);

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

  function toggleRoomExpanded(roomId: string) {
    setExpandedRooms((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  }

  function toggleBoardCollapsed(itemId: string) {
    setCollapsedBoards((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  }

  function expandAllRooms() {
    const next: Record<string, boolean> = {};
    for (const r of rooms) next[r.id] = true;
    setExpandedRooms(next);
    setCollapsedBoards({});
  }

  function collapseAllRooms() {
    setExpandedRooms({});
  }

  async function persistLayout(nextRooms: ElectricalRoom[], msg?: string) {
    setSaving(true);
    setStatusMsg(null);
    try {
      const updated = await patchHomeDb({ electricalLayout: nextRooms });
      onDbChange(updated);
      if (msg) {
        setStatusMsg(msg);
        setTimeout(() => setStatusMsg(null), 2800);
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

  // Live Auto-Calculated BOM Summary + Spares List (Includes ALL boards in UI dynamically, including Doubt boards!)
  const { stats, bom, sparesList } = useMemo(() => {
    let totalBoards = 0;
    let doubtCount = 0;

    const platesBySize: Record<string, number> = {};
    let totalNormalSockets = 0;
    let totalPowerSockets = 0;
    let totalNormalSwitches = 0;
    let totalPowerSwitches = 0;
    let totalRegulators = 0;
    let totalExplicitBlankers = 0;
    let totalAutoBlankers = 0;
    let totalPlates = 0;

    const spares: Array<{
      roomId: string;
      roomName: string;
      boardId: string;
      boardTitle: string;
      locationTag?: string;
      switchNumber: number;
      label: string;
      isDoubtBoard: boolean;
    }> = [];

    for (const r of rooms) {
      for (const it of r.items) {
        const isDoubt = it.highlight === "doubt";
        if (isDoubt) doubtCount++;

        if (it.kind === "board") {
          totalBoards++;

          // Track spare switches across all rooms
          for (const sw of it.switches || []) {
            if (isSwitchSpare(sw)) {
              spares.push({
                roomId: r.id,
                roomName: r.name,
                boardId: it.id,
                boardTitle: it.title,
                locationTag: it.locationTag,
                switchNumber: sw.number,
                label: sw.label,
                isDoubtBoard: isDoubt,
              });
            }
          }

          // Count every board dynamically (including Doubt boards)
          const plateKey = normalizePlateLabel(it.moduleSize);
          platesBySize[plateKey] = (platesBySize[plateKey] || 0) + 1;
          totalPlates++;

          const m = getBoardModuleMath(it);
          totalNormalSockets += m.normalSockets;
          totalPowerSockets += m.powerSockets;
          totalNormalSwitches += m.normalSwitches;
          totalPowerSwitches += m.powerSwitches;
          totalRegulators += m.regulators;
          totalExplicitBlankers += m.explicitBlankers;
          totalAutoBlankers += m.autoFillBlankers;
        }
      }
    }

    const sortedPlateEntries = Object.entries(platesBySize).sort((a, b) => {
      const na = parseModuleNumber(a[0]) || 999;
      const nb = parseModuleNumber(b[0]) || 999;
      return na - nb;
    });

    return {
      stats: {
        rooms: rooms.length,
        totalBoards,
        doubtCount,
        sparesCount: spares.length,
      },
      bom: {
        sortedPlateEntries,
        totalPlates,
        totalNormalSockets,
        totalPowerSockets,
        totalSockets: totalNormalSockets + totalPowerSockets,
        totalNormalSwitches,
        totalPowerSwitches,
        totalSwitches: totalNormalSwitches + totalPowerSwitches,
        totalRegulators,
        totalExplicitBlankers,
        totalAutoBlankers,
        totalBlankers: totalExplicitBlankers + totalAutoBlankers,
      },
      sparesList: spares,
    };
  }, [rooms]);

  // Filtered rooms & items
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms
      .filter((r) => selectedRoomId === "all" || r.id === selectedRoomId)
      .map((r) => {
        const items = r.items.filter((it) => {
          if (doubtOnly && it.highlight !== "doubt") return false;
          if (bomFilter) {
            if (it.kind !== "board") return false;
            if (bomFilter.type === "plate") {
              if (normalizePlateLabel(it.moduleSize) !== bomFilter.size) {
                return false;
              }
            } else {
              const m = getBoardModuleMath(it);
              if (bomFilter.kind === "normalSwitches" && m.normalSwitches <= 0)
                return false;
              if (bomFilter.kind === "powerSwitches" && m.powerSwitches <= 0)
                return false;
              if (bomFilter.kind === "normalSockets" && m.normalSockets <= 0)
                return false;
              if (bomFilter.kind === "powerSockets" && m.powerSockets <= 0)
                return false;
              if (bomFilter.kind === "regulators" && m.regulators <= 0)
                return false;
              if (bomFilter.kind === "blankers" && m.totalBlankers <= 0)
                return false;
            }
          }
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
            (it.blankers || 0) > 0 ? "blanker" : "",
            (it.powerSockets || 0) > 0 ? "16a power socket ac" : "",
            (it.powerSwitches || 0) > 0 ? "20a mcb ac switch" : "",
            ...(it.switches || []).map(
              (s) =>
                `switch ${s.number} ${s.label} ${isSwitchSpare(s) ? "spare" : ""}`,
            ),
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
      .filter(
        (r) => r.items.length > 0 || (!q && !doubtOnly && !bomFilter),
      );
  }, [rooms, selectedRoomId, searchQuery, doubtOnly, bomFilter]);

  // Upload helper for Room or Item
  async function uploadFilesToServer(files: FileList): Promise<string[]> {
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
    return uploadedUrls;
  }

  async function handleUploadPhotos(
    files: FileList | null,
    target:
      | { type: "room"; roomId: string }
      | { type: "item"; roomId: string; itemId: string },
  ) {
    if (!files || files.length === 0 || !isAdmin) return;
    const key =
      target.type === "room"
        ? `room-${target.roomId}`
        : `item-${target.roomId}-${target.itemId}`;
    setUploadingKey(key);
    try {
      const uploadedUrls = await uploadFilesToServer(files);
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
    target:
      | { type: "room"; roomId: string }
      | { type: "item"; roomId: string; itemId: string },
    photoUrl: string,
  ) {
    if (!isAdmin || !confirm("Remove this photo?")) return;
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
            ? {
                ...it,
                photos: (it.photos || []).filter((p) => p !== photoUrl),
              }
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
    setExpandedRooms((prev) => ({ ...prev, [newRoom.id]: true }));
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

  // Duplicate any board/item to same room OR any other room
  async function handleDuplicateItem(
    sourceRoomId: string,
    item: ElectricalItem,
    targetRoomId: string,
  ) {
    const targetRoom = rooms.find((r) => r.id === targetRoomId);
    if (!targetRoom) return;
    const now = Date.now();
    const copy: ElectricalItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: `elec-item-${now}`,
      itemNumber: String(targetRoom.items.length + 1),
      switches: (item.switches || []).map((sw, idx) => ({
        ...sw,
        id: `sw-${now}-${idx + 1}`,
      })),
    };

    const nextRooms = rooms.map((r) =>
      r.id === targetRoomId ? { ...r, items: [...r.items, copy] } : r,
    );

    await persistLayout(
      nextRooms,
      `Duplicated "${item.title}" into ${targetRoom.name}.`,
    );
    setDuplicatingKey(null);
    setExpandedRooms((prev) => ({ ...prev, [targetRoomId]: true }));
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
            powerSockets: 0,
            switchesCount: 2,
            powerSwitches: 0,
            regulators: 0,
            blankers: 0,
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
            highlight: "none",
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
      highlight: draft.highlight === "doubt" ? "doubt" : "none",
      switches:
        draft.kind === "board"
          ? (draft.switches || []).map((s, idx) => ({
              id: s.id,
              number: Number(s.number) || idx + 1,
              label: s.label.trim() || `Switch ${idx + 1}`,
              isSpare: Boolean(s.isSpare) || /\bspare\b/i.test(s.label || ""),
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
      itemId === "__new__" ? "Added new board/section." : "Board updated.",
    );
    setEditingItem(null);
  }

  async function handleDeleteItem(
    roomId: string,
    itemId: string,
    title: string,
  ) {
    if (!isAdmin || !confirm(`Delete "${title}"?`)) return;
    const nextRooms = rooms.map((r) =>
      r.id === roomId
        ? { ...r, items: r.items.filter((it) => it.id !== itemId) }
        : r,
    );
    await persistLayout(nextRooms, "Section deleted.");
  }

  return (
    <div className="space-y-4">
      {/* Top Banner + KPIs + Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <Zap className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Electrical Layout &amp; Procurement Tracker
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Live auto-tracked plates &amp; modules across all boards
                (Socket=2M, Switch=1M, Regulator=1M, Blanker=1M)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setAddingRoom((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Room
              </button>
            ) : (
              <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Switch to Admin to edit, duplicate or upload photos
              </span>
            )}
          </div>
        </div>

        {/* Summary KPI Strip (No Section Photos count; Clickable Spare Switches + BOM toggle) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
              Total Boards
            </div>
            <div className="text-base font-extrabold text-indigo-900">
              {stats.totalBoards}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBomSummary((v) => !v)}
            className={`text-left rounded-xl border px-3 py-2 transition cursor-pointer ${
              showBomSummary
                ? "border-emerald-400 bg-emerald-50 ring-1 ring-emerald-200"
                : "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50"
            }`}
          >
            <div className="text-[10px] font-bold uppercase text-emerald-700 flex items-center justify-between">
              <span>Plates Needed</span>
              <Package className="h-3 w-3" />
            </div>
            <div className="text-base font-extrabold text-emerald-900">
              {bom.totalPlates}
              <span className="text-[10px] font-semibold text-emerald-600 ml-1">
                {showBomSummary ? "Hide BOM" : "Show BOM"}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setShowSparesPanel((v) => !v)}
            className={`text-left rounded-xl border px-3 py-2 transition cursor-pointer ${
              showSparesPanel
                ? "border-sky-400 bg-sky-50 ring-1 ring-sky-200"
                : "border-sky-200 bg-sky-50/50 hover:bg-sky-50"
            }`}
          >
            <div className="text-[10px] font-bold uppercase text-sky-700 flex items-center justify-between">
              <span>Spare Switches</span>
              <Layers className="h-3 w-3" />
            </div>
            <div className="text-base font-extrabold text-sky-900">
              {stats.sparesCount}
              <span className="text-[10px] font-semibold text-sky-600 ml-1">
                {showSparesPanel ? "Hide" : "View all"}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDoubtOnly((v) => !v)}
            className={`text-left rounded-xl border px-3 py-2 transition cursor-pointer col-span-2 sm:col-span-1 ${
              doubtOnly
                ? "border-purple-500 bg-purple-100 ring-1 ring-purple-300"
                : "border-purple-200 bg-purple-50/60 hover:bg-purple-50"
            }`}
          >
            <div className="text-[10px] font-bold uppercase text-purple-700 flex items-center justify-between">
              <span>Doubt Boards</span>
              <HelpCircle className="h-3 w-3" />
            </div>
            <div className="text-base font-extrabold text-purple-800">
              {stats.doubtCount}
              <span className="text-[10px] font-semibold text-purple-600 ml-1">
                {doubtOnly ? "Filtered" : "Click to filter"}
              </span>
            </div>
          </button>
        </div>

        {/* Status banner */}
        {statusMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {statusMsg}
          </div>
        )}

        {/* Clickable Spare Switches Breakdown Drawer */}
        {showSparesPanel && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-sky-600" />
                Spare Switches Logged Across All Rooms ({sparesList.length})
              </div>
              <button
                type="button"
                onClick={() => setShowSparesPanel(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sparesList.length === 0 ? (
              <div className="text-xs text-slate-500">
                No spare switches logged yet. Mark any switch as &ldquo;Spare&rdquo; in
                the board editor to track it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {sparesList.map((sp, i) => (
                  <div
                    key={`${sp.boardId}-${sp.switchNumber}-${i}`}
                    className="rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {sp.roomName} → {sp.boardTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {sp.locationTag ? `${sp.locationTag} • ` : ""}
                        <span className="font-semibold text-sky-800">
                          S{sp.switchNumber}: {sp.label}
                        </span>
                      </div>
                    </div>
                    {sp.isDoubtBoard && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-bold shrink-0">
                        DOUBT
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Live Auto-Calculated Material & Shopping Summary (BOM) */}
        {showBomSummary && (
          <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 via-white to-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-emerald-600" />
                  Auto-Tracked Electrical Shopping List (BOM)
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Concealed GI/metal boxes are already installed in walls — you
                  only need <strong>Cover Plates (with frame)</strong> +{" "}
                  <strong>Modular Inserts</strong>. Click any plate or module
                  below to filter those boards.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBrandGuide((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-[11px] font-semibold hover:bg-emerald-50 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                {showBrandGuide ? "Hide Brand Guide" : "Recommended Brands"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Cover Plates by Module Size */}
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Cover Plates + Inner Frames
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700">
                    Total: {bom.totalPlates} Plates
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {bom.sortedPlateEntries.map(([size, count]) => {
                    const isActive =
                      bomFilter?.type === "plate" && bomFilter.size === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() =>
                          toggleBomFilter({ type: "plate", size })
                        }
                        title={`Click to view only ${size} boards`}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition cursor-pointer ${
                          isActive
                            ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 shadow-xs"
                            : "border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40"
                        }`}
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            isActive
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-800 text-white"
                          }`}
                        >
                          {size}
                        </span>
                        <span className="font-bold text-slate-900">
                          × {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Note: <strong>1M Cover Plates</strong> screw onto the same
                  standard 3&quot;×3&quot; wall box with a centered single slot
                  (1× 1M blanker for Cable/Wi-Fi, or 1× 1M 20A/25A switch for AC
                  with 0 blankers).
                </p>
              </div>

              {/* Modular Inserts Breakdown */}
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Modular Inserts Required
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    Sock=2M • Sw/Reg/Blank=1M
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "normalSwitches",
                        label: "6A/10A Switches (1M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "normalSwitches"
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-slate-50 hover:border-indigo-300"
                    }`}
                  >
                    <div className="text-[10px] text-slate-500 font-semibold">
                      6A/10A Switches (1M)
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {bom.totalNormalSwitches}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "powerSwitches",
                        label: "20A/MCB Switches (1M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "powerSwitches"
                        ? "border-orange-500 bg-orange-100 ring-2 ring-orange-200"
                        : "border-orange-200 bg-orange-50/50 hover:border-orange-400"
                    }`}
                  >
                    <div className="text-[10px] text-orange-700 font-semibold">
                      20A/MCB Switches (1M)
                    </div>
                    <div className="text-sm font-extrabold text-orange-900">
                      {bom.totalPowerSwitches}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "normalSockets",
                        label: "6A Sockets (2M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "normalSockets"
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-slate-50 hover:border-indigo-300"
                    }`}
                  >
                    <div className="text-[10px] text-slate-500 font-semibold">
                      6A Sockets (2M)
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {bom.totalNormalSockets}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "powerSockets",
                        label: "16A Power Sockets (2M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "powerSockets"
                        ? "border-orange-500 bg-orange-100 ring-2 ring-orange-200"
                        : "border-orange-200 bg-orange-50/50 hover:border-orange-400"
                    }`}
                  >
                    <div className="text-[10px] text-orange-700 font-semibold">
                      16A Power Sockets (2M)
                    </div>
                    <div className="text-sm font-extrabold text-orange-900">
                      {bom.totalPowerSockets}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "regulators",
                        label: "Fan Regulators (1M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "regulators"
                        ? "border-sky-500 bg-sky-100 ring-2 ring-sky-200"
                        : "border-sky-200 bg-sky-50/50 hover:border-sky-400"
                    }`}
                  >
                    <div className="text-[10px] text-sky-700 font-semibold">
                      Fan Regulators (1M)
                    </div>
                    <div className="text-sm font-extrabold text-sky-900">
                      {bom.totalRegulators}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBomFilter({
                        type: "module",
                        kind: "blankers",
                        label: "Blankers / Dummy (1M)",
                      })
                    }
                    className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                      bomFilter?.type === "module" &&
                      bomFilter.kind === "blankers"
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-slate-50 hover:border-indigo-300"
                    }`}
                  >
                    <div className="text-[10px] text-slate-500 font-semibold">
                      Blankers / Dummy (1M)
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {bom.totalBlankers}
                      {bom.totalAutoBlankers > 0 && (
                        <span className="text-[10px] font-normal text-slate-500 ml-1">
                          ({bom.totalExplicitBlankers}+{bom.totalAutoBlankers})
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Recommended Brands & Metal Box Compatibility Note */}
            {showBrandGuide && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2.5">
                <div className="flex items-start gap-2 text-xs text-indigo-950">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Important Fit Tip (Existing Metal Boxes):</strong>{" "}
                    Your walls already have concealed black GI/metal boxes (old
                    North-West plates). Most modern modular brands share
                    standard screw-hole spacing,{" "}
                    <strong>
                      ask your electrician to test-fit 1 sample 2M &amp; 8M
                      plate
                    </strong>{" "}
                    on your wall boxes before buying the full lot!
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {BRAND_GUIDE.map((b) => (
                    <div
                      key={b.brand}
                      className="rounded-lg border border-indigo-100 bg-white p-2.5 text-xs"
                    >
                      <div className="font-bold text-slate-900">{b.brand}</div>
                      <div className="text-[10px] font-semibold text-indigo-600 mt-0.5">
                        {b.tier}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        {b.notes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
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

        {/* Room Filter Pills + Search + Doubt Toggle + Expand/Collapse All */}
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
                placeholder="Search AC, blanker, TV, 8M..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={doubtOnly}
                onChange={(e) => setDoubtOnly(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500"
              />
              Doubt Only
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

      {/* Active BOM Filter Banner + Anchor */}
      <div ref={roomsAnchorRef} className="scroll-mt-4">
        {bomFilter && (
          <div className="rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-950">
            <div className="flex items-center gap-2 font-semibold">
              <Package className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>
                Filtered by{" "}
                <strong>
                  {bomFilter.type === "plate"
                    ? `${bomFilter.size} Cover Plate`
                    : bomFilter.label}
                </strong>{" "}
                (
                {filteredRooms.reduce((acc, r) => acc + r.items.length, 0)}{" "}
                matching boards across {filteredRooms.length} room
                {filteredRooms.length === 1 ? "" : "s"})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBomFilter(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-800 font-bold hover:bg-indigo-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Clear Filter
            </button>
          </div>
        )}
      </div>

      {/* Room Sections */}
      {filteredRooms.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No switchboards or notes match your current filter.
        </div>
      ) : (
        filteredRooms.map((room) => {
          const isUploadingRoom = uploadingKey === `room-${room.id}`;
          const hasActiveFilter =
            Boolean(searchQuery.trim()) || doubtOnly || Boolean(bomFilter);
          const isExpanded = hasActiveFilter || Boolean(expandedRooms[room.id]);
          const roomDoubts = room.items.filter(
            (it) => it.highlight === "doubt",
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
                      {room.items.length} boards
                    </span>
                    {roomDoubts > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                        {roomDoubts} Doubt
                      </span>
                    )}
                  </button>
                )}

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-1.5">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add Note
                    </button>
                    <label
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                      title="Upload general photo for the whole room"
                    >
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
                        Room Photos:
                      </span>
                      {room.photos!.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative shrink-0 group"
                        >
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
                              className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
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
                          onUploadPhotos={uploadFilesToServer}
                          onOpenLightbox={onOpenLightbox}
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
                              onUploadPhotos={uploadFilesToServer}
                              onOpenLightbox={onOpenLightbox}
                              onCancel={() => setEditingItem(null)}
                              onSave={() => void handleSaveItem()}
                            />
                          </div>
                        );
                      }

                      const isDoubt = item.highlight === "doubt";
                      const isBoardCollapsed = Boolean(
                        collapsedBoards[item.id],
                      );
                      const isUploadingThis =
                        uploadingKey === `item-${room.id}-${item.id}`;
                      const activeSwId = activeSwitchMap[item.id] || null;
                      const isDuplicatingThis =
                        duplicatingKey?.roomId === room.id &&
                        duplicatingKey?.itemId === item.id;

                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                            isDoubt
                              ? "border-purple-300 bg-purple-50/35 shadow-sm"
                              : "border-slate-200 bg-white shadow-sm"
                          }`}
                        >
                          <div className="space-y-3">
                            {/* Card Header (with individual board collapse toggle) */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => toggleBoardCollapsed(item.id)}
                                  className="h-6 w-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
                                  title={
                                    isBoardCollapsed
                                      ? "Expand board"
                                      : "Collapse board"
                                  }
                                >
                                  {isBoardCollapsed ? (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                {item.itemNumber && (
                                  <span
                                    className={`h-6 min-w-[24px] px-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 ${
                                      isDoubt
                                        ? "bg-purple-600 text-white"
                                        : "bg-slate-800 text-white"
                                    }`}
                                  >
                                    {item.itemNumber}
                                  </span>
                                )}
                                <div
                                  className="min-w-0 flex-1 cursor-pointer"
                                  onClick={() => toggleBoardCollapsed(item.id)}
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {isMainBoardItem(item) && (
                                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-emerald-600 text-white">
                                        Main Board
                                      </span>
                                    )}
                                    {isDoubt && (
                                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-purple-600 text-white">
                                        <HelpCircle className="h-3 w-3" />
                                        Doubt
                                      </span>
                                    )}
                                    <h5
                                      className={`text-sm font-bold leading-snug ${
                                        isDoubt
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
                                    {isBoardCollapsed && item.moduleSize && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold">
                                        {normalizePlateLabel(item.moduleSize)}
                                      </span>
                                    )}
                                  </div>
                                  {!isBoardCollapsed && item.heightNote && (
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
                                    title="Upload photo for this board"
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
                                        void handleUploadPhotos(
                                          e.target.files,
                                          {
                                            type: "item",
                                            roomId: room.id,
                                            itemId: item.id,
                                          },
                                        );
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDuplicatingKey(
                                        isDuplicatingThis
                                          ? null
                                          : {
                                              roomId: room.id,
                                              itemId: item.id,
                                              targetRoomId: room.id,
                                            },
                                      )
                                    }
                                    className={`p-1.5 rounded-lg border cursor-pointer ${
                                      isDuplicatingThis
                                        ? "bg-indigo-600 border-indigo-600 text-white"
                                        : "bg-white border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300"
                                    }`}
                                    title="Duplicate board to same or another room"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCollapsedBoards((prev) => ({
                                        ...prev,
                                        [item.id]: false,
                                      }));
                                      setEditingItem({
                                        roomId: room.id,
                                        itemId: item.id,
                                        draft: JSON.parse(JSON.stringify(item)),
                                      });
                                    }}
                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                                    title="Edit board"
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
                                    title="Delete board"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Inline Duplicate Picker */}
                            {isAdmin && isDuplicatingThis && (
                              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                                  <span className="font-bold text-indigo-900 shrink-0">
                                    Copy to:
                                  </span>
                                  <select
                                    value={duplicatingKey.targetRoomId}
                                    onChange={(e) =>
                                      setDuplicatingKey({
                                        ...duplicatingKey,
                                        targetRoomId: e.target.value,
                                      })
                                    }
                                    className="flex-1 rounded-lg border border-indigo-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                                  >
                                    {rooms.map((targetRm) => (
                                      <option
                                        key={targetRm.id}
                                        value={targetRm.id}
                                      >
                                        {targetRm.name}
                                        {targetRm.id === room.id
                                          ? " (Same Room)"
                                          : ""}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDuplicatingKey(null)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() =>
                                      void handleDuplicateItem(
                                        room.id,
                                        item,
                                        duplicatingKey.targetRoomId,
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Duplicate
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Collapsible Board Body */}
                            {!isBoardCollapsed && (
                              <>
                                {/* Note / Instruction Banner */}
                                {item.instructionText && (
                                  <div
                                    className={`rounded-xl px-3 py-2 text-xs font-medium flex items-start gap-2 ${
                                      isDoubt
                                        ? "bg-purple-100/90 border border-purple-300 text-purple-900"
                                        : "bg-slate-100/90 border border-slate-200 text-slate-700"
                                    }`}
                                  >
                                    {isDoubt ? (
                                      <HelpCircle className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                                    ) : (
                                      <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                                    )}
                                    <span>{item.instructionText}</span>
                                  </div>
                                )}

                                {/* Visual Switchboard Plate */}
                                {item.kind === "board" && (
                                  <>
                                    <VisualSwitchboardPlate
                                      item={item}
                                      activeSwitchId={activeSwId}
                                      onToggleSwitch={(swId) =>
                                        setActiveSwitchMap((prev) => ({
                                          ...prev,
                                          [item.id]:
                                            prev[item.id] === swId
                                              ? null
                                              : swId,
                                        }))
                                      }
                                    />

                                    {/* Switch Mapping Legend */}
                                    {(item.switches || []).length > 0 && (
                                      <div className="space-y-1">
                                        {(item.switches || []).map((sw) => {
                                          const swSpare = isSwitchSpare(sw);
                                          const isSelected =
                                            activeSwId === sw.id;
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
                                              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                                                isSelected
                                                  ? "bg-indigo-50 border border-indigo-300 text-indigo-900 font-semibold"
                                                  : "bg-slate-50/80 border border-slate-100 text-slate-700 hover:bg-slate-100"
                                              }`}
                                            >
                                              <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                                                    isSelected
                                                      ? "bg-indigo-600 text-white"
                                                      : "bg-slate-200 text-slate-800"
                                                  }`}
                                                >
                                                  S{sw.number}
                                                </span>
                                                <span className="leading-snug truncate">
                                                  {sw.label}
                                                </span>
                                              </div>
                                              {swSpare && (
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-sky-100 text-sky-800 border border-sky-200 shrink-0">
                                                  Spare
                                                </span>
                                              )}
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
                                          {(item.regulators || 0) > 1
                                            ? "s"
                                            : ""}{" "}
                                          (1M each)
                                        </span>
                                      </div>
                                    )}
                                  </>
                                )}

                                {/* Individual Board Uploaded Photos */}
                                {(item.photos || []).length > 0 && (
                                  <div className="pt-2.5 border-t border-slate-200/70">
                                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                                      <ImageIcon className="h-3 w-3" />
                                      Board Photos ({item.photos!.length})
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
                              </>
                            )}
                          </div>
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
          Click any room or board header to collapse/expand. Use the{" "}
          <strong>Duplicate</strong> button to copy any board into the same or
          another room.
        </span>
        <span className="inline-flex items-center gap-1 text-purple-700 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600 inline-block" />
          Purple = Doubt (needs confirmation; included in live BOM totals)
        </span>
      </div>
    </div>
  );
}

/** Admin Inline Form for Creating or Editing a Board / Note (with Direct Board Photo Upload!) */
function ItemEditorForm({
  draft,
  isNew,
  saving,
  onChange,
  onUploadPhotos,
  onOpenLightbox,
  onCancel,
  onSave,
}: {
  draft: ElectricalItem;
  isNew: boolean;
  saving: boolean;
  onChange: (next: ElectricalItem) => void;
  onUploadPhotos: (files: FileList) => Promise<string[]>;
  onOpenLightbox: (url: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const switches = draft.switches || [];
  const photos = draft.photos || [];
  const [uploadingFormPhotos, setUploadingFormPhotos] = useState(false);

  const math = getBoardModuleMath(draft);

  function updateSwitch(idx: number, patch: Partial<ElectricalSwitch>) {
    const next = switches.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({
      ...draft,
      switches: next,
      switchesCount:
        (draft.powerSwitches || 0) > 0 && (draft.switchesCount || 0) === 0
          ? 0
          : next.length,
    });
  }

  function addSwitch() {
    const nextNum = switches.length + 1;
    const next: ElectricalSwitch[] = [
      ...switches,
      {
        id: `sw-${Date.now()}-${nextNum}`,
        number: nextNum,
        label: "",
        isSpare: false,
      },
    ];
    onChange({ ...draft, switches: next, switchesCount: next.length });
  }

  function removeSwitch(idx: number) {
    const next = switches.filter((_, i) => i !== idx);
    onChange({ ...draft, switches: next, switchesCount: next.length });
  }

  async function handleFormPhotoUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingFormPhotos(true);
    try {
      const urls = await onUploadPhotos(files);
      onChange({ ...draft, photos: [...photos, ...urls] });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploadingFormPhotos(false);
    }
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-sm text-indigo-900">
          {isNew ? "Add New Board / Note" : `Edit: ${draft.title}`}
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
            <option value="board">Switchboard / Plate</option>
            <option value="instruction">Electrician Instruction</option>
            <option value="note">Important Note</option>
          </select>
        </div>

        <div>
          <label className="font-semibold text-slate-600">Item # / Tag</label>
          <input
            value={draft.itemNumber || ""}
            onChange={(e) => onChange({ ...draft, itemNumber: e.target.value })}
            placeholder="e.g. 1, 2, AC"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div className="col-span-2">
          <label className="font-semibold text-slate-600">Title *</label>
          <input
            value={draft.title}
            onChange={(e) => onChange({ ...draft, title: e.target.value })}
            placeholder="e.g. Board (2 Sockets, 4 Switches) or Cable Board"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-600">Location Tag</label>
          <input
            value={draft.locationTag || ""}
            onChange={(e) =>
              onChange({ ...draft, locationTag: e.target.value })
            }
            placeholder="e.g. main, wifi, TV, ac"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-600">Status / Color</label>
          <select
            value={draft.highlight === "doubt" ? "doubt" : "none"}
            onChange={(e) =>
              onChange({
                ...draft,
                highlight: e.target.value as "none" | "doubt",
              })
            }
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="none">Normal</option>
            <option value="doubt">Doubt (Purple — Needs Confirmation)</option>
          </select>
        </div>

        {draft.kind === "board" && (
          <>
            <div>
              <label className="font-semibold text-slate-600">
                Plate Size (e.g. 2M, 8M)
              </label>
              <input
                value={draft.moduleSize || ""}
                onChange={(e) =>
                  onChange({ ...draft, moduleSize: e.target.value })
                }
                placeholder="1M, 2M, 3M, 4M, 6M, 8M, 12M"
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

            <div>
              <label className="font-semibold text-slate-600">
                6A Sockets (2M ea)
              </label>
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
              <label className="font-semibold text-orange-700">
                16A Power Sockets (2M)
              </label>
              <input
                type="number"
                min={0}
                value={draft.powerSockets ?? 0}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    powerSockets: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-orange-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">
                6A Switches (1M ea)
              </label>
              <input
                type="number"
                min={0}
                value={draft.switchesCount ?? 0}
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
              <label className="font-semibold text-orange-700">
                20A/MCB Switches (1M)
              </label>
              <input
                type="number"
                min={0}
                value={draft.powerSwitches ?? 0}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    powerSwitches: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-orange-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-sky-700">
                Fan Regulators (1M)
              </label>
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
                className="w-full mt-0.5 rounded-lg border border-sky-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600">
                Blankers / Dummy (1M)
              </label>
              <input
                type="number"
                min={0}
                value={draft.blankers ?? 0}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    blankers: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>

            <div className="col-span-2 flex items-end">
              <div
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${
                  math.overflowModules > 0
                    ? "border-rose-300 bg-rose-50 text-rose-700 font-bold"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                Auto-calc: <strong>{math.usedModules}M</strong> used
                {math.plateModules > 0 ? ` / ${math.plateModules}M plate` : ""}
                {math.autoFillBlankers > 0
                  ? ` (+${math.autoFillBlankers} auto-blanker)`
                  : ""}
              </div>
            </div>
          </>
        )}

        <div className="col-span-2 sm:col-span-4">
          <label className="font-semibold text-slate-600">
            Notes / Electrician Instructions
          </label>
          <input
            value={draft.instructionText || ""}
            onChange={(e) =>
              onChange({ ...draft, instructionText: e.target.value })
            }
            placeholder="e.g. 2M plate + 2 blankers for future use"
            className="w-full mt-0.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>
      </div>

      {/* Direct Board Photo Upload inside Add / Edit Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-slate-700 flex items-center gap-1.5">
            <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
            Board Photos ({photos.length})
          </span>
          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold cursor-pointer">
            {uploadingFormPhotos ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Upload className="h-3 w-3" />
            )}
            {uploadingFormPhotos ? "Uploading..." : "Upload Board Photo(s)"}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploadingFormPhotos}
              className="hidden"
              onChange={(e) => {
                void handleFormPhotoUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {photos.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photos.map((url, idx) => (
              <div key={`${url}-${idx}`} className="relative">
                <img
                  src={url}
                  alt={`Board upload ${idx + 1}`}
                  onClick={() => onOpenLightbox(url)}
                  className="h-14 w-14 object-cover rounded-lg border border-slate-300 cursor-zoom-in"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      photos: photos.filter((p) => p !== url),
                    })
                  }
                  className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                  title="Remove photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dynamic Switches Editor */}
      {draft.kind === "board" && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">
              Individual Switch Labels ({switches.length})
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
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 px-2 py-1 rounded-lg bg-sky-50 border border-sky-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSwitchSpare(sw)}
                    onChange={(e) =>
                      updateSwitch(idx, { isSpare: e.target.checked })
                    }
                    className="rounded text-sky-600"
                  />
                  Spare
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
          disabled={saving || uploadingFormPhotos || !draft.title.trim()}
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

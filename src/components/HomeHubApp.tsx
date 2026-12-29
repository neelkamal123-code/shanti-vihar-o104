"use client";

import { useEffect, useState } from "react";
import {
  Home,
  Building,
  Flame,
  Zap,
  Ruler,
  Image as ImageIcon,
  KeyRound,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Users,
  Lock,
  Menu,
  X,
  Loader2,
  AlertCircle,
  HeartHandshake,
  RefreshCw,
  Copy,
  Check,
  Globe,
  Key,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Share2,
  Download,
  Car,
  Search,
  Pencil,
} from "lucide-react";
import type { HomeDb, MediaCategory, UserRole } from "@/lib/types";
import { AuthGate } from "./AuthGate";
import {
  AdminSectionEditorModal,
  type EditableSection,
} from "./AdminSectionEditorModal";
import { HouseSummaryTab } from "./HouseSummaryTab";
import { House102Tab } from "./House102Tab";
import { GasTab } from "./GasTab";
import { AppliancesTab } from "./AppliancesTab";
import { WagonRTab } from "./WagonRTab";
import { AiStudioTab } from "./AiStudioTab";
import { MediaGalleryTab } from "./MediaGalleryTab";
import { VaultTab } from "./VaultTab";
import { SectionAdminPanel } from "./SectionAdminPanel";

type TabId =
  | "house"
  | "house102"
  | "gas"
  | "electricity"
  | "appliances"
  | "wagonr"
  | "media"
  | "vault"
  | "ai";

export function HomeHubApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [db, setDb] = useState<HomeDb | null>(null);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("house");
  const [mediaInitialCat, setMediaInitialCat] = useState<MediaCategory | "all">(
    "o104",
  );
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [editingSection, setEditingSection] = useState<EditableSection | null>(
    null,
  );
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [shareMsg, setShareMsg] = useState("");

  function openLightbox(url: string) {
    setZoom(1);
    setShareMsg("");
    setLightboxUrl(url);
  }

  async function handleShareImage() {
    if (!lightboxUrl || role !== "admin") return;
    const fullUrl = lightboxUrl.startsWith("http")
      ? lightboxUrl
      : `${window.location.origin}${lightboxUrl}`;
    try {
      if (navigator.share) {
        try {
          const res = await fetch(fullUrl, { cache: "force-cache" });
          const blob = await res.blob();
          const filename =
            lightboxUrl.split("/").pop()?.split("?")[0] || "image.jpg";
          const file = new File([blob], filename, {
            type: blob.type || "image/jpeg",
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "Shanti Vihar O-104 Photo", files: [file] });
            return;
          }
        } catch {
          // Fallback to URL share
        }
        await navigator.share({ title: "Shanti Vihar O-104 Photo", url: fullUrl });
      } else {
        await navigator.clipboard.writeText(fullUrl);
        setShareMsg("Link copied!");
        setTimeout(() => setShareMsg(""), 2000);
      }
    } catch {
      // User cancelled share sheet
    }
  }

  const [showAdminSwitch, setShowAdminSwitch] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [switchError, setSwitchError] = useState("");
  const [switching, setSwitching] = useState(false);

  async function loadHomeDb() {
    setLoadError("");
    try {
      const res = await fetch("/api/home", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401) {
        setRole(null);
        setDb(null);
        return;
      }
      if (!res.ok) {
        setLoadError("Could not load home data. Please retry.");
        return;
      }
      const data = (await res.json()) as HomeDb;
      setDb(data);
    } catch {
      setLoadError("Network error while loading home data.");
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/auth/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = (await res.json()) as {
          authenticated: boolean;
          role: UserRole | null;
          db?: HomeDb | null;
        };
        if (data.authenticated && data.role) {
          setRole(data.role);
          if (data.db) {
            setDb(data.db);
          } else {
            await loadHomeDb();
          }
        }
      } catch {
        // Fallback to auth gate
      } finally {
        setAuthChecked(true);
      }
    }
    init();
  }, []);

  async function handleAuthenticated(
    newRole: UserRole,
    initialDb: HomeDb | null,
  ) {
    setRole(newRole);
    if (initialDb) {
      setDb(initialDb);
    } else {
      await loadHomeDb();
    }
  }

  async function handleSwitchToAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSwitching(true);
    setSwitchError("");
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ targetRole: "admin", password: adminPassword }),
      });
      const data = (await res.json()) as {
        role?: UserRole;
        db?: HomeDb;
        error?: string;
      };
      if (!res.ok || data.role !== "admin") {
        setSwitchError(data.error || "Incorrect Admin password.");
      } else {
        setRole("admin");
        if (data.db) setDb(data.db);
        setAdminPassword("");
        setShowAdminSwitch(false);
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleSwitchToFamily() {
    const res = await fetch("/api/auth/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ targetRole: "family" }),
    });
    if (res.ok) {
      const data = (await res.json()) as { db?: HomeDb };
      setRole("family");
      if (data.db) setDb(data.db);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    setRole(null);
    setDb(null);
    setLoadError("");
  }

  function handleCopyAddress() {
    if (!db) return;
    navigator.clipboard.writeText(db.homeInfo.copyAddress);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1800);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!role) {
    return <AuthGate onAuthenticated={handleAuthenticated} />;
  }

  if (!db) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-4 p-4">
        {loadError ? (
          <>
            <div className="flex items-center gap-2 text-rose-600 text-sm font-medium">
              <AlertCircle className="h-5 w-5" />
              <span>{loadError}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={loadHomeDb}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Back to Login
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            Loading Tower O-104 Home Hub...
          </div>
        )}
      </div>
    );
  }

  const navItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "house", label: "House O-104 Summary", icon: Building },
    { id: "house102", label: "House O-102 Summary", icon: Key },
    { id: "gas", label: "Gas Connection (HCG)", icon: Flame },
    { id: "appliances", label: "Appliances & Sizes", icon: Ruler },
    { id: "wagonr", label: "Car — WagonR", icon: Car },
    { id: "electricity", label: "Electricity Meter", icon: Zap },
    { id: "media", label: "Media & Proofs", icon: ImageIcon },
    { id: "vault", label: "Credential Vault", icon: KeyRound },
    { id: "ai", label: "Gemini AI Studio", icon: Sparkles },
  ];

  const isAdmin = role === "admin";

  const globalResults = (() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: {
      id: string;
      section: string;
      title: string;
      subtitle: string;
      tab: TabId;
      imageUrl?: string;
    }[] = [];

    // House O-104 neighbours & summary
    for (const nb of db.houseSummary.neighbours) {
      if (
        nb.name.toLowerCase().includes(q) ||
        nb.flat.toLowerCase().includes(q) ||
        (nb.notes || "").toLowerCase().includes(q)
      ) {
        hits.push({
          id: `nb-${nb.id}`,
          section: "House O-104",
          title: `${nb.name} (${nb.flat})`,
          subtitle: nb.notes || "Known Neighbour",
          tab: "house",
        });
      }
    }
    if (
      "gym vihara fitness 280 wifi parking 864 tw113 maintenance 3100 liberty".includes(
        q,
      ) ||
      db.houseSummary.viharaClubWifi.toLowerCase().includes(q) ||
      db.houseSummary.gym.passId.toLowerCase().includes(q)
    ) {
      hits.push({
        id: "house-meta",
        section: "House O-104",
        title: "O-104 Area, Parking, Wi-Fi & Vihara Gym",
        subtitle: `Car ${db.houseSummary.carParking} • TW ${db.houseSummary.twoWheelerParking} • Gym ${db.houseSummary.gym.passId}`,
        tab: "house",
      });
    }

    // House O-102
    if (
      db.house102Summary.payTo.toLowerCase().includes(q) ||
      db.house102Summary.monthlyRent.toLowerCase().includes(q) ||
      db.house102Summary.notes.toLowerCase().includes(q) ||
      "102 rent sonia dagar october".includes(q)
    ) {
      hits.push({
        id: "house-102",
        section: "House O-102",
        title: `O-102 Rent (${db.house102Summary.monthlyRent}) — ${db.house102Summary.payTo}`,
        subtitle: `${db.house102Summary.shiftedDate} • ${db.house102Summary.paymentWindow}`,
        tab: "house102",
      });
    }

    // Gas events
    for (const ev of db.gasEvents) {
      if (
        ev.title.toLowerCase().includes(q) ||
        ev.notes.toLowerCase().includes(q) ||
        (ev.utrnCode || "").toLowerCase().includes(q) ||
        (ev.invoiceNo || "").toLowerCase().includes(q) ||
        ev.date.includes(q)
      ) {
        hits.push({
          id: `gas-${ev.id}`,
          section: "Gas (HCG)",
          title: ev.title,
          subtitle: `${ev.date}${ev.amount != null ? ` • ₹${ev.amount}` : ""}`,
          tab: "gas",
        });
      }
    }

    // Measurements & Appliances
    for (const m of db.measurements) {
      if (
        m.label.toLowerCase().includes(q) ||
        m.dimensions.toLowerCase().includes(q) ||
        (m.notes || "").toLowerCase().includes(q)
      ) {
        hits.push({
          id: `m-${m.id}`,
          section: "Appliances & Sizes",
          title: m.label,
          subtitle: m.dimensions,
          tab: "appliances",
        });
      }
    }
    for (const ap of db.appliancePurchases) {
      if (
        ap.brand.toLowerCase().includes(q) ||
        ap.model.toLowerCase().includes(q) ||
        ap.specs.toLowerCase().includes(q) ||
        ap.notes.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `ap-${ap.id}`,
          section: "Appliances & Sizes",
          title: `${ap.brand} ${ap.model} (×${ap.quantity})`,
          subtitle: `₹${ap.grandTotal.toLocaleString("en-IN")} + ₹${ap.installationTotal.toLocaleString("en-IN")} install`,
          tab: "appliances",
        });
      }
    }

    // WagonR
    if (
      db.wagonR.regNo.toLowerCase().includes(q) ||
      db.wagonR.chassisNo.toLowerCase().includes(q) ||
      db.wagonR.engineNo.toLowerCase().includes(q) ||
      "wagonr car bosch amaron apollo".includes(q)
    ) {
      hits.push({
        id: "wr-main",
        section: "Car — WagonR",
        title: `WagonR (${db.wagonR.regNo})`,
        subtitle: `Bosch #${db.wagonR.boschMembershipNo} • RC upto ${db.wagonR.rcValidUpto}`,
        tab: "wagonr",
      });
    }
    for (const ev of db.wagonR.timeline) {
      if (
        ev.title.toLowerCase().includes(q) ||
        ev.details.toLowerCase().includes(q) ||
        ev.displayDate.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `wr-${ev.id}`,
          section: "Car — WagonR",
          title: ev.title,
          subtitle: `${ev.displayDate}${ev.amount ? ` • ${ev.amount}` : ""}`,
          tab: "wagonr",
        });
      }
    }

    // Media & Proofs
    for (const m of db.mediaItems) {
      if (
        m.title.toLowerCase().includes(q) ||
        (m.notes || "").toLowerCase().includes(q) ||
        (m.roomTag || "").toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `med-${m.id}`,
          section: "Media & Proofs",
          title: m.title,
          subtitle: `${m.date} • ${m.category.toUpperCase()}`,
          tab: "media",
          imageUrl: m.mimeType === "application/pdf" ? undefined : m.url,
        });
      }
    }

    // Section entries
    for (const se of db.sectionEntries) {
      if (
        se.title.toLowerCase().includes(q) ||
        se.notes.toLowerCase().includes(q) ||
        se.date.includes(q)
      ) {
        const targetTab: TabId =
          se.section === "house104"
            ? "house"
            : se.section === "house102"
              ? "house102"
              : se.section === "gas"
                ? "gas"
                : se.section === "appliances"
                  ? "appliances"
                  : se.section === "wagonr"
                    ? "wagonr"
                    : "electricity";
        hits.push({
          id: `se-${se.id}`,
          section: se.section.toUpperCase(),
          title: se.title,
          subtitle: se.date,
          tab: targetTab,
        });
      }
    }

    return hits.slice(0, 12);
  })();

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 shrink-0 border-r border-slate-200 bg-white flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand + Copy Address Button */}
        <div className="p-4 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <Home className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                  {db.homeInfo.tower}, Flat {db.homeInfo.flat}
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  {db.homeInfo.society} • {db.homeInfo.sector}
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={handleCopyAddress}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/40 px-2.5 py-1.5 text-[11px] text-slate-600 transition cursor-pointer"
            title={db.homeInfo.copyAddress}
          >
            <span className="truncate font-medium">
              {copiedAddr ? "Address Copied!" : "Copy Full O-104 Address"}
            </span>
            {copiedAddr ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            )}
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Home Utilities &amp; Tools
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${active ? "text-emerald-600" : "text-slate-400"}`}
                  />
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Separate Apps Section */}
        <div className="p-3 border-t border-slate-200 space-y-2 bg-slate-50/70">
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Separate Apps
          </div>

          <a
            href={db.homeInfo.biodataAppUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100/70 px-3 py-2 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <HeartHandshake className="h-4 w-4 text-pink-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-pink-900 truncate">
                  Punia Biodata Tracker
                </div>
                <div className="text-[10px] text-pink-700/80 truncate">
                  punia-biodata-tracker.netlify.app
                </div>
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-pink-600 shrink-0" />
          </a>

          <a
            href={db.homeInfo.portfolioAppUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100/70 px-3 py-2 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Globe className="h-4 w-4 text-indigo-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-indigo-900 truncate">
                  Neel Kamal Portfolio
                </div>
                <div className="text-[10px] text-indigo-700/80 truncate">
                  neelkamalpunia.netlify.app
                </div>
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
          </a>

          <div className="px-2 pt-0.5 text-[10px] text-slate-500">
            Towers: {db.homeInfo.towersRange} • {db.homeInfo.city} (
            {db.homeInfo.pinCode})
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xl px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 active:bg-slate-100 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="sm:hidden text-xs font-bold text-slate-900 truncate">
                O-104 • Shanti Vihar
              </div>
              <span className="hidden sm:block text-xs font-medium text-slate-500 truncate">
                {db.homeInfo.society}, {db.homeInfo.sector}, {db.homeInfo.city}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => {
                setGlobalQuery("");
                setGlobalSearchOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs text-slate-600 cursor-pointer"
              title="Search across entire app"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search app...</span>
            </button>

            {isAdmin &&
              (activeTab === "house" ||
                activeTab === "house102" ||
                activeTab === "gas" ||
                activeTab === "appliances" ||
                activeTab === "wagonr") && (
                <button
                  onClick={() =>
                    setEditingSection(
                      activeTab === "house" ? "house104" : activeTab,
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-[11px] sm:text-xs font-semibold text-indigo-800 cursor-pointer whitespace-nowrap"
                  title="Edit any details in this tab (Admin only)"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit Tab</span>
                </button>
              )}

            {/* Role Indicator */}
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border whitespace-nowrap ${
                isAdmin
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>Admin</span>
                  <span className="hidden sm:inline">Mode</span>
                </>
              ) : (
                <>
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Family</span>
                  <span className="hidden sm:inline">Mode</span>
                </>
              )}
            </div>

            {isAdmin ? (
              <button
                onClick={handleSwitchToFamily}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                Family
              </button>
            ) : (
              <button
                onClick={() => {
                  setSwitchError("");
                  setAdminPassword("");
                  setShowAdminSwitch(true);
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[11px] sm:text-xs font-semibold text-amber-800 cursor-pointer whitespace-nowrap"
              >
                Admin
              </button>
            )}

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              title="Lock site"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </header>

        {/* Active Tab View (extra bottom padding on mobile for bottom nav) */}
        <main className="flex-1 px-3 py-4 sm:p-6 pb-24 lg:pb-6 max-w-6xl w-full mx-auto">
          {activeTab === "house" && (
            <HouseSummaryTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenO104Images={() => {
                setMediaInitialCat("o104");
                setActiveTab("media");
              }}
            />
          )}

          {activeTab === "house102" && (
            <House102Tab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenO102Images={() => {
                setMediaInitialCat("o102");
                setActiveTab("media");
              }}
            />
          )}

          {activeTab === "gas" && (
            <GasTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenGasMedia={() => {
                setMediaInitialCat("gas");
                setActiveTab("media");
              }}
            />
          )}

          {activeTab === "electricity" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm text-center space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                  <Zap className="h-6 w-6 text-amber-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Electricity Meter Tab
                </h2>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Society &amp; electricity bills portal:{" "}
                  <a
                    href={db.houseSummary.billsSiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 font-semibold underline"
                  >
                    libertyonline.com
                  </a>
                  . Upload electricity bills, PDFs, or meter photos below and
                  parse them with Gemini AI anytime!
                </p>
                <div className="pt-1">
                  <button
                    onClick={() => {
                      setMediaInitialCat("electricity");
                      setActiveTab("media");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Electricity Media →
                  </button>
                </div>
              </div>
              <SectionAdminPanel
                section="electricity"
                sectionLabel="Electricity Meter (Bills, Readings & PDFs)"
                db={db}
                role={role}
                onDbChange={setDb}
                onOpenLightbox={openLightbox}
              />
            </div>
          )}

          {activeTab === "appliances" && (
            <AppliancesTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenAppliancesMedia={() => {
                setMediaInitialCat("appliances");
                setActiveTab("media");
              }}
            />
          )}

          {activeTab === "wagonr" && (
            <WagonRTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenWagonRMedia={() => {
                setMediaInitialCat("wagonr");
                setActiveTab("media");
              }}
            />
          )}

          {activeTab === "media" && (
            <MediaGalleryTab
              db={db}
              role={role}
              initialCategory={mediaInitialCat}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
            />
          )}

          {activeTab === "vault" && <VaultTab role={role} />}

          {activeTab === "ai" && (
            <AiStudioTab db={db} role={role} onDbChange={setDb} />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-lg px-2 py-1.5 grid grid-cols-5 gap-1">
          {[
            { id: "house" as TabId, label: "O-104", icon: Building },
            { id: "house102" as TabId, label: "O-102", icon: Key },
            { id: "gas" as TabId, label: "Gas", icon: Flame },
            { id: "media" as TabId, label: "Media", icon: ImageIcon },
            { id: "ai" as TabId, label: "AI", icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-500 active:bg-slate-100"
                }`}
              >
                <Icon
                  className={`h-4 w-4 mb-0.5 ${active ? "text-emerald-600" : "text-slate-400"}`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Admin Universal Section Editor Modal */}
      {editingSection && isAdmin && (
        <AdminSectionEditorModal
          section={editingSection}
          db={db}
          onClose={() => setEditingSection(null)}
          onSaved={setDb}
        />
      )}

      {/* Global App Search Modal */}
      {globalSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-sm p-4 pt-16 sm:pt-24"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                autoFocus
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search across O-104, O-102, Gas, WagonR, Appliances, Media..."
                className="flex-1 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setGlobalSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {!globalQuery.trim() ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Try searching: &ldquo;Daikin&rdquo;, &ldquo;DL12CJ0818&rdquo;,
                  &ldquo;Sonia&rdquo;, &ldquo;UTRN&rdquo;, &ldquo;Gym&rdquo;,
                  &ldquo;Bosch&rdquo;, or a neighbour&rsquo;s name
                </div>
              ) : globalResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No matches found for &ldquo;{globalQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-1">
                  {globalResults.map((hit) => (
                    <button
                      key={hit.id}
                      onClick={() => {
                        setActiveTab(hit.tab);
                        setGlobalSearchOpen(false);
                        if (hit.imageUrl) openLightbox(hit.imageUrl);
                      }}
                      className="w-full text-left rounded-xl hover:bg-slate-100 px-3 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {hit.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {hit.subtitle}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        {hit.section}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Switch to Admin Modal */}
      {showAdminSwitch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Switch to Admin Mode
                </h3>
              </div>
              <button
                onClick={() => setShowAdminSwitch(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSwitchToAdmin} className="space-y-3">
              <input
                type="password"
                autoFocus
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter Admin Password"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
              />
              {switchError && (
                <div className="flex items-center gap-1.5 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>{switchError}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={switching || !adminPassword.trim()}
                className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold py-2.5 text-sm cursor-pointer"
              >
                {switching ? "Unlocking..." : "Unlock Admin Mode"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Interactive Zoom Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/92 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          {/* Top Controls Bar */}
          <div
            className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 bg-slate-950/80 border-b border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Zoom Controls (Family & Admin) */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono text-white/90 min-w-[46px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                onClick={() => setZoom(1)}
                className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                title="Reset Zoom"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Right Controls: Open + Admin-Only Share/Download + Close */}
            <div className="flex items-center gap-1.5">
              {shareMsg && (
                <span className="text-[11px] text-emerald-300 font-semibold px-2">
                  {shareMsg}
                </span>
              )}
              <a
                href={lightboxUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-xs font-medium"
                title="Open in new tab"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Open</span>
              </a>

              {isAdmin && (
                <>
                  <button
                    onClick={handleShareImage}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    title="Share image (Admin only)"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Share</span>
                  </button>
                  <a
                    href={lightboxUrl}
                    download
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-xs font-medium"
                    title="Download image (Admin only)"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </>
              )}

              <button
                onClick={() => setLightboxUrl(null)}
                className="p-2 rounded-xl bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Scrollable / Zoomable Canvas */}
          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4"
            onClick={() => setLightboxUrl(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Full size preview"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
              }}
              onClick={(e) => {
                e.stopPropagation();
                setZoom((z) => (z === 1 ? 2 : 1));
              }}
              className="max-h-[82vh] max-w-[92vw] rounded-xl border border-white/15 object-contain shadow-2xl transition-transform duration-150 cursor-zoom-in"
            />
          </div>
        </div>
      )}
    </div>
  );
}

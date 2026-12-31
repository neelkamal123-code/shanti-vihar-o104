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
  HardDrive,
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
import { ElectricityTab } from "./ElectricityTab";
import { MediaGalleryTab } from "./MediaGalleryTab";
import { VaultTab } from "./VaultTab";
import { runGlobalSearch } from "@/lib/global-search";

type TabId =
  | "house"
  | "house102"
  | "gas"
  | "electricity"
  | "appliances"
  | "wagonr"
  | "media"
  | "vault";

export function HomeHubApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [db, setDb] = useState<HomeDb | null>(null);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("house");
  const [appliancesInitialView, setAppliancesInitialView] = useState<
    "overview" | "details" | "electrical"
  >("overview");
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
  const [editMode, setEditMode] = useState(false);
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

  // Live Vercel Blob Storage Stats (Admin only)
  const [storageStats, setStorageStats] = useState<{
    provider: string;
    usedBytes: number;
    quotaBytes: number;
    remainingBytes: number;
    usedPercent: number;
    blobCount: number;
    mediaCount: number;
    mediaBytes: number;
    estimatedPhotosRemaining: number;
  } | null>(null);
  const [loadingStorage, setLoadingStorage] = useState(false);
  const [storageModalOpen, setStorageModalOpen] = useState(false);

  function formatBytes(bytes: number): string {
    if (bytes >= 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    if (bytes >= 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${bytes} B`;
  }

  async function loadStorageStats() {
    setLoadingStorage(true);
    try {
      const res = await fetch("/api/storage", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setStorageStats(data);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingStorage(false);
    }
  }

  useEffect(() => {
    if (role === "admin") {
      void loadStorageStats();
    } else {
      setStorageStats(null);
      setStorageModalOpen(false);
    }
  }, [role]);

  // Tab navigation with browser/phone Back button returning to Homepage (O-104 Summary)
  function navigateTab(nextTab: TabId) {
    if (nextTab === activeTab) return;
    if (typeof window !== "undefined") {
      if (nextTab === "house") {
        window.history.replaceState({ tab: "house" }, "", "#house");
      } else if (activeTab === "house") {
        window.history.pushState({ tab: nextTab }, "", `#${nextTab}`);
      } else {
        window.history.replaceState({ tab: nextTab }, "", `#${nextTab}`);
      }
    }
    setActiveTab(nextTab);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const validTabs: TabId[] = [
      "house",
      "house102",
      "gas",
      "electricity",
      "appliances",
      "wagonr",
      "media",
      "vault",
    ];
    const hashTab = window.location.hash.replace("#", "") as TabId;
    if (hashTab && hashTab !== "house" && validTabs.includes(hashTab)) {
      window.history.replaceState({ tab: "house" }, "", "#house");
      window.history.pushState({ tab: hashTab }, "", `#${hashTab}`);
      setActiveTab(hashTab);
    } else {
      window.history.replaceState({ tab: "house" }, "", "#house");
    }

    const onPopState = () => {
      if (lightboxUrl) {
        setLightboxUrl(null);
        return;
      }
      if (globalSearchOpen) {
        setGlobalSearchOpen(false);
        return;
      }
      if (storageModalOpen) {
        setStorageModalOpen(false);
        return;
      }
      setActiveTab("house");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [lightboxUrl, globalSearchOpen, storageModalOpen]);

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

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobalQuery("");
        setGlobalSearchOpen(true);
      } else if (e.key === "Escape" && globalSearchOpen) {
        setGlobalSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [globalSearchOpen]);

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
      setEditMode(false);
      if (data.db) setDb(data.db);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    setRole(null);
    setEditMode(false);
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
    { id: "house", label: "O-104 Summary", icon: Building },
    { id: "house102", label: "O-102 Summary", icon: Key },
    { id: "gas", label: "Gas Connection (HCG)", icon: Flame },
    { id: "appliances", label: "Appliances & Sizes", icon: Ruler },
    { id: "wagonr", label: "Car — WagonR", icon: Car },
    { id: "electricity", label: "Electricity Meter", icon: Zap },
    { id: "media", label: "Media & Proofs", icon: ImageIcon },
    { id: "vault", label: "Credential Vault", icon: KeyRound },
  ];

  const isAdmin = role === "admin";

  const globalResults = runGlobalSearch(db, globalQuery);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 overflow-x-clip">
      {/* Floating Mobile 3-Line Drawer Button (always visible even when scrolling) */}
      <button
        onClick={() => setMobileMenuOpen(true)}
        className="md:hidden fixed top-2.5 left-3 z-40 h-9 w-9 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-md text-slate-700 hover:text-slate-900 active:bg-slate-100 flex items-center justify-center cursor-pointer"
        aria-label="Open menu"
        title="Open navigation drawer"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (persistent on md+ so mobile "Request Desktop Site" at 980px gets full desktop mode!) */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-40 h-screen w-64 lg:w-72 shrink-0 border-r border-slate-200 bg-white flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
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
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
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
                  navigateTab(item.id);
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

        {/* Admin Live Vercel Blob Storage Meter in Sidebar */}
        {isAdmin && (
          <div className="px-3 pt-2 pb-1 border-t border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => {
                setStorageModalOpen(true);
                void loadStorageStats();
              }}
              className="w-full text-left rounded-xl border border-emerald-200 bg-white hover:border-emerald-400 p-2.5 space-y-1.5 transition cursor-pointer"
              title="Click for full Vercel Blob storage details"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <HardDrive className="h-3.5 w-3.5 text-emerald-600" />
                  Vercel Storage
                </span>
                <span className="font-mono font-semibold text-emerald-700">
                  {storageStats
                    ? `${storageStats.usedPercent.toFixed(1)}%`
                    : loadingStorage
                      ? "..."
                      : "—"}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${Math.max(2, storageStats?.usedPercent || 0)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>
                  {storageStats
                    ? `${formatBytes(storageStats.usedBytes)} / ${formatBytes(storageStats.quotaBytes)}`
                    : "Loading..."}
                </span>
                <span className="font-semibold text-emerald-700">
                  {storageStats
                    ? `${formatBytes(storageStats.remainingBytes)} left`
                    : ""}
                </span>
              </div>
            </button>
          </div>
        )}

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
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xl pl-14 pr-3 md:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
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
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setStorageModalOpen(true);
                  void loadStorageStats();
                }}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-800 cursor-pointer whitespace-nowrap"
                title="View Vercel Blob storage used & remaining"
              >
                <HardDrive className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {storageStats
                    ? `${formatBytes(storageStats.usedBytes)} / ${formatBytes(storageStats.quotaBytes)}`
                    : "Storage"}
                </span>
              </button>
            )}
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

            {isAdmin && (
              <>
                <button
                  onClick={() => setEditMode((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap transition ${
                    editMode
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                      : "border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800"
                  }`}
                  title="Toggle inline edit & delete controls across this page"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{editMode ? "Done Editing" : "Edit Page"}</span>
                </button>
                {(activeTab === "house" ||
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
                    className="hidden md:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer whitespace-nowrap"
                    title="Open bulk / JSON modal editor"
                  >
                    JSON
                  </button>
                )}
              </>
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
        <main className="flex-1 px-3 py-4 sm:p-6 pb-24 md:pb-6 max-w-6xl w-full mx-auto">
          {activeTab === "house" && (
            <HouseSummaryTab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenO104Images={() => {
                setMediaInitialCat("o104");
                navigateTab("media");
              }}
            />
          )}

          {activeTab === "house102" && (
            <House102Tab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenO102Images={() => {
                setMediaInitialCat("o102");
                navigateTab("media");
              }}
            />
          )}

          {activeTab === "gas" && (
            <GasTab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenGasMedia={() => {
                setMediaInitialCat("gas");
                navigateTab("media");
              }}
            />
          )}

          {activeTab === "electricity" && (
            <ElectricityTab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenElectricityMedia={() => {
                setMediaInitialCat("electricity");
                navigateTab("media");
              }}
            />
          )}

          {activeTab === "appliances" && (
            <AppliancesTab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              initialView={appliancesInitialView}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenAppliancesMedia={() => {
                setMediaInitialCat("appliances");
                navigateTab("media");
              }}
            />
          )}

          {activeTab === "wagonr" && (
            <WagonRTab
              db={db}
              role={role}
              editMode={isAdmin && editMode}
              onDbChange={setDb}
              onOpenLightbox={openLightbox}
              onOpenWagonRMedia={() => {
                setMediaInitialCat("wagonr");
                navigateTab("media");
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
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-lg px-2 py-1.5 grid grid-cols-5 gap-1">
          {[
            { id: "house" as TabId, label: "O-104", icon: Building },
            { id: "house102" as TabId, label: "O-102", icon: Key },
            { id: "appliances" as TabId, label: "Appliances", icon: Ruler },
            { id: "wagonr" as TabId, label: "WagonR", icon: Car },
            { id: "media" as TabId, label: "Media", icon: ImageIcon },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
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
                  Search anything across the app: &ldquo;13th July&rdquo;,
                  &ldquo;66 bhp&rdquo;, &ldquo;Vasant Vihar&rdquo;,
                  &ldquo;IPX4&rdquo;, &ldquo;Gym morning&rdquo;,
                  &ldquo;Daikin&rdquo;, &ldquo;UTRN&rdquo;, or any neighbour,
                  bill, or date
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
                        if (hit.appliancesView) {
                          setAppliancesInitialView(hit.appliancesView);
                        }
                        navigateTab(hit.tab);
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

      {/* Admin Vercel Blob Storage Modal */}
      {storageModalOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setStorageModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <HardDrive className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Vercel Storage Usage
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {storageStats?.provider || "Vercel Blob (Private)"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void loadStorageStats()}
                  disabled={loadingStorage}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                  title="Refresh storage stats"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingStorage ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setStorageModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {storageStats ? (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      {formatBytes(storageStats.usedBytes)} used
                    </span>
                    <span className="text-slate-500">
                      of {formatBytes(storageStats.quotaBytes)} total (
                      {storageStats.usedPercent.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${Math.max(2, storageStats.usedPercent)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                    <div className="text-[10px] font-semibold text-emerald-800 uppercase">
                      Available to Add
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {formatBytes(storageStats.remainingBytes)}
                    </div>
                    <div className="text-[10px] text-emerald-700 mt-0.5">
                      ~{storageStats.estimatedPhotosRemaining.toLocaleString("en-IN")}{" "}
                      more photos
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Total Stored Files
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {storageStats.blobCount} blobs
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {storageStats.mediaCount} media (
                      {formatBytes(storageStats.mediaBytes)})
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Checking live Vercel Blob storage...
              </div>
            )}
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

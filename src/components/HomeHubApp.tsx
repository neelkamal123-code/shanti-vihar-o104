"use client";

import { useEffect, useState } from "react";
import {
  Home,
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
} from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { AuthGate } from "./AuthGate";
import { GasTab } from "./GasTab";
import { AiStudioTab } from "./AiStudioTab";
import { MediaGalleryTab } from "./MediaGalleryTab";
import { VaultTab } from "./VaultTab";

type TabId =
  | "gas"
  | "electricity"
  | "appliances"
  | "media"
  | "vault"
  | "ai";

export function HomeHubApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [db, setDb] = useState<HomeDb | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("gas");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [showAdminSwitch, setShowAdminSwitch] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [switchError, setSwitchError] = useState("");
  const [switching, setSwitching] = useState(false);

  async function loadHomeDb() {
    const res = await fetch("/api/home");
    if (res.ok) {
      const data = (await res.json()) as HomeDb;
      setDb(data);
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/auth/me");
        const data = (await res.json()) as {
          authenticated: boolean;
          role: UserRole | null;
        };
        if (data.authenticated && data.role) {
          setRole(data.role);
          await loadHomeDb();
        }
      } finally {
        setAuthChecked(true);
      }
    }
    init();
  }, []);

  async function handleAuthenticated(newRole: UserRole) {
    setRole(newRole);
    await loadHomeDb();
  }

  async function handleSwitchToAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSwitching(true);
    setSwitchError("");
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: "admin", password: adminPassword }),
      });
      const data = (await res.json()) as { role?: UserRole; error?: string };
      if (!res.ok || data.role !== "admin") {
        setSwitchError(data.error || "Incorrect Admin password.");
      } else {
        setRole("admin");
        setAdminPassword("");
        setShowAdminSwitch(false);
        await loadHomeDb();
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleSwitchToFamily() {
    const res = await fetch("/api/auth/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetRole: "family" }),
    });
    if (res.ok) {
      setRole("family");
      await loadHomeDb();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setRole(null);
    setDb(null);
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading Tower O-104 Home Hub...
      </div>
    );
  }

  const navItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: "gas", label: "Gas Connection (HCG)", icon: Flame, badge: "Live" },
    { id: "electricity", label: "Electricity Meter", icon: Zap, badge: "Next" },
    {
      id: "appliances",
      label: "Appliances & Sizes",
      icon: Ruler,
      badge: "Soon",
    },
    { id: "media", label: "Media & Proofs", icon: ImageIcon },
    { id: "vault", label: "Credential Vault", icon: KeyRound },
    { id: "ai", label: "Gemini AI Studio", icon: Sparkles },
  ];

  const isAdmin = role === "admin";

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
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
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <Home className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                {db.homeInfo.tower}, Flat {db.homeInfo.flat}
              </h1>
              <p className="text-[11px] text-slate-500">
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
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                      item.badge === "Live"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Separate External Family App Link */}
        <div className="p-3 border-t border-slate-200 space-y-2 bg-slate-50/70">
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Separate Family App
          </div>
          <a
            href={db.homeInfo.biodataAppUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100/70 px-3 py-2.5 transition"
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
          <div className="px-2 pt-1 text-[10px] text-slate-500">
            Society Towers: {db.homeInfo.towersRange} • {db.homeInfo.city} (
            {db.homeInfo.pinCode})
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-medium text-slate-500">
                {db.homeInfo.society}, {db.homeInfo.sector}, {db.homeInfo.city}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Role Indicator */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                isAdmin
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                  Admin Mode
                </>
              ) : (
                <>
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  Family Mode
                </>
              )}
            </div>

            {isAdmin ? (
              <button
                onClick={handleSwitchToFamily}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Switch to Family
              </button>
            ) : (
              <button
                onClick={() => {
                  setSwitchError("");
                  setAdminPassword("");
                  setShowAdminSwitch(true);
                }}
                className="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800 cursor-pointer"
              >
                Admin Login
              </button>
            )}

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              title="Lock site"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </header>

        {/* Active Tab View */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {activeTab === "gas" && (
            <GasTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={setLightboxUrl}
            />
          )}

          {activeTab === "electricity" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                <Zap className="h-6 w-6 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Electricity Meter Tab — Phase 2
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Ready to add your Tower O-104 electricity meter (Grid + DG power
                backup split, prepaid/postpaid recharges, society CAM bills, and
                Gemini bill/meter photo OCR). You can already upload electricity
                photos under <strong>Media &amp; Proofs → Electricity Meter</strong>.
              </p>
            </div>
          )}

          {activeTab === "appliances" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center mx-auto">
                <Ruler className="h-6 w-6 text-sky-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Appliances &amp; Room Measurements — Phase 3
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Will store room-by-room dimensions (curtains, balconies,
                furniture), appliance specs (AC, RO, geyser, chimney, fridge),
                serial numbers, warranty cards, and AMC service logs. You can
                already upload photos under{" "}
                <strong>Media &amp; Proofs → Appliances &amp; Sizes</strong>.
              </p>
            </div>
          )}

          {activeTab === "media" && (
            <MediaGalleryTab
              db={db}
              role={role}
              onDbChange={setDb}
              onOpenLightbox={setLightboxUrl}
            />
          )}

          {activeTab === "vault" && <VaultTab role={role} />}

          {activeTab === "ai" && (
            <AiStudioTab db={db} role={role} onDbChange={setDb} />
          )}
        </main>
      </div>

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

      {/* Full-Screen Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Full size proof"
            className="max-h-[90vh] max-w-[92vw] rounded-xl border border-white/20 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

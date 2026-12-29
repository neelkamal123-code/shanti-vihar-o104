"use client";

import { useState } from "react";
import { Home, Lock, ShieldCheck, Users, AlertCircle } from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";

interface AuthGateProps {
  onAuthenticated: (role: UserRole, db: HomeDb | null) => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        role?: UserRole;
        db?: HomeDb;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.role) {
        setError(data.error || "Invalid PIN or Admin password.");
      } else {
        onAuthenticated(data.role, data.db || null);
      }
    } catch {
      setError("Could not connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-emerald-50 via-slate-50 to-indigo-50">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4">
            <Home className="h-7 w-7 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Shanti Vihar — Tower O, 104
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sector 95, Gurugram • Home Utility &amp; AI Hub
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="access-code"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2"
            >
              Family PIN or Admin Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="access-code"
                type="password"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter Family PIN or Admin Password"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 text-sm transition cursor-pointer shadow-sm"
          >
            {loading ? "Verifying..." : "Unlock Home Hub"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3">
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold mb-1">
              <Users className="h-3.5 w-3.5" />
              Family Mode
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Default PIN access. View house summary, balances, timeline, photos
              &amp; published AI summary.
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-3">
            <div className="flex items-center gap-1.5 text-amber-700 font-semibold mb-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Mode
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Admin password unlocks AI photo/SMS parsing, natural-language
              updates &amp; vault.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

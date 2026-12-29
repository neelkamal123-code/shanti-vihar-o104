"use client";

import { Home, Calendar, IndianRupee, UserCheck, Clock } from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";

interface House102TabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
}

export function House102Tab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
}: House102TabProps) {
  const info = db.house102Summary;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
            <Home className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                House O-102 Summary
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Current Residence
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{info.status}</p>
          </div>
        </div>
      </div>

      {/* Key Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
            <Calendar className="h-4 w-4 text-indigo-600" />
            Shifted On
          </div>
          <div className="text-base font-bold text-slate-900 mt-1.5">
            {info.shiftedDate}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <IndianRupee className="h-4 w-4 text-emerald-600" />
            Monthly Rent
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {info.monthlyRent}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <UserCheck className="h-4 w-4 text-amber-600" />
            Pay Rent To
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {info.payTo}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <Clock className="h-4 w-4 text-amber-600" />
            Payment Window
          </div>
          <div className="text-sm font-bold text-slate-900 mt-1.5">
            {info.paymentWindow}
          </div>
        </div>
      </div>

      {/* Notes Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-1.5">
          Stay &amp; Rent Notes
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">{info.notes}</p>
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel */}
      <SectionAdminPanel
        section="house102"
        sectionLabel="House O-102 (Rent Receipts, Bills & Notes)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />
    </div>
  );
}

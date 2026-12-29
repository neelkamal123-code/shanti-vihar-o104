"use client";

import {
  Home,
  Calendar,
  IndianRupee,
  UserCheck,
  Clock,
  Image as ImageIcon,
  ArrowRight,
} from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";

interface House102TabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenO102Images: () => void;
}

export function House102Tab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
  onOpenO102Images,
}: House102TabProps) {
  const info = db.house102Summary;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
            <Home className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                House O-102 Summary
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Current Residence
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{info.status}</p>
          </div>
        </div>

        <button
          onClick={onOpenO102Images}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm shrink-0"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          O-102 Flat Photos
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Key Info Grid (2 cols on mobile, 4 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-indigo-800">
            <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-600 shrink-0" />
            Shifted On
          </div>
          <div className="text-sm sm:text-base font-bold text-slate-900 mt-1.5 leading-snug">
            {info.shiftedDate}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-emerald-800">
            <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-600 shrink-0" />
            Monthly Rent
          </div>
          <div className="text-lg sm:text-2xl font-bold text-slate-900 mt-1 leading-tight">
            {info.monthlyRent}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-500">
            <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-600 shrink-0" />
            Pay Rent To
          </div>
          <div className="text-base sm:text-xl font-bold text-slate-900 mt-1 leading-tight">
            {info.payTo}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-amber-800">
            <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-600 shrink-0" />
            Payment Window
          </div>
          <div className="text-xs sm:text-sm font-bold text-slate-900 mt-1.5 leading-snug">
            {info.paymentWindow}
          </div>
        </div>
      </div>

      {/* Notes Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-1.5">
          Stay &amp; Rent Notes
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {info.notes}
        </p>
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

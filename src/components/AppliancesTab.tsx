"use client";

import {
  Ruler,
  Wind,
  Tv,
  Refrigerator,
  Wrench,
  FileText,
  Calendar,
  Image as ImageIcon,
  ArrowRight,
} from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";

interface AppliancesTabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenAppliancesMedia: () => void;
}

export function AppliancesTab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
  onOpenAppliancesMedia,
}: AppliancesTabProps) {
  const applianceDims = db.measurements.filter((m) => m.group === "appliances");
  const furnitureDims = db.measurements.filter((m) => m.group === "furniture");
  const ventDims = db.measurements.filter((m) => m.group === "vents");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
            <Ruler className="h-6 w-6 text-sky-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Appliances, Purchases &amp; Measurements
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Exact appliance dimensions, furniture &amp; AC vent sizes, Daikin AC
              purchase bills &amp; installation breakdown
            </p>
          </div>
        </div>

        <button
          onClick={onOpenAppliancesMedia}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer shrink-0 shadow-sm"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Appliances Media
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Measurements Summary (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Appliances */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Refrigerator className="h-4 w-4 text-emerald-600" />
            Appliances Dimensions
          </div>
          <div className="space-y-2.5">
            {applianceDims.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="text-xs font-semibold text-slate-800">
                  {item.label}
                </div>
                <div className="text-sm font-mono font-bold text-emerald-700 mt-0.5">
                  {item.dimensions}
                </div>
                {item.notes && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {item.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Furniture */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Tv className="h-4 w-4 text-indigo-600" />
            Furniture Dimensions
          </div>
          <div className="space-y-2.5">
            {furnitureDims.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="text-xs font-semibold text-slate-800">
                  {item.label}
                </div>
                <div className="text-sm font-mono font-bold text-indigo-700 mt-0.5">
                  {item.dimensions}
                </div>
                {item.notes && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {item.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* AC Vents */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Wind className="h-4 w-4 text-sky-600" />
            AC Vent Measurements
          </div>
          <div className="space-y-2.5">
            {ventDims.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="text-xs font-semibold text-slate-800">
                  {item.label}
                </div>
                <div className="text-sm font-mono font-bold text-sky-700 mt-0.5">
                  {item.dimensions}
                </div>
                {item.notes && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {item.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Purchased Appliances & Installation Cards */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Appliance Purchases &amp; Installation Records
        </h3>

        {db.appliancePurchases.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                    {app.brand} • Qty {app.quantity}
                  </span>
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                    {app.model}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Size: {app.dimensions}
                  </span>
                </div>
                <h4 className="text-lg font-bold text-slate-900">{app.specs}</h4>
                <p className="text-xs text-slate-500">{app.vendor}</p>
              </div>

              <div className="text-left lg:text-right shrink-0">
                <div className="text-xs text-slate-500">
                  Units Total ({app.quantity} × ₹
                  {app.unitPrice.toLocaleString("en-IN")})
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  ₹{app.grandTotal.toLocaleString("en-IN")}
                </div>
                <div className="text-xs font-semibold text-emerald-700">
                  + ₹{app.installationTotal.toLocaleString("en-IN")} Installation
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Purchase & Payment Info */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <FileText className="h-3.5 w-3.5 text-indigo-600" />
                  Purchase &amp; Payments
                </div>
                <div className="space-y-1 text-slate-600">
                  <div>
                    <strong className="text-slate-800">Invoice:</strong>{" "}
                    {app.invoiceNo}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    <strong className="text-slate-800">Purchased:</strong>{" "}
                    {app.purchaseDate} •{" "}
                    <strong className="text-slate-800">Delivered:</strong>{" "}
                    {app.deliveryDate}
                  </div>
                  <p className="pt-1 leading-relaxed">{app.paymentNotes}</p>
                </div>
              </div>

              {/* Installation Breakdown */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-emerald-900">
                    <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                    Installation ({app.installationDate})
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    By {app.installers}
                  </span>
                </div>
                <div className="space-y-1 pt-1">
                  {app.installationBreakdown.map((row) => (
                    <div
                      key={row.item}
                      className="flex items-center justify-between text-slate-700"
                    >
                      <span>{row.item}</span>
                      <span className="font-mono font-semibold">
                        ₹{row.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1.5 mt-1.5 border-t border-emerald-200 font-bold text-slate-900">
                    <span>Total Paid</span>
                    <span className="font-mono">
                      ₹{app.installationTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Attached Invoice Image */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <ImageIcon className="h-3.5 w-3.5 text-sky-600" />
                  Attached Bill / Invoice
                </div>
                <div className="flex flex-wrap gap-2">
                  {app.images.map((imgUrl) => (
                    <button
                      key={imgUrl}
                      onClick={() => onOpenLightbox(imgUrl)}
                      className="group relative h-32 w-full rounded-xl overflow-hidden border border-slate-300 hover:border-emerald-500 bg-white cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt="Daikin AC Invoice"
                        className="h-full w-full object-cover group-hover:scale-105 transition"
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/75 px-2 py-1 text-[10px] font-semibold text-white">
                        Click to Zoom
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel */}
      <SectionAdminPanel
        section="appliances"
        sectionLabel="Appliances & Measurements (Bills, Warranties, PDFs & Notes)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />
    </div>
  );
}
